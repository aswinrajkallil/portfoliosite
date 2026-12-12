import mongoose from 'mongoose'

export const mediaStates=['pending','attached','shared','orphaned','unknown']
const reference=new mongoose.Schema({collection:String,recordId:String,path:String},{_id:false})
const asset=new mongoose.Schema({
  account:{type:String,required:true},resourceType:{type:String,enum:['image','raw'],required:true},
  deliveryType:{type:String,default:'upload'},publicId:{type:String,required:true},url:String,providerAssetId:String,
  format:String,width:Number,height:Number,bytes:Number,purpose:String,
  uploadStatus:{type:String,enum:['initiated','confirmed','uncertain'],default:'initiated'},
  state:{type:String,enum:mediaStates,default:'pending'},hold:{type:Boolean,default:false},
  refs:[reference],everAttached:{type:Boolean,default:false},orphanedAt:Date,verifiedAt:Date,revision:{type:Number,default:0},
},{timestamps:true})
asset.index({account:1,resourceType:1,deliveryType:1,publicId:1},{unique:true})
asset.index({url:1})
export const MediaAsset=mongoose.model('MediaAsset',asset)
export const MediaEvent=mongoose.model('MediaEvent',new mongoose.Schema({
  assetId:{type:mongoose.Schema.Types.ObjectId,index:true},actor:String,operation:String,result:String,at:{type:Date,default:Date.now},
  key:{type:String,unique:true,sparse:true},
}))
