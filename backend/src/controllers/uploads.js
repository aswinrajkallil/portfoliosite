import {randomUUID} from 'node:crypto'
import multer from 'multer'
import {v2 as cloudinary} from 'cloudinary'
import {fail} from '../middleware/http.js'
import {errorDetails,logger} from '../logger.js'
const types=['image/jpeg','image/png','image/webp']
export const imageUpload=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024,files:1,fields:0,parts:2},fileFilter(req,file,cb){if(types.includes(file.mimetype))cb(null,true);else cb(fail(415,'Use a JPEG, PNG or WebP image'))}}).single('image')
export const pdfUpload=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024,files:1,fields:0,parts:2},fileFilter(req,file,cb){if(file.mimetype==='application/pdf')cb(null,true);else cb(fail(415,'Use a PDF document'))}}).single('file')
export function hasPdfMagicBytes(buffer){return Buffer.isBuffer(buffer)&&buffer.subarray(0,5).toString('ascii')==='%PDF-'}
export async function upload(req,res){
 const b=req.file?.buffer
 if(!b)throw fail(400,'Image is required')
 const kind=b.subarray(0,3).toString('hex')==='ffd8ff'?types[0]:b.subarray(0,8).toString('hex')==='89504e470d0a1a0a'?types[1]:b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'?types[2]:null
 if(kind!==req.file.mimetype)throw fail(415,'Invalid image content')
 cloudinary.config({cloud_name:process.env.CLOUDINARY_CLOUD_NAME,api_key:process.env.CLOUDINARY_API_KEY,api_secret:process.env.CLOUDINARY_API_SECRET})
 try{
  const result=await new Promise((resolve,reject)=>cloudinary.uploader.upload_stream({resource_type:'image',allowed_formats:['jpg','jpeg','png','webp'],folder:req.query.purpose==='profile'?'portfolio/profile':'portfolio'},(err,result)=>err?reject(err):resolve(result)).end(b))
  if(!result?.secure_url?.startsWith('https://') || !result.public_id)throw new Error('Incomplete image upload response')
  res.status(201).json({url:result.secure_url,publicId:result.public_id})
 }catch(error){logger.error('Cloudinary upload failed',errorDetails(error));throw fail(502,'Image upload failed')}
}

export async function uploadPdf(req,res){
 const b=req.file?.buffer
 if(!b)throw fail(400,'PDF is required')
 if(!hasPdfMagicBytes(b))throw fail(415,'Invalid PDF content')
 cloudinary.config({cloud_name:process.env.CLOUDINARY_CLOUD_NAME,api_key:process.env.CLOUDINARY_API_KEY,api_secret:process.env.CLOUDINARY_API_SECRET})
 try{
  const result=await new Promise((resolve,reject)=>{
   const stream=cloudinary.uploader.upload_stream(
    {resource_type:'raw',folder:'portfolio',public_id:`resume-${randomUUID()}.pdf`},
    (err,asset)=>err?reject(err):resolve(asset)
   )
   stream.once('error',reject)
   stream.end(b)
  })
  if(!result?.secure_url)throw new Error('Cloudinary returned no PDF URL')
  res.status(201).json({url:result.secure_url,publicId:result.public_id})
 }catch(error){
  const {status,message}=errorDetails(error)
  logger.error('Cloudinary PDF upload failed',{providerStatus:status,providerMessage:message})
  const hint=status===401||status===403?'Check the Cloudinary credentials and upload permissions.':
   status===400?'Cloudinary rejected the upload parameters. Check the backend log.':
   'Check the backend log for the Cloudinary response.'
  throw fail(502,`PDF upload failed. ${hint}`)
 }
}

export async function destroyCloudinaryImage(publicId){
 if(!publicId)return
 try{
  cloudinary.config({cloud_name:process.env.CLOUDINARY_CLOUD_NAME,api_key:process.env.CLOUDINARY_API_KEY,api_secret:process.env.CLOUDINARY_API_SECRET})
  const result=await cloudinary.uploader.destroy(publicId)
  if(result?.result==='error')logger.error('Cloudinary image cleanup failed',{message:'Cloudinary rejected the destroy request',publicId})
 }catch(error){
  logger.error('Cloudinary image cleanup failed',{...errorDetails(error),publicId})
 }
}
