import {randomUUID} from 'node:crypto'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import {Admin} from '../models.js'
import {fail} from '../middleware/http.js'

export async function login({email,password},secret) {
  const admin=await Admin.findOne({email}).select('+passwordHash')
  if(!admin||!await bcrypt.compare(password,admin.passwordHash))throw fail(401,'Invalid credentials')
  admin.session=randomUUID()
  await admin.save()
  const token=jwt.sign({sid:admin.session},secret,{algorithm:'HS256',subject:admin.id,expiresIn:'8h'})
  return {email:admin.email,token}
}

export function logout(admin) {
  return Admin.updateOne({_id:admin.id,session:admin.session},{$unset:{session:1}})
}
