import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import {v2 as cloudinary} from 'cloudinary'
import {createApp} from '../src/app.js'
import {models,Admin} from '../src/models.js'
import {Settings} from '../src/models/portfolio.js'
import {deletionRehearsal} from './fixtures/deletionRehearsal.js'
import {MediaAsset,MediaEvent} from '../src/models/media.js'
import {compareMedia,reconcileMedia,eligibility,deletionReview,confirmUpload,validateAttachments} from '../src/services/mediaLifecycle.js'

vi.mock('dotenv/config',()=>({}))
const id='000000000000000000000055'
const url='https://media.example/image'
const asset=()=>({_id:id,account:'fixture',resourceType:'image',deliveryType:'upload',publicId:'portfolio/example',
  url,uploadStatus:'confirmed',state:'pending',refs:[],revision:0})
const ref=(collection='projects',recordId='p')=>({collection,recordId,path:'coverImage',url,publicId:'portfolio/example'})
const query=value=>({lean:async()=>structuredClone(value)})
let assets,projects,certificates,assetWrite,events,app,token,upload,actor
beforeEach(()=>{
  vi.stubEnv('JWT_SECRET','fixture-only-signing-secret-at-least-32')
  vi.stubEnv('FRONTEND_ORIGINS','https://site.example')
  vi.stubEnv('CLOUDINARY_CLOUD_NAME','fixture')
  vi.stubEnv('MEDIA_RETENTION_DAYS','30')
  assets=[];projects=[];certificates=[];events=[]
  vi.spyOn(MediaAsset,'find').mockImplementation(()=>query(assets))
  vi.spyOn(MediaAsset,'findById').mockImplementation(()=>query(assets[0]))
  vi.spyOn(models.projects,'find').mockImplementation(()=>query(projects))
  vi.spyOn(models.certificates,'find').mockImplementation(()=>query(certificates))
  vi.spyOn(models.profile,'find').mockImplementation(()=>query([]))
  vi.spyOn(Settings,'find').mockImplementation(()=>query([]))
  vi.spyOn(MediaAsset,'create').mockImplementation(async fields=>{
    assets.push({...asset(),url:undefined,uploadStatus:'initiated',...fields})
    return assets[0]
  })
  assetWrite=vi.spyOn(MediaAsset,'updateOne').mockImplementation(async(filter,update)=>{
    const row=assets.find(a=>a._id===filter._id)
    if (!row || (filter.revision!==undefined && row.revision!==filter.revision) ||
      (filter.uploadStatus?.$ne===row.uploadStatus) || (typeof filter.uploadStatus==='string' && row.uploadStatus!==filter.uploadStatus)) return {modifiedCount:0}
    Object.assign(row,update.$set)
    row.revision++
    return {modifiedCount:1}
  })
  vi.spyOn(MediaAsset,'exists').mockImplementation(async fields=>assets.find(row=>Object.entries(fields).every(([k,v])=>row[k]===v)))
  vi.spyOn(MediaEvent,'create').mockImplementation(async e=>{events.push(e)})
  vi.spyOn(MediaEvent,'updateOne').mockImplementation(async({key},update)=>{
    if(!events.some(e=>e.key===key)) events.push(update.$setOnInsert)
  })
  vi.spyOn(cloudinary.uploader,'destroy').mockImplementation(()=>{throw Error('Unexpected provider deletion')})
  upload=vi.spyOn(cloudinary.uploader,'upload_stream').mockImplementation((options,cb)=>({
    end(){cb(null,{secure_url:url,public_id:options.folder+'/'+options.public_id,width:42,bytes:123})},
  }))
  actor={id:'admin',session:'session'}
  vi.spyOn(Admin,'findOne').mockResolvedValue(actor)
  token=jwt.sign({sid:'session'},process.env.JWT_SECRET,{subject:'admin'})
  app=createApp()
})
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllEnvs()})
const send=()=>request(app).post('/api/admin/uploads').set('Cookie','session='+token)
  .attach('image',Buffer.from('89504e470d0a1a0a','hex'),{filename:'fixture.png',contentType:'image/png'})

it('rehearses final recheck, mock deletion and idempotent job replay offline',()=>{
  const old={...asset(),state:'orphaned',orphanedAt:new Date(0),everAttached:true}
  const refs=[]
  const job=deletionRehearsal(old,()=>refs,Date.now(),30)
  expect(job.run(()=>refs.push(ref()))).not.toBe('deleted')
  expect(job.provider.size).toBe(1)
  refs.length=0
  expect(job.run()).toBe('deleted')
  expect(job.run()).toBe('deleted')
  expect(job.history).toEqual(['deletion_pending','rejected','deletion_pending','deleted'])
  expect(cloudinary.uploader.destroy).not.toHaveBeenCalled()
})

