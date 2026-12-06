import {ZodError} from 'zod'
import {logger} from '../logger.js'
export const fail=(status,message)=>Object.assign(new Error(message),{status,expose:true})
export const validate=schema=>(req,res,next)=>{req.body=schema.parse(req.body);next()}
export function guardChatMessages(req,res,next){
 if(Array.isArray(req.body?.messages)&&req.body.messages.length>10)return next(fail(400,'Validation failed'))
 next()
}
export const notFound=(req,res,next)=>next(fail(404,'Route not found'))
export function errorHandler(err,req,res,next){
 const invalid=err instanceof ZodError
 const status=invalid||err.name==='CastError'?400:err.code==='LIMIT_FILE_SIZE'?413:err.name==='MulterError'?400:err.code===11000?409:err.status||500
 const message=invalid?'Validation failed':err.expose && err.type!=='entity.parse.failed'?err.message:({400:'Invalid request',404:'Not found',409:'Record already exists',413:'Request too large'})[status]||'Request failed'
 const body={message}
 if(invalid)body.errors=err.issues.map(i=>({field:i.path.join('.'),message:i.message}))
 if(req.path==='/api/chat')body.reply=message
 if(status>=500)logger.error('request failed',{
  status,
  route:req.path,
  method:req.method,
  message:err.message,
  stack:err.stack,
 })
 if(res.headersSent)return next(err)
 res.status(status).json(body)
}
