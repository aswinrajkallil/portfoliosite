import {fail} from './http.js'

export function adminBoundary(origins) {
  return (req,res,next)=>{
    res.set('Cache-Control','no-store')
    const origin=req.get('origin')
    let appOrigin
    try { appOrigin=new URL(process.env.APP_URL).origin } catch { /* Optional static admin origin. */ }
    if (!['GET','HEAD','OPTIONS'].includes(req.method) && origin &&
        !origins.includes(origin) && origin!==appOrigin) throw fail(403,'Origin denied')
    next()
  }
}

export function requireChatWriteOrigin(req,res,next) {
  if (req.method!=='GET' && !req.get('origin')) throw fail(403,'Origin required')
  next()
}