it('registers the upload before returning the unchanged response and accepts duplicate confirmation',async()=>{
  const {body}=await send().expect(201)
  expect(body).toEqual({url,publicId:assets[0].publicId})
  expect(assets[0]).toMatchObject({uploadStatus:'confirmed',state:'pending',width:42,bytes:123})
  await confirmUpload({asset:assets[0]},{secure_url:url,public_id:body.publicId},'admin')
  expect(events.filter(e=>e.operation==='upload registered')).toHaveLength(1)
})
it('never contacts provider if durable reservation fails',async()=>{
  MediaAsset.create.mockRejectedValueOnce(Error('offline'))
  await send().expect(502)
  expect(upload).not.toHaveBeenCalled()
})
it('retains the reserved identity and hold if receipt registration fails',async()=>{
  assetWrite.mockRejectedValueOnce(Error('offline'))
  await send().expect(502)
  expect(assets[0]).toMatchObject({uploadStatus:'uncertain',hold:true})
  expect(assets[0].publicId).toMatch(/^portfolio\//)
})
it('keeps a provider failure uncertain without destructive compensation',async()=>{
  upload.mockImplementation((opts,cb)=>({end:()=>cb(Error('unavailable'))}))
  await send().expect(502)
  expect(assets[0].uploadStatus).toBe('uncertain')
  expect(cloudinary.uploader.destroy).not.toHaveBeenCalled()
})
it('keeps pending after failed save, then repairs attachment and detach idempotently',async()=>{
  const {body}=await send().expect(201)
  const save=vi.spyOn(models.projects,'create').mockRejectedValueOnce(Error('fixture write failure'))
  const post=()=>request(app).post('/api/admin/projects').set('Cookie','session='+token)
    .send({title:'Fixture',slug:'fixture',coverImage:body})
  await post().expect(500)
  expect(assets[0].state).toBe('pending')
  save.mockImplementation(async data=>{const row={...data,_id:'p'};projects.push(row);return row})
  assetWrite.mockRejectedValueOnce(Error('registry busy'))
  await post().expect(201)
  await reconcileMedia({repair:true})
  expect(assets[0].state).toBe('attached')
  certificates.push({_id:'c',coverImage:body})
  await reconcileMedia({repair:true})
  expect(assets[0].state).toBe('shared')
  projects.length=0;certificates.length=0
  await reconcileMedia({repair:true})
  const revision=assets[0].revision
  expect(assets[0].state).toBe('orphaned')
  await reconcileMedia({repair:true})
  expect(assets[0].revision).toBe(revision)
})
it('separates unmatched, URL-only, ambiguous, duplicate and inventory-only evidence',()=>{
  const a=asset()
  const other={...a,publicId:'portfolio/export-only'}
  const report=compareMedia([a,{...a,_id:'copy'}],[ref(),{...ref(),url:'https://external.example/a',publicId:undefined}], [a,other])
  expect(report.duplicates).toHaveLength(1)
  expect(report.urlOnly).toHaveLength(1)
  expect(report.missing).toHaveLength(1)
  expect(report.unresolved).toHaveLength(2)
  expect(report.providerOnly).toEqual([other])
  expect(report.rows.every(r=>r.blocked)).toBe(true)
  expect(compareMedia([],[]).providerOnly).toBeNull()
  expect(compareMedia([{...a,createdAt:new Date(0)}],[],undefined,8*86400000).pendingReview).toEqual([id])
})
it('rejects forged IDs, mismatched managed URL/ID pairs, and accepts unchanged legacy references',async()=>{
  const body={coverImage:{url,publicId:'../outside'}}
  await expect(validateAttachments('projects',body)).rejects.toMatchObject({status:400})
  assets.push(asset())
  await expect(validateAttachments('projects',{coverImage:{url:url+'/other',publicId:assets[0].publicId}})).rejects.toMatchObject({status:400})
  await expect(validateAttachments('projects',body,body)).resolves.toBeUndefined()
})
it('protects all registry operations with session authentication and valid IDs',async()=>{
  await request(app).get('/api/admin/media').expect(401)
  Admin.findOne.mockResolvedValueOnce(null)
  await request(app).post('/api/admin/media/reconciliation').set('Cookie','session='+token).expect(401)
  await request(app).get('/api/admin/media/invalid').set('Cookie','session='+token).expect(400)
  await request(app).post('/api/admin/media/reconciliation').set('Cookie','session='+token).set('Origin','https://foreign.invalid').expect(403)
})
it('rejects referenced, unknown, pending, shared or held assets and enforces retention',()=>{
  const now=Date.now()
  const a={...asset(),state:'orphaned',orphanedAt:now-35*86400000,everAttached:true}
  const row=compareMedia([a],[]).rows[0]
  expect(eligibility(a,row,now,30)).toBe('eligible for review')
  for(const state of ['pending','unknown','attached','shared']) expect(eligibility({...a,state},row,now,30)).not.toBe('eligible for review')
  for(const refs of [[ref()],[ref(),ref('certificates','c')],[{url:'https://unknown.example'}]]) {
    expect(eligibility(a,compareMedia([a],refs).rows[0],now,30)).not.toBe('eligible for review')
  }
  expect(eligibility({...a,hold:true},row,now,30)).not.toBe('eligible for review')
  expect(eligibility(a,row,now,40)).toBe('retention active')
})
it('rechecks every deletion review, deduplicates its audit and fails closed on scan error',async()=>{
  assets.push({...asset(),state:'orphaned',orphanedAt:new Date(0),everAttached:true})
  expect((await deletionReview(id,'admin')).reason).toBe('eligible for review')
  expect((await deletionReview(id,'admin')).dryRun).toBe(true)
  expect(events).toHaveLength(1)
  projects.push({_id:'late',coverImage:{url}})
  expect((await deletionReview(id,'admin')).reason).not.toBe('eligible for review')
  models.projects.find.mockImplementationOnce(()=>{throw Error('offline')})
  expect((await deletionReview(id,'admin')).reason).toBe('reference inspection failed')
  expect(cloudinary.uploader.destroy).not.toHaveBeenCalled()
})
