import {Router} from 'express'
import {randomUUID} from 'node:crypto'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import {z} from 'zod'
import {Admin} from '../models.js'
import {authenticate} from '../middleware/auth.js'
import {fail,validate} from '../middleware/http.js'
import {limit} from '../utils/limit.js'
export function authRoutes({secret,cookie}){
 const router=Router()
 router.post('/login',limit(5,900000,{skipSuccessfulRequests:true}),validate(z.object({email:z.string().trim().email().toLowerCase(),password:z.string().min(1).max(72)}).strict()),async(req,res)=>{
  const admin=await Admin.findOne({email:req.body.email}).select('+passwordHash')
  if(!admin||!await bcrypt.compare(req.body.password,admin.passwordHash))throw fail(401,'Invalid credentials')
  admin.session=randomUUID()
  await admin.save()
  const token=jwt.sign({sid:admin.session},secret,{algorithm:'HS256',subject:admin.id,expiresIn:'8h'})
  res.cookie('session',token,{...cookie,maxAge:28800000}).json({email:admin.email})
 })
 router.use(authenticate(secret))
 router.get('/me',(req,res)=>res.json({email:req.admin.email}))
 router.post('/logout',async(req,res)=>{
  await Admin.updateOne({_id:req.admin.id,session:req.admin.session},{$unset:{session:1}})
  res.clearCookie('session',cookie).sendStatus(204)
 })
 return router
}
