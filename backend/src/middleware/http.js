import {ZodError} from 'zod'
export const fail=(status,message)=>Object.assign(new Error(message),{status,expose:true})
export const validate=schema=>(req,res,next)=>{req.body=schema.parse(req.body);next()}
export const notFound=(req,res,next)=>next(fail(404,'Route not found'))
export function errorHandler(err,req,res,next){
 if(res.headersSent)return next(err)
 const invalid=err instanceof ZodError
 const status=invalid||err.name==='CastError'?400:err.code==='LIMIT_FILE_SIZE'?413:err.name==='MulterError'?400:err.code===11000?409:err.status||500
 const message=invalid?'Validation failed':err.expose && err.type!=='entity.parse.failed'?err.message:({400:'Invalid request',404:'Not found',409:'Record already exists',413:'Request too large'})[status]||'Request failed'
 const body={message}
 if(invalid)body.errors=err.issues.map(i=>({field:i.path.join('.'),message:i.message}))
 if(req.path==='/api/chat')body.reply=message
 res.status(status).json(body)
}
