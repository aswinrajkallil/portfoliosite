import { CONTACT_EMAIL, socialNetwork } from '../../../shared/portfolio.mjs'
import mongoose from 'mongoose'
import {z} from 'zod'


const str=z.string().trim().min(1).max(500)
const detail=z.string().trim().max(16000).optional()
const url=z.string().url().max(2048).regex(/^https?:\/\//i)


const copyFields=['footerName','footerTagline','copyrightText','chatbotGreeting','contactTitle','contactDescription','roadmapTitle','roadmapDescription','techStackTitle','connectTitle','technologiesTitle','technologiesDescription']
const settingsFields=Object.fromEntries(copyFields.map(key=>[key,detail]))
export const settingsInput=z.object({heroTitle:str,heroSubtitle:str,heroDescription:detail,availability:z.boolean(),profileDisplayMode:z.enum(['photo','avatar']),email:z.literal(CONTACT_EMAIL),location:str,socials:z.object({github:url.refine(v=>socialNetwork(v)==='GitHub'),linkedin:url.refine(v=>socialNetwork(v)==='LinkedIn')}).partial().strict(),resumeUrl:z.string().trim().pipe(url.or(z.literal(''))),seo:z.object({title:str,description:detail,ogImage:url}).partial().strict(),...settingsFields}).partial().strict()
export const settingsId='000000000000000000000002'
export const Settings=mongoose.model('SiteSettings',new mongoose.Schema({heroTitle:String,heroSubtitle:String,heroDescription:String,availability:Boolean,profileDisplayMode:{type:String,enum:['avatar','photo'],default:'avatar'},email:String,location:String,socials:{github:String,linkedin:String},resumeUrl:String,footerName:String,footerTagline:String,copyrightText:String,chatbotGreeting:String,contactTitle:String,contactDescription:String,roadmapTitle:String,roadmapDescription:String,techStackTitle:String,connectTitle:String,technologiesTitle:String,technologiesDescription:String,seo:{title:String,description:String,ogImage:String}},{timestamps:true}))
