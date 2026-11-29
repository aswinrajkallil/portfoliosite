import {Router} from 'express'
import {models,inputs} from '../models.js'
import {Settings,settingsId,settingsInput} from '../models/portfolio.js'
import {validate,fail} from '../middleware/http.js'
import {invalidate} from '../controllers/chat.js'
import {imageUpload,upload} from '../controllers/uploads.js'
export const publicContent=Router(), adminContent=Router()
async function result(res,query){
 const row=await query
 if(!row)throw fail(404,'Record not found')
 res.json(row)
}
for(const name of ['projects','skills','experience','education','certificates','profile','messages']){
 const model=models[name], path='/'+name
 const sort={order:1,displayOrder:1,_id:1}
 if(['projects','certificates','skills','experience','education'].includes(name)){
  const filter=['projects','certificates'].includes(name)?{published:true}:{}
  publicContent.get(path,async(req,res)=>res.json(await model.find(filter).sort(sort).lean()))
  if(name==='projects'||name==='certificates')publicContent.get(path+'/:key',(req,res)=>result(res,model.findOne({...filter,[name==='projects'?'slug':'_id']:req.params.key})))
 }
 adminContent.get(path,async(req,res)=>res.json(await model.find().sort(name==='messages'?{createdAt:-1}:sort).lean()))
 adminContent.get(path+'/:id',(req,res)=>result(res,model.findById(req.params.id)))
 adminContent.post(path,validate(inputs[name]),async(req,res)=>{const row=await model.create(req.body);invalidate();res.status(201).json(row)})
 const update=async(req,res)=>{await result(res,model.findByIdAndUpdate(req.params.id,{$set:req.body},{new:true}));invalidate()}
 adminContent.patch(path+'/:id',validate(inputs[name].partial()),update)
 adminContent.put(path+'/:id',validate(inputs[name].partial()),update)
 adminContent.delete(path+'/:id',async(req,res)=>{await result(res,model.findByIdAndDelete(req.params.id));invalidate()})
}
adminContent.patch('/messages/:id/read',(req,res)=>result(res,models.messages.findByIdAndUpdate(req.params.id,{read:true},{new:true})))
publicContent.get('/settings',async(req,res)=>res.json(await Settings.findById(settingsId).lean()||{}))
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
