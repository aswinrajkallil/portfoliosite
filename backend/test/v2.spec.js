import {beforeEach,afterEach,expect,it,vi} from 'vitest'
import request from 'supertest'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import {createApp} from '../src/app.js'
import {Admin,models} from '../src/models.js'
import {Settings} from '../src/models/portfolio.js'
import {MediaAsset,MediaEvent} from '../src/models/media.js'
import {ChatConfig} from '../src/models/chatConfig.js'
import {cachedPrompt,invalidate} from '../src/services/promptCache.js'

vi.mock('dotenv/config',()=>({}))
const a='000000000000000000000001',b='000000000000000000000002'
let api,cookie,user
function cursor(rows) {
  return {sort:vi.fn().mockReturnThis(),skip:vi.fn().mockReturnThis(),limit:vi.fn().mockReturnThis(),
    select:vi.fn().mockReturnThis(),session:vi.fn().mockReturnThis(),lean:vi.fn(async()=>rows),
    then:(resolve,reject)=>Promise.resolve(rows).then(resolve,reject)}
}
beforeEach(async()=>{
  vi.stubEnv('JWT_SECRET','fixture-only-session-secret-with-32-characters')
  vi.stubEnv('NODE_ENV','test')
  vi.stubEnv('COOKIE_SAME_SITE','lax')
  vi.stubEnv('FRONTEND_ORIGINS','https://fixture.example')
  user={id:a,email:'admin@example.org',session:'sid',passwordHash:await bcrypt.hash('fixture',4),save:vi.fn()}
  vi.spyOn(Admin,'findOne').mockImplementation(filter=>cursor(
    filter.email===user.email || (filter._id===a&&filter.session===user.session)?user:null))
  vi.spyOn(Admin,'updateOne').mockImplementation(async()=>{user.session=null})
  cookie='session='+jwt.sign({sid:user.session},process.env.JWT_SECRET,{subject:a})
  api=request(createApp())
})
afterEach(()=>{invalidate();vi.restoreAllMocks();vi.unstubAllEnvs()})

