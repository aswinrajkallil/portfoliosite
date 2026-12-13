import { CONTACT_EMAIL, socialNetwork } from '../../../shared/portfolio.mjs'
import mongoose from 'mongoose'
import { z } from 'zod'

const text = z.string().trim().max(16000)
const required = text.min(1)
const url = z.string().max(2048).url().regex(/^https?:\/\//i).or(z.literal('')).optional()
const date = z.string().date().or(z.literal('')).optional()
const list = z.array(required).max(200).default([])
const order = z.number().int().default(0)
const flag = z.boolean().default(false)
const optional = text.optional()
const image=z.object({url:z.string().url().regex(/^https?:\/\//i),publicId:optional}).strict()
export const definitions = {
  projects: {title:required, slug:required.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/), summary:optional, description:optional, techStack:list, category:optional, coverImage:image.optional(), gallery:z.array(z.union([image,z.string().url().regex(/^https?:\/\//i)])).max(100).default([]), githubUrl:url, liveUrl:url, featured:flag, phase:optional, status:optional, published:flag, order, startDate:date, completionDate:date},
  certificates: {title:required, issuer:required, description:optional, credentialId:optional, coverImage:image.optional(), verificationUrl:url, issueDate:date, expiryDate:date, skills:list, order, published:flag},
  profile: {name:required, title:optional, introduction:optional, about:optional, imageUrl:url, imagePublicId:z.string().regex(/^portfolio\/profile\/[\w-]+$/).optional(), resumeUrl:url, email:z.literal(CONTACT_EMAIL).optional(), socialLinks:z.array(z.string().url().refine(v=>Boolean(socialNetwork(v)), 'Enter a GitHub or LinkedIn URL')).max(100).default([]), location:optional},
  skills: {name:required, category:optional, proficiency:optional, order},
  experience: {title:optional, company:required, description:optional, startDate:date, endDate:date, current:flag, order},
  education: {institution:required, degree:required, field:optional, startDate:date, endDate:date, description:optional, order},
  messages: {name:required, email:z.string().email(), message:required},
}
definitions.projects.coverImage=image.optional()
definitions.projects.status=z.enum(['planned','in-progress','completed']).optional()
definitions.projects.published=z.boolean().default(true)
definitions.skills.group=z.enum(['Frontend','Backend','Database','Tools'])
definitions.skills.iconKey=required.optional()
definitions.skills.level=z.number().min(0).max(100).optional()
definitions.experience.role=required.optional()
Object.assign(definitions.education,{course:required,degree:optional})
Object.assign(definitions.messages,{read:z.boolean().default(false)})
Object.assign(definitions.messages,{emailFailed:z.boolean().default(false)})

// Translate validated scalar and array fields to their corresponding BSON types.
function storageType(field) {
  if (field instanceof z.ZodOptional || field instanceof z.ZodDefault) return storageType(field._def.innerType)
  if (field instanceof z.ZodArray) return [storageType(field.element)]
  if (field instanceof z.ZodBoolean) return Boolean
  if (field instanceof z.ZodNumber) return Number
  if (field instanceof z.ZodObject) return new mongoose.Schema(Object.fromEntries(Object.entries(field.shape).map(([key,value])=>[key,storageType(value)])),{_id:false})
  if (field instanceof z.ZodUnion && field.options.some(option=>option instanceof z.ZodObject)) return mongoose.Schema.Types.Mixed
  return String
}
const dateFields=new Set(['startDate','completionDate','issueDate','expiryDate','endDate'])
export const models = {}
export const inputs = {}
for (const [name, fields] of Object.entries(definitions)) {
  inputs[name] = z.object(fields).strict()
  const schema = new mongoose.Schema(Object.fromEntries(Object.entries(fields).map(([key,field]) => [key, dateFields.has(key) ? Date : storageType(field)])), {timestamps:true})
  if (name === 'projects') schema.index({slug:1},{unique:true})
  if (fields.published) schema.index({published:1,order:1})
  models[name] = mongoose.model(name, schema)
}
export const Admin = mongoose.model('Admin', new mongoose.Schema({ email:{type:String,unique:true,required:true}, passwordHash:{type:String,select:false}, session:String }))
