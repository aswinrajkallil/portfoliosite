import {Router} from 'express'
import {login,logout} from '../services/session.js'
import {z} from 'zod'
import {authenticate} from '../middleware/auth.js'
import {validate} from '../middleware/http.js'
import {limit} from '../utils/limit.js'
export function authRoutes({secret,cookie}){
 const router=Router()
 router.post('/login',limit(5,900000,{skipSuccessfulRequests:true}),validate(z.object({email:z.string().trim().email().toLowerCase(),password:z.string().min(1).max(72)}).strict()),async(req,res)=>{
  const {email,token}=await login(req.body,secret)
  res.cookie('session',token,{...cookie,maxAge:28800000}).json({email})
 })
 router.use(authenticate(secret))
 router.get('/me',(req,res)=>res.json({email:req.admin.email}))
 router.post('/logout',async(req,res)=>{
  await logout(req.admin)
  res.clearCookie('session',cookie)
  if (res.locals.version===2) return res.json({})
  res.sendStatus(204)
 })
 return router
}
