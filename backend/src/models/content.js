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
export const definitions = {
  projects: {title:required, slug:required.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/), shortDescription:optional, description:optional, technologies:list, category:optional, imageUrl:url, gallery:z.array(z.string().url().regex(/^https?:\/\//i)).max(100).default([]), githubUrl:url, liveUrl:url, featured:flag, completionStatus:optional, published:flag, displayOrder:order, startDate:date, completionDate:date},
  certificates: {title:required, issuer:required, description:optional, credentialId:optional, imageUrl:url, verificationUrl:url, issueDate:date, expiryDate:date, skills:list, displayOrder:order, published:flag},
  profile: {name:required, title:optional, introduction:optional, about:optional, imageUrl:url, resumeUrl:url, email:z.string().email().optional(), socialLinks:z.array(z.string().url().regex(/^https?:\/\//i)).default([]), location:optional},
  skills: {name:required, category:optional, proficiency:optional, displayOrder:order},
  experience: {title:required, company:required, description:optional, startDate:date, endDate:date, current:flag},
  education: {institution:required, degree:required, field:optional, startDate:date, endDate:date, description:optional},
  messages: {name:required, email:z.string().email(), message:required},
  'chat-config': {name:optional,title:optional,introduction:optional,about:optional,education:list,skills:list,experience:list,projects:list,certifications:list,achievements:list,careerGoals:list,contact:optional,instructions:optional, faqs:z.array(z.object({question:required,answer:required}).strict()).max(200).default([])}
}
const image=z.object({url:z.string().url().regex(/^https?:\/\//i),publicId:required}).strict()
Object.assign(definitions.projects,{summary:optional,techStack:z.array(required).max(100).optional(),status:z.enum(['completed','in-progress']).optional(),coverImage:image.optional(),gallery:z.array(z.union([image,z.string().url().regex(/^https?:\/\//i)])).max(100).default([]),order,published:z.boolean().default(true)})
Object.assign(definitions.skills,{group:z.enum(['Frontend','Backend','Database','Tools']),iconKey:required.optional(),level:z.number().min(0).max(100).optional(),order})
Object.assign(definitions.experience,{role:required,title:required.optional(),order})
Object.assign(definitions.education,{course:required,degree:required.optional()})
Object.assign(definitions.messages,{read:z.boolean().default(false)})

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
export const models = {}
export const inputs = {}
for (const [name, fields] of Object.entries(definitions)) {
  inputs[name] = z.object(fields).strict()
  const schema = new mongoose.Schema(Object.fromEntries(Object.entries(fields).map(([key,field]) => [key, storageType(field)])), {timestamps:true})
  if (name === 'projects') schema.index({slug:1},{unique:true})
  if (fields.published) schema.index({published:1,displayOrder:1})
  models[name] = mongoose.model(name, schema)
}
export const Admin = mongoose.model('Admin', new mongoose.Schema({ email:{type:String,unique:true,required:true}, passwordHash:{type:String,select:false}, hash:{type:String,select:false}, session:String }))
