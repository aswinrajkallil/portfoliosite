import {noIndex,denyCrawling} from './middleware/robots.js'
import express from 'express'
import mongoose from 'mongoose'
import helmet from 'helmet'
import cors from 'cors'
import {environment} from './config/environment.js'
import {authenticate} from './middleware/auth.js'
import {errorHandler,guardChatMessages,notFound,validate,fail} from './middleware/http.js'
import {authRoutes} from './routes/auth.js'
import {publicContent,adminContent} from './routes/content.js'
import {dashboard} from './routes/dashboard.js'
import {chat,chatInput} from './controllers/chat.js'
import {contact,contactInput} from './controllers/contact.js'
import {limit} from './utils/limit.js'
import {requestLogger} from './logger.js'

export function createApp(){
 const config=environment(),app=express()
 app.set('trust proxy',1)
 app.use(['/api','/admin','/aswin','/robots.txt'],noIndex)
 app.use(requestLogger,helmet(),cors({origin:config.origins,credentials:true}),express.json({limit:'128kb'}))
 app.get('/robots.txt',denyCrawling)
 app.get('/api/health',(req,res)=>res.json({status:'ok',service:'portfolio-backend'}))
 app.get('/health',(req,res)=>{
  const ready=mongoose.connection.readyState===1
  res.status(ready?200:503).json({status:ready?'ok':'unavailable',service:'portfolio-backend',uptime:Math.floor(process.uptime()),timestamp:new Date()})
 })
 app.get('/',(req,res)=>res.json({status:'online'}))
 app.post('/api/chat',limit(50,900000),guardChatMessages,validate(chatInput),chat)
 app.post('/api/contact',limit(5,3600000),validate(contactInput),contact)
 app.use('/admin',dashboard)
 app.use(['/api/auth','/api/admin'],(req,res,next)=>{
  res.set('Cache-Control','no-store')
  const origin=req.get('origin')
  let appOrigin
  try { appOrigin = process.env.APP_URL ? new URL(process.env.APP_URL).origin : undefined } catch { appOrigin = undefined }
  if(!['GET','HEAD','OPTIONS'].includes(req.method) && origin && ![...config.origins,appOrigin].filter(Boolean).includes(origin))throw fail(403,'Origin denied')
  next()
 })
 app.use(['/api/auth','/api/admin/auth'],authRoutes(config))
 app.use('/api/admin',authenticate(config.secret),adminContent)
 app.use('/api',publicContent)
 app.use(notFound,errorHandler)
 return app
}
