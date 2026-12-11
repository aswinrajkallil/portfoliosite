import {Router} from 'express'
import {models,inputs} from '../models.js'
import {Settings,settingsId,settingsInput} from '../models/portfolio.js'
import {validate,fail} from '../middleware/http.js'
import {ChatConfig,chatConfigId,chatConfigPatch,defaults,publicChatInput,resolveConfig} from '../models/chatConfig.js'
import {invalidate,testChat,testChatInput} from '../controllers/chat.js'
import {destroyCloudinaryImage,imageUpload,pdfUpload,upload,uploadPdf} from '../controllers/uploads.js'
export const publicContent=Router(), adminContent=Router()
publicContent.use((req,res,next)=>{
 res.set('Cache-Control','public, max-age=60, stale-while-revalidate=300')
 next()
})
publicContent.get('/site',async(req,res)=>{
 const [settings,projects,skills,experience,education,certificates,profile,chatRow]=await Promise.all([
  Settings.findById(settingsId).lean(),
  models.projects.find({published:true}).sort({order:1,_id:1}).lean(),
  models.skills.find().sort({order:1,_id:1}).lean(),
  models.experience.find().sort({order:1,_id:1}).lean(),
  models.education.find().sort({order:1,_id:1}).lean(),
  models.certificates.find({published:true}).sort({order:1,_id:1}).lean(),
  models.profile.findOne().sort({updatedAt:-1}).lean(),
  ChatConfig.findById(chatConfigId).lean()
 ])
 res.json({chatConfig:publicChatInput.parse(resolveConfig(chatRow,settings?.chatbotGreeting)),settings:settings||{},projects,skills,experience,education,certificates,profile:profile||{}})
})
async function result(res,query){
 const row=await query
 if(!row)throw fail(404,'Record not found')
 res.json(row)
}
function imageIds(row){
 const images=[row?.coverImage,...(Array.isArray(row?.gallery)?row.gallery:[])]
 return new Set(images.map(image=>image&&typeof image==='object'?image.publicId:undefined).filter(Boolean))
}
async function cleanupRemovedImages(before,after){
 const retained=imageIds(after)
 for(const publicId of imageIds(before))if(!retained.has(publicId))await destroyCloudinaryImage(publicId)
}
for(const name of ['projects','skills','experience','education','certificates','profile','messages']){
 const model=models[name], path='/'+name
 const sort={order:1,_id:1}
 if(['projects','certificates','skills','experience','education'].includes(name)){
  const filter=['projects','certificates'].includes(name)?{published:true}:{}
  publicContent.get(path,async(req,res)=>res.json(await model.find(filter).sort(sort).lean()))
  if(name==='projects'||name==='certificates')publicContent.get(path+'/:key',(req,res)=>result(res,model.findOne({...filter,[name==='projects'?'slug':'_id']:req.params.key})))
 }
 adminContent.get(path,async(req,res)=>res.json(await model.find().sort(name==='messages'?{createdAt:-1}:name==='profile'?{updatedAt:-1}:sort).lean()))
 adminContent.get(path+'/:id',(req,res)=>result(res,model.findById(req.params.id)))
 adminContent.post(path,validate(inputs[name]),async(req,res)=>{const row=await model.create(req.body);invalidate();res.status(201).json(row)})
 const update=async(req,res)=>{
  const before=await model.findById(req.params.id).lean()
  if(!before)throw fail(404,'Record not found')
  if(name==='profile' && Object.hasOwn(req.body,'imageUrl')){
   const changes={$set:req.body}
   if(!req.body.imagePublicId && req.body.imageUrl!==before.imageUrl)changes.$unset={imagePublicId:1}
   const row=await model.findOneAndUpdate({_id:before._id,imageUrl:before.imageUrl??null,imagePublicId:before.imagePublicId??null},changes,{new:true})
   if(!row)throw fail(409,'The profile photo changed. Reload before replacing it.')
   invalidate()
   if(before.imagePublicId && before.imagePublicId!==row.imagePublicId)await destroyCloudinaryImage(before.imagePublicId)
   return res.json(row)
  }
  if(name==='profile' && req.body.imagePublicId)throw fail(400,'Profile image URL is required')
  const row=await model.findByIdAndUpdate(req.params.id,{$set:req.body},{new:true})
  await cleanupRemovedImages(before,row?.toObject())
  invalidate()
  res.json(row)
 }
 adminContent.patch(path+'/:id',validate(inputs[name].partial()),update)
 adminContent.put(path+'/:id',validate(inputs[name]),update)
 adminContent.delete(path+'/:id',async(req,res)=>{
  const before=await model.findById(req.params.id).lean()
  if(!before)throw fail(404,'Record not found')
  const row=await model.findByIdAndDelete(req.params.id)
  if(name==='profile' && row?.imagePublicId)await destroyCloudinaryImage(row.imagePublicId)
  await cleanupRemovedImages(before,null)
  invalidate()
  res.json(row)
 })
}
adminContent.patch('/messages/:id/read',(req,res)=>result(res,models.messages.findByIdAndUpdate(req.params.id,{read:true},{new:true})))
publicContent.get('/settings',async(req,res)=>res.json(await Settings.findById(settingsId).lean()||{}))
publicContent.get('/profile',async(req,res)=>res.json(await models.profile.findOne().sort({updatedAt:-1}).lean()||{}))
adminContent.patch('/settings',validate(settingsInput),async(req,res)=>{
 const changes={}
 for(const [key,value] of Object.entries(req.body)){
  if(key==='socials'||key==='seo')for(const [child,entry] of Object.entries(value))changes[key+'.'+child]=entry
  else changes[key]=value
 }
 const row=await Settings.findByIdAndUpdate(settingsId,{$set:changes},{new:true,upsert:true})
 invalidate()
 res.json(row)
})
adminContent.post('/uploads',imageUpload,upload)
adminContent.post('/uploads/resume',pdfUpload,uploadPdf)

async function adminConfig(row) {
  const settings = row?.greeting ? null : await Settings.findById(settingsId).lean()
  return resolveConfig(row, settings?.chatbotGreeting)
}
adminContent.get('/chat-config', async (req,res) => {
  res.json(await adminConfig(await ChatConfig.findById(chatConfigId).lean()))
})
adminContent.use('/chat-config', (req,res,next) => {
  if (req.method !== 'GET' && !req.get('origin')) throw fail(403,'Origin required')
  next()
})
adminContent.patch('/chat-config', validate(chatConfigPatch), async (req,res) => {
  const changes = {}
  for (const [key,value] of Object.entries(req.body)) {
    if (key === 'knowledge' || key === 'behaviour') {
      for (const [field,entry] of Object.entries(value)) changes[key+'.'+field] = entry
    } else changes[key] = value
  }
  const row = await ChatConfig.findByIdAndUpdate(chatConfigId, {$set:changes}, {new:true,upsert:true}).lean()
  invalidate()
  res.json(await adminConfig(row))
})
adminContent.post('/chat-config/test', validate(testChatInput), testChat)
adminContent.post('/chat-config/reset', async (req,res) => {
  const row = await ChatConfig.findByIdAndUpdate(chatConfigId, {$set:defaults()}, {new:true,upsert:true}).lean()
  invalidate()
  res.json(await adminConfig(row))
})
