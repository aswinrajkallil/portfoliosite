import {z} from 'zod'
import {models} from '../models.js'
import {fail} from '../middleware/http.js'
export const contactInput=z.object({name:z.string().trim().min(1).max(120),email:z.string().trim().email().max(254),message:z.string().trim().min(1).max(5000),website:z.string().max(2048).optional()}).strict()
export async function contact(req,res){
 const {website,...data}=req.body
 if(!website){
  const saved=await models.messages.create({...data,read:false})
  try{
   const response=await fetch('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(10000),headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':String(saved._id)},body:JSON.stringify({from:process.env.CONTACT_FROM,to:[process.env.CONTACT_TO],reply_to:data.email,subject:'New portfolio message',text:data.name+' <'+data.email+'>\n\n'+data.message})})
   if(!response.ok)throw Error()
  }catch{throw fail(502,'Message saved. Email notification failed.')}
 }
 res.status(201).json({message:'Message received'})
}
