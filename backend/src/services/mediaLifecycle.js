import {randomUUID} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
import {MediaAsset,MediaEvent} from '../models/media.js'
import {inspectMediaReferences,recordReferences} from './mediaReferences.js'
import {fail} from '../middleware/http.js'
import {logger} from '../logger.js'

const day=86400000
const identity=row=>JSON.stringify([row.account,row.resourceType,row.deliveryType||'upload',row.publicId])
const validId=id=>typeof id==='string' && id.length<=255 && /^[\w.-]+(?:\/[\w.-]+)*$/.test(id) && !id.split('/').some(s=>s==='.'||s==='..')
function safeUrl(value) {
  try { const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password } catch {return false}
}
function event(assetId,actor,operation,result) {
  return MediaEvent.create({assetId,actor:String(actor||'system'),operation,result})
}
export async function initiateUpload(resourceType,purpose,actor) {
  const folder=purpose==='profile'?'portfolio/profile':'portfolio'
  const name=resourceType==='raw'?'resume-'+randomUUID()+'.pdf':randomUUID()
  const asset=await MediaAsset.create({account:process.env.CLOUDINARY_CLOUD_NAME,resourceType,
    deliveryType:'upload',publicId:folder+'/'+name,purpose})
  await event(asset._id,actor,'upload initiated','pending')
  return {asset,folder,name}
}
export async function confirmUpload(intent,result,actor) {
  const {asset}=intent
  if (!safeUrl(result?.secure_url)||!result.secure_url.startsWith('https://')||!validId(result.public_id)) throw Error('Invalid provider receipt')
  const key={account:asset.account,resourceType:asset.resourceType,deliveryType:'upload',publicId:result.public_id}
  if (result.public_id!==asset.publicId || (result.resource_type && result.resource_type!==asset.resourceType)) throw Error('Unexpected provider identity')
  // Only a server-side provider receipt may establish managed ownership.
  const metadata={url:result.secure_url,providerAssetId:result.asset_id,format:result.format,
    width:result.width,height:result.height,bytes:result.bytes,uploadStatus:'confirmed'}
  const write=await MediaAsset.updateOne({_id:asset._id,uploadStatus:{$ne:'confirmed'}},{$set:{...key,...metadata},$inc:{revision:1}})
  if (!write.modifiedCount) {
    if (await MediaAsset.exists({_id:asset._id,...key,url:result.secure_url,uploadStatus:'confirmed'})) return
    throw Error('Registration requires reconciliation')
  }
  await event(asset._id,actor,'upload registered','confirmed')
}
export async function uncertainUpload(intent,actor) {
  if (!intent) return
  try {
    await MediaAsset.updateOne({_id:intent.asset._id,uploadStatus:'initiated'},{$set:{uploadStatus:'uncertain',hold:true},$inc:{revision:1}})
    await event(intent.asset._id,actor,'upload outcome requires review','retained')
  } catch {logger.error('Media upload reconciliation required',{assetId:String(intent.asset._id)})}
}
export async function validateAttachments(collection,data,before={}) {
  const previous=recordReferences(collection,before)
  for (const ref of recordReferences(collection,data)) {
    if (previous.some(r=>r.url===ref.url&&r.publicId===ref.publicId)) continue
    if (!safeUrl(ref.url)) throw fail(400,'Invalid media reference')
    if (!ref.publicId) continue
    if (!validId(ref.publicId)) throw fail(400,'Invalid media reference')
    const asset=await MediaAsset.exists({account:process.env.CLOUDINARY_CLOUD_NAME,deliveryType:'upload',
      resourceType:'image',url:ref.url,publicId:ref.publicId,uploadStatus:'confirmed'})
    if (!asset) throw fail(400,'Unverified media reference; use the original URL or a registered upload')
  }
}
export function compareMedia(assets,refs,inventory,now=Date.now()) {
  const problems=[],missing=[],rows=[]
  const duplicates=new Set(),keys=new Set()
  for (const asset of assets) {
    const key=identity(asset)
    if (keys.has(key)) duplicates.add(key)
    keys.add(key)
  }
  for (const ref of refs) {
    const matches=assets.filter(a=>a.url && a.url===ref.url && (!ref.publicId||ref.publicId===a.publicId))
    if (!matches.length) missing.push(ref)
    if (!safeUrl(ref.url)||matches.length!==1) problems.push(ref)
  }
  for (const asset of assets) {
    const hits=refs.filter(r=>asset.url && r.url===asset.url)
    const owners=new Set(hits.map(r=>JSON.stringify([r.collection,r.recordId])))
    const blocked=duplicates.has(identity(asset)) || !asset.account || !['image','raw'].includes(asset.resourceType) ||
      asset.deliveryType!=='upload' || !validId(asset.publicId) ||
      !safeUrl(asset.url) || asset.uploadStatus!=='confirmed' || hits.some(r=>r.publicId&&r.publicId!==asset.publicId)
    const references=hits.map(({collection,recordId,path})=>({collection,recordId,path}))
      .sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))
    let state=asset.state
    if (blocked) state='unknown'
    else if (owners.size) state=owners.size>1?'shared':'attached'
    else if (problems.length) state='unknown'
    else if (!asset.everAttached) state='pending'
    else state='orphaned'
    rows.push({id:String(asset._id),state,references,blocked:blocked||Boolean(problems.length)})
  }
  return {rows,missing,unresolved:problems,duplicates:[...duplicates],
    pendingReview:assets.filter(a=>!a.everAttached && now-new Date(a.createdAt)>=7*day &&
      !refs.some(r=>a.url && r.url===a.url)).map(a=>String(a._id)),
    urlOnly:refs.filter(r=>!r.publicId),providerOnly:inventory?.filter(a=>!keys.has(identity(a)))??null}
}
export async function reconcileMedia({repair=false,actor='system'}={}) {
  const [assets,refs]=await Promise.all([MediaAsset.find().lean(),inspectMediaReferences()])
  const report=compareMedia(assets,refs)
  if (!repair) return report
  for (const [i,row] of report.rows.entries()) {
    const asset=assets[i]
    if (asset.state===row.state && isDeepStrictEqual(asset.refs||[],row.references) && asset.verifiedAt) continue
    const now=new Date()
    const result=await MediaAsset.updateOne({_id:asset._id,revision:asset.revision},{
      $set:{state:row.state,refs:row.references,verifiedAt:now,everAttached:Boolean(asset.everAttached||['shared','attached'].includes(row.state)),
        orphanedAt:row.state==='orphaned'?(asset.orphanedAt||now):null},$inc:{revision:1}})
    if (result.modifiedCount) await event(asset._id,actor,'reconciled '+asset.state+' to '+row.state,'updated')
  }
  return report
}
export async function afterMediaWrite(collection,before,after,actor) {
  if (collection==='settings') return refreshMedia(collection,actor)
  if (isDeepStrictEqual(recordReferences(collection,before||{}),recordReferences(collection,after||{}))) return
  return refreshMedia(collection,actor)
}
async function refreshMedia(collection,actor) {
  try {await reconcileMedia({repair:true,actor})}
  catch {logger.error('Media references need reconciliation',{collection})}
}
export function eligibility(asset,row,now,days) {
  if (!Number.isFinite(days)||days<1 || !asset.orphanedAt || !Number.isFinite(new Date(asset.orphanedAt).getTime())) return 'retention unavailable'
  if (asset.hold || asset.state!=='orphaned'||asset.uploadStatus!=='confirmed'||!row||row.blocked||row.state!=='orphaned'||row.references.length) return 'held, referenced or unverified'
  if (now-new Date(asset.orphanedAt)<days*day) return 'retention active'
  return 'eligible for review'
}
export async function deletionReview(id,actor) {
  const asset=await MediaAsset.findById(id).lean()
  if (!asset) throw fail(404,'Asset not found')
  let reason='reference inspection failed'
  try {
    const scan=await reconcileMedia()
    const current=await MediaAsset.findById(id).lean()
    reason=current && current.revision===asset.revision?eligibility(current,scan.rows.find(r=>r.id===String(id)),Date.now(),retentionDays()):'registry changed'
  } catch { /* A failed fresh scan is never approval. */ }
  const key=JSON.stringify([String(id),asset.revision,String(actor),reason])
  try {
    await MediaEvent.updateOne({key},{$setOnInsert:{key,assetId:id,actor:String(actor),operation:'deletion dry-run',result:reason,at:new Date()}},{upsert:true})
  } catch(error) {if(error.code!==11000) throw error}
  return {assetId:String(id),dryRun:true,reason}
}
export function retentionDays() {
  return Number(process.env.MEDIA_RETENTION_DAYS??30)
}
