import { CONTACT_EMAIL } from '../../../shared/portfolio.mjs'
import {readFile} from 'node:fs/promises'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import {z} from 'zod'
import {connect} from '../database.js'
import {Admin,inputs,models} from '../models.js'
import {Settings,settingsId,settingsInput} from '../models/portfolio.js'
import {ChatConfig,chatConfigId,defaults} from '../models/chatConfig.js'
// TODO(owner): review Katha, WoofTale, and Clinic before publishing them.
try{
 const readSeed=async name=>JSON.parse(await readFile(new URL(`./${name}.json`,import.meta.url),'utf8'))
 const projects=(await readSeed('projects')).map(p=>inputs.projects.parse(p))
 await connect()
 if(!await Admin.exists({})){
  const email=z.string().trim().email().toLowerCase().parse(process.env.ADMIN_EMAIL)
  const password=z.string().min(12).refine(p=>Buffer.byteLength(p)<=72).parse(process.env.ADMIN_PASSWORD)
  await Admin.updateOne({email},{$setOnInsert:{passwordHash:await bcrypt.hash(password,12)}},{upsert:true})
 }
 for(const project of projects)await models.projects.updateOne({slug:project.slug},{$setOnInsert:project},{upsert:true})
 for(const [collection,filter] of [
  ['skills',row=>({name:row.name})],
  ['experience',row=>({company:row.company,role:row.role})],
  ['education',row=>({institution:row.institution,course:row.course})],
  ['certificates',row=>({title:row.title,issuer:row.issuer})],
 ]){
  for(const entry of await readSeed(collection)){
   const record=inputs[collection].parse(entry)
   await models[collection].updateOne(filter(record),{$setOnInsert:record},{upsert:true})
  }
 }
 const profile=inputs.profile.parse({...await readSeed('profile'),email:CONTACT_EMAIL})
 await models.profile.updateOne({_id:'000000000000000000000003'},{$setOnInsert:profile},{upsert:true})
 const settings=settingsInput.parse({...await readSeed('settings'),email:CONTACT_EMAIL})
 await Settings.updateOne({_id:settingsId},{$setOnInsert:settings},{upsert:true})
 const existingSettings=await Settings.findById(settingsId).lean()
 await ChatConfig.updateOne({_id:chatConfigId},{$setOnInsert:defaults(existingSettings?.chatbotGreeting)},{upsert:true})
 console.log('Seed complete.')
}catch{console.error('Seed failed. Check database access and admin environment variables.');process.exitCode=1}
finally{await mongoose.disconnect()}