it('accepts a legacy cookie, shares the v2 login session and preserves legacy logout semantics',async()=>{
  const login=await api.post('/api/v2/auth/login').send({email:user.email,password:'fixture'}).expect(200,{data:{email:user.email}})
  const set=login.headers['set-cookie'][0]
  expect(set).toContain('HttpOnly')
  expect(set).toContain('Path=/api')
  const token=set.split(';')[0]
  await api.get('/api/auth/me').set('Cookie',token).expect(200,{email:user.email})
  await api.get('/api/v2/auth/me').set('Cookie',token).expect(200,{data:{email:user.email}})
  await api.post('/api/v2/auth/logout').set('Cookie',token).expect(200,{data:{}})
  await api.get('/api/v2/auth/me').set('Cookie',token).expect(401)
})
it('envelopes errors from validation, JSON parsing, unknown routes and both admin boundaries',async()=>{
  const bad=await api.get('/api/v2/projects?page=0&limit=101').expect(400)
  expect(bad.body.error.code).toBe('VALIDATION_ERROR')
  expect(bad.body.error.details.map(e=>e.field)).toEqual(['page','limit'])
  const malformed=await api.post('/api/v2/auth/login').type('json').send('{').expect(400)
  expect(malformed.body).toEqual({error:{code:'VALIDATION_ERROR',message:'Invalid request',details:[]}})
  await api.get('/api/v2/no-route').expect(404,{error:{code:'NOT_FOUND',message:'Route not found',details:[]}})
  for(const path of ['dashboard','messages','media','projects/order']){
    const res=await api.get('/api/v2/admin/'+path).expect(401)
    expect(res.body.error.code).toBe('UNAUTHENTICATED')
  }
  await api.post('/api/v2/admin/projects/order').set('Cookie',cookie).set('Origin','https://foreign.invalid').send({}).expect(403)
})
it.each(['projects','certificates'])('paginates published %s inside Mongo and applies the public allowlist',async name=>{
  const page=cursor([{_id:a,title:'Public',published:true,privateNotes:'hidden'}])
  const find=vi.spyOn(models[name],'find').mockReturnValue(page)
  const count=vi.spyOn(models[name],'countDocuments').mockResolvedValue(21)
  await api.get('/api/v2/'+name+'?page=2&limit=20').expect(200,{
    data:[{_id:a,title:'Public',published:true}],pagination:{page:2,limit:20,total:21,totalPages:2}})
  expect(find.mock.calls[0][0]).toEqual({published:true})
  expect(count).toHaveBeenCalledWith({published:true})
  expect(page.sort).toHaveBeenCalledWith({order:1,_id:1})
  expect(page.skip).toHaveBeenCalledWith(20)
  expect(page.limit).toHaveBeenCalledWith(20)
  await api.get('/api/'+name).expect(200,[{_id:a,title:'Public',published:true}])
})
it('queries inbox summaries only, with literal search, stable sorting and explicit unread semantics',async()=>{
  const page=cursor([])
  const find=vi.spyOn(models.messages,'find').mockReturnValue(page)
  vi.spyOn(models.messages,'countDocuments').mockResolvedValue(0)
  await api.get('/api/v2/admin/messages?search=A.B&read=false&sort=oldest&limit=100')
    .set('Cookie',cookie).expect(200,{data:[],pagination:{page:1,limit:100,total:0,totalPages:0}})
  expect(find).toHaveBeenCalledWith({read:{$ne:true},name:{$regex:'^A\\.B',$options:'i'}},'_id name createdAt read emailFailed')
  expect(page.sort).toHaveBeenCalledWith({createdAt:1,_id:1})
  await api.get('/api/v2/admin/messages?read=yes').set('Cookie',cookie).expect(400)
})
it('counts dashboard records without fetching inbox, project or asset documents',async()=>{
  vi.spyOn(models.projects,'aggregate').mockResolvedValue([{total:5,published:2}])
  for(const key of ['skills','experience','education','certificates','messages']) vi.spyOn(models[key],'countDocuments').mockResolvedValue(1)
  vi.spyOn(MediaAsset,'countDocuments').mockResolvedValueOnce(2).mockResolvedValueOnce(3)
  await api.get('/api/v2/admin/dashboard').set('Cookie',cookie).expect(200,{data:{
    projects:{total:5,published:2,draft:3},skills:1,experience:1,education:1,certificates:1,unreadMessages:1,pendingMedia:2,reviewMedia:3}})
  expect(models.messages.countDocuments).toHaveBeenCalledWith({read:{$ne:true}})
})
it('rejects stale batch revisions after concurrent HTTP requests and keeps all ranks unique',async()=>{
  const model=models.skills,rows=[{_id:a,order:0,__v:0},{_id:b,order:1,__v:0}]
  vi.spyOn(model,'find').mockImplementation(()=>cursor([...rows].sort((x,y)=>x.order-y.order)))
  let pending=Promise.resolve()
  vi.spyOn(model.db,'transaction').mockImplementation(fn=>{
    const work=pending.then(()=>fn({}))
    pending=work.catch(()=>{})
    return work
  })
  vi.spyOn(model,'bulkWrite').mockImplementation(async ops=>{
    for(const {updateOne} of ops){
      const row=rows.find(r=>r._id===updateOne.filter._id)
      row.order=updateOne.update.$set.order
      row.__v++
    }
  })
  const url='/api/v2/admin/skills/order'
  const {body:{data:{revision}}}=await api.get(url).set('Cookie',cookie).expect(200)
  const post=ids=>api.post(url).set('Cookie',cookie).send({revision,ids})
  await post([b,b]).expect(400)
  await post([b]).expect(400)
  const results=await Promise.all([post([b,a]),post([b,a])])
  expect(results.map(r=>r.status).sort()).toEqual([200,409])
  expect(results.find(r=>r.status===409).body.error.code).toBe('CONFLICT')
  expect(rows.map(r=>r.order)).toEqual([1,0])
})
it('merges only supplied SEO leaves, invalidates prompt cache and preserves field errors',async()=>{
  const load=vi.fn(async()=>({system:'fixture'}))
  await cachedPrompt(load)
  const save=vi.spyOn(Settings,'findByIdAndUpdate').mockResolvedValue({seo:{title:'New',description:'Keep'}})
  await api.put('/api/v2/admin/seo').set('Cookie',cookie).send({title:'New'}).expect(200,{data:{title:'New',description:'Keep'}})
  expect(save.mock.calls[0][1]).toEqual({$set:{'seo.title':'New'}})
  await cachedPrompt(load)
  expect(load).toHaveBeenCalledTimes(2)
  await api.put('/api/v2/admin/seo').set('Cookie',cookie).send({ogImage:'file:///invalid'}).expect(400)
})
it('exposes only media review operations and refuses provider deletion',async()=>{
  vi.stubEnv('MEDIA_RETENTION_DAYS','30')
  await api.get('/api/v2/admin/media/policy').set('Cookie',cookie).expect(200,{data:{retentionDays:30,deletionEnabled:false}})
  await api.delete('/api/v2/admin/media/'+a).set('Cookie',cookie).expect(404)
  await api.post('/api/v2/admin/media/'+a+'/deletion-review').expect(401)
})

