import {readFile} from 'node:fs/promises'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import {z} from 'zod'
import {connect} from '../database.js'
import {Admin,inputs,models} from '../models.js'
// TODO(owner): supply verified descriptions and links for Katha, WoofTale and Clinic.
try{
 const projects=JSON.parse(await readFile(new URL('./projects.json',import.meta.url),'utf8')).map(p=>inputs.projects.parse(p))
 await connect()
 if(!await Admin.exists({})){
  const email=z.string().trim().email().toLowerCase().parse(process.env.ADMIN_EMAIL)
  const password=z.string().min(12).refine(p=>Buffer.byteLength(p)<=72).parse(process.env.ADMIN_PASSWORD)
  await Admin.updateOne({email},{$setOnInsert:{passwordHash:await bcrypt.hash(password,12)}},{upsert:true})
 }
 for(const project of projects)await models.projects.updateOne({slug:project.slug},{$setOnInsert:project},{upsert:true})
 console.log('Seed complete.')
}catch{console.error('Seed failed. Check database access and admin environment variables.');process.exitCode=1}
finally{await mongoose.disconnect()}
