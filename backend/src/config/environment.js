import 'dotenv/config'
export function environment(){
 const secret=process.env.JWT_SECRET
 if(!secret||secret.length<32) throw Error('Set JWT_SECRET to at least 32 characters')
 const origins=(process.env.FRONTEND_ORIGINS||'http://localhost:5173').split(',').map(s=>new URL(s.trim()).origin)
 const production=process.env.NODE_ENV==='production'
 const sameSite=process.env.COOKIE_SAME_SITE||'lax'
 if(!['strict','lax','none'].includes(sameSite)||(sameSite==='none'&&!production)) throw Error('Invalid COOKIE_SAME_SITE')
 return {secret,origins,cookie:{httpOnly:true,secure:production,sameSite,path:'/api'}}
}