it('keeps all eight site keys, selected identity and distinct branding in both versions',async()=>{
  for (const name of ['projects','skills','experience','education','certificates']) {
    vi.spyOn(models[name],'find').mockReturnValue(cursor([]))
  }
  vi.spyOn(Settings,'findById').mockReturnValue(cursor({heroTitle:'Brand'}))
  vi.spyOn(models.profile,'findOne').mockReturnValue(cursor({_id:a,name:'Person',session:'private'}))
  vi.spyOn(ChatConfig,'findById').mockReturnValue(cursor(null))
  const legacy=await api.get('/api/site').expect(200)
  const {body:{data}}=await api.get('/api/v2/site').expect(200)
  expect(data).toEqual(legacy.body)
  expect(Object.keys(data).sort()).toEqual(['certificates','chatConfig','education','experience','profile','projects','settings','skills'])
  expect(data.profile).toEqual({_id:a,name:'Person'})
  expect(data.settings.heroTitle).toBe('Brand')
})
it('uses the phase 5 fresh-scan denial for a referenced media asset',async()=>{
  const asset={_id:a,url:'https://fixture.example/a',publicId:'portfolio/a',state:'orphaned',
    orphanedAt:new Date(0),everAttached:true,uploadStatus:'confirmed',resourceType:'image',account:'fixture',deliveryType:'upload',revision:2}
  vi.spyOn(MediaAsset,'findById').mockReturnValue(cursor(asset))
  vi.spyOn(MediaAsset,'find').mockReturnValue(cursor([asset]))
  vi.spyOn(MediaEvent,'updateOne').mockResolvedValue({})
  vi.spyOn(models.projects,'find').mockReturnValue(cursor([{_id:b,coverImage:{url:asset.url}}]))
  for (const model of [models.certificates,models.profile,Settings]) vi.spyOn(model,'find').mockReturnValue(cursor([]))
  await api.post('/api/v2/admin/media/'+a+'/deletion-review').set('Cookie',cookie)
    .expect(200,{data:{assetId:a,dryRun:true,reason:'held, referenced or unverified'}})
})

it('returns complete administrative CRUD records and field-specific errors',async()=>{
  const path='/api/v2/admin/skills',model=models.skills
  const initial={_id:a,name:'Fixture',group:'Tools',order:1}
  const edited={...initial,name:'Changed'}
  vi.spyOn(model,'create').mockResolvedValue(initial)
  vi.spyOn(model,'findById').mockImplementation(()=>cursor(initial))
  vi.spyOn(model,'findByIdAndUpdate').mockResolvedValue(edited)
  vi.spyOn(model,'findByIdAndDelete').mockResolvedValue(edited)
  await api.post(path).set('Cookie',cookie).send({name:'Fixture',group:'Tools',order:1}).expect(201,{data:initial})
  await api.get(path+'/'+a).set('Cookie',cookie).expect(200,{data:initial})
  await api.patch(path+'/'+a).set('Cookie',cookie).send({name:'Changed'}).expect(200,{data:edited})
  await api.put(path+'/'+a).set('Cookie',cookie).send({name:'Changed',group:'Tools',order:1}).expect(200,{data:edited})
  const invalid=await api.patch(path+'/'+a).set('Cookie',cookie).send({level:101}).expect(400)
  expect(invalid.body.error.details[0].field).toBe('level')
  await api.delete(path+'/'+a).set('Cookie',cookie).expect(200,{data:edited})
})
it('updates the observed active profile and refuses a stale profile selection',async()=>{
  vi.spyOn(models.profile,'findOne').mockReturnValue(cursor({_id:a,name:'Current'}))
  vi.spyOn(models.profile,'findById').mockReturnValue(cursor({_id:a,name:'Current'}))
  const update=vi.spyOn(models.profile,'findByIdAndUpdate').mockResolvedValue({_id:a,name:'Updated'})
  const path='/api/v2/admin/profile'
  await api.get(path).set('Cookie',cookie).expect(200,{data:{_id:a,name:'Current'}})
  await api.put(path).set('Cookie',cookie).send({id:b,profile:{name:'Wrong'}}).expect(409)
  expect(update).not.toHaveBeenCalled()
  await api.put(path).set('Cookie',cookie).send({id:a,profile:{name:'Updated'}}).expect(200,{data:{_id:a,name:'Updated'}})
})
