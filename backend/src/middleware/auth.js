import jwt from 'jsonwebtoken'
import {Admin} from '../models.js'
import {fail} from './http.js'
export function authenticate(secret){
 return async(req,res,next)=>{
  let claims
  try{claims=jwt.verify(req.headers.cookie?.match(/(?:^|;\s*)session=([^;]+)/)?.[1],secret,{algorithms:['HS256']})}catch{throw fail(401,'Sign in required')}
  req.admin=await Admin.findOne({_id:claims.sub,session:claims.sid})
  if(!req.admin)throw fail(401,'Session expired')
  next()
 }
}
