import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import {randomUUID} from 'node:crypto'
import mongoose from 'mongoose'
import {z} from 'zod'
import axios from 'axios'
import {Admin,models,inputs} from './models.js'

export const configId='000000000000000000000001'
export function createApp() {
  const secret=process.env.JWT_SECRET
  if (!secret || secret.length<32) throw Error('JWT_SECRET must contain at least 32 characters')
  const app=express()
  const origins=(process.env.FRONTEND_ORIGINS || 'http://localhost:5173,http://localhost:5174,https://aswinraj.dev,https://www.aswinraj.dev').split(',').map(s=>s.trim())
  const cookie={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/api/admin'}
  if(process.env.RENDER==='true') app.set('trust proxy',1)
  app.use(helmet(),cors({origin:origins,credentials:true}),express.json({limit:'128kb'}))
  app.get('/health',(req,res)=>{
    const ready=mongoose.connection.readyState===1
    res.status(ready?200:503).json({status:ready?'ok':'unavailable',service:'portfolio-backend',uptime:Math.floor(process.uptime()),timestamp:new Date()})
  })
  app.get('/',(req,res)=>res.json({status:'online',service:'Jarvis API'}))
  app.get('/test',(req,res)=>res.json({message:'Backend working'}))
  app.post('/api/chat',rateLimit({windowMs:900000,limit:50,message:{reply:'Too many requests. Please try again later.'}}),async(req,res)=>{
    const message=req.body?.message
    if(typeof message!=='string'||!message.trim()||message.length>8000) return res.status(400).json({reply:'Enter a message of 1–8000 characters.'})
    try {
      const config=await models['chat-config'].findById(configId).select('-_id -__v -createdAt -updatedAt').lean()
      if(!config) return res.status(503).json({reply:'Jarvis configuration is unavailable.'})
      const {instructions,...knowledge}=config
      const {data}=await axios.post('https://openrouter.ai/api/v1/chat/completions',{model:'deepseek/deepseek-chat',messages:[{role:'system',content:[instructions,JSON.stringify(knowledge)].join('\n')},{role:'user',content:message}],max_tokens:200,temperature:0.7},{timeout:30000,headers:{Authorization:'Bearer '+process.env.OPENROUTER_API_KEY,'HTTP-Referer':process.env.APP_URL,'X-Title':'Jarvis'}})
      res.json({reply:data?.choices?.[0]?.message?.content||'No response received'})
    } catch {res.status(503).json({reply:"Sorry, I'm temporarily unavailable. Please try again later."})}
  })
  app.use('/api/admin',(req,res,next)=>{
    res.set('Cache-Control','no-store')
    if(!['GET','HEAD','OPTIONS'].includes(req.method) && (req.get('X-Admin-Request')!=='1'||(req.get('Origin') && !origins.includes(req.get('Origin')) && req.get('Origin')!==process.env.APP_URL))) return res.sendStatus(403)
    next()
  })
  app.post('/api/admin/auth/login',rateLimit({windowMs:900000,limit:10}),async(req,res)=>{
    const {email,password}=z.object({email:z.string().email().toLowerCase(),password:z.string().min(1).max(72)}).strict().parse(req.body)
    const admin=await Admin.findOne({email}).select('+hash')
    if(!admin || !await bcrypt.compare(password,admin.hash)) return res.status(401).json({error:'Invalid credentials'})
    admin.session=randomUUID()
    await admin.save()
    res.cookie('session',jwt.sign({sid:admin.session},secret,{subject:String(admin._id),expiresIn:'8h'}),{...cookie,maxAge:28800000}).json({email})
  })
  app.use('/api/admin',async(req,res,next)=>{
    let payload
    try {payload=jwt.verify(req.headers.cookie?.match(/(?:^|;\s*)session=([^;]+)/)?.[1],secret,{algorithms:['HS256']})} catch {return res.sendStatus(401)}
    req.admin=await Admin.findOne({_id:payload.sub,session:payload.sid})
    if(!req.admin)return res.sendStatus(401)
    next()
  })
  app.get('/api/admin/auth/me',(req,res)=>res.json({email:req.admin.email}))
  app.post('/api/admin/auth/logout',async(req,res)=>{await Admin.updateOne({_id:req.admin.id,session:req.admin.session},{$unset:{session:1}});res.clearCookie('session',cookie).sendStatus(204)})
  for(const [name,model] of Object.entries(models)){
    const path='/api/admin/'+name
    if(name==='chat-config'){
      app.get(path,async(req,res)=>res.json(await model.findById(configId)))
      app.put(path,async(req,res)=>res.json(await model.findByIdAndUpdate(configId,inputs[name].parse(req.body),{new:true,upsert:true})))
      continue
    }
    app.get(path,async(req,res)=>res.json(await model.find().sort({displayOrder:1,_id:1})))
    app.post(path,async(req,res)=>res.status(201).json(await model.create(inputs[name].parse(req.body))))
    const item=path+'/:id'
    async function send(res,query){const row=await query;if(!row)return res.sendStatus(404);res.json(row)}
    app.get(item,(req,res)=>send(res,model.findById(req.params.id)))
    app.put(item,(req,res)=>send(res,model.findByIdAndUpdate(req.params.id,inputs[name].partial().parse(req.body),{new:true})))
    app.delete(item,(req,res)=>send(res,model.findByIdAndDelete(req.params.id)))
    if(['projects','certificates'].includes(name)){
      const publicPath='/api/'+name
      app.get(publicPath,async(req,res)=>res.json(await model.find({published:true}).sort({displayOrder:1,_id:1})))
      app.get(publicPath+'/:key',(req,res)=>send(res,model.findOne({[name==='projects'?'slug':'_id']:req.params.key,published:true})))
    }
  }
  app.use((err,req,res,next)=>{
    const status=err instanceof z.ZodError||err.name==='CastError'?400:err.code===11000?409:err.status||500
    res.status(status).json({error:err instanceof z.ZodError?err.issues.map(i=>i.path.join('.')+' '+i.message).join(', '):({400:'Invalid request',409:'Duplicate record',413:'Request too large'})[status]||'Request failed'})
  })
  return app
}
