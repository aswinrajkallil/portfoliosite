import mongoose from 'mongoose'
import {z} from 'zod'


const str=z.string().trim().min(1).max(500)
const detail=z.string().trim().max(16000).optional()
const url=z.string().url().max(2048).regex(/^https?:\/\//i)


export const settingsInput=z.object({heroTitle:str,heroSubtitle:str,heroDescription:detail,availability:z.boolean(),email:z.string().email(),location:str,socials:z.object({github:url,linkedin:url,instagram:url}).partial().strict(),resumeUrl:url,seo:z.object({title:str,description:detail,ogImage:url}).partial().strict()}).partial().strict()
export const settingsId='000000000000000000000002'
export const Settings=mongoose.model('SiteSettings',new mongoose.Schema({heroTitle:String,heroSubtitle:String,heroDescription:String,availability:Boolean,email:String,location:String,socials:{github:String,linkedin:String,instagram:String},resumeUrl:String,seo:{title:String,description:String,ogImage:String}},{timestamps:true}))
