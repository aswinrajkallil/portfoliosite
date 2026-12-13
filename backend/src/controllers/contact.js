import { CONTACT_EMAIL } from '../../../shared/portfolio.mjs'
import {z} from 'zod'
import {models} from '../models.js'
import {fail} from '../middleware/http.js'
import {errorDetails,logger} from '../logger.js'
export const contactInput=z.object({name:z.string().trim().min(1).max(120),email:z.string().trim().email().max(254),message:z.string().trim().min(1).max(5000),website:z.string().max(2048).optional()}).strict()
export async function contact(req,res){
 const {website,...data}=req.body
 if(!website){
  const saved=await models.messages.create({...data,read:false,emailFailed:false})
  try{
   const response=await fetch('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(10000),headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':String(saved._id)},body:JSON.stringify({from:process.env.CONTACT_FROM,to:[CONTACT_EMAIL],reply_to:data.email,subject:'New portfolio message',text:data.name+' <'+data.email+'>\n\n'+data.message})})
   if(!response.ok)throw Object.assign(new Error('Resend rejected the notification'),{status:response.status})
  }catch(error){
   logger.error('Resend email notification failed',errorDetails(error))
   try{
    await models.messages.updateOne({_id:saved._id},{$set:{emailFailed:true}})
   }catch(updateError){
    logger.error('Could not mark contact message email failure',errorDetails(updateError))
   }
  }
 }
 res.status(201).json({message:'Message received'})
}
