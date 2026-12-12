import {Router} from 'express'
import {z} from 'zod'
import {MediaAsset,MediaEvent,mediaStates} from '../models/media.js'
import {deletionReview,reconcileMedia} from '../services/mediaLifecycle.js'
import {fail} from '../middleware/http.js'
import {limit} from '../utils/limit.js'

export const mediaRoutes=Router()
const objectId=z.string().regex(/^[a-f0-9]{24}$/i)
const page=z.object({state:z.enum(mediaStates).optional(),after:objectId.optional(),
  limit:z.coerce.number().int().min(1).max(100).default(50)}).strict()
export const mediaLimit=limit(60,60000)
mediaRoutes.use(mediaLimit)
mediaRoutes.get('/',async(req,res)=>{
  const {state,after,limit}=page.parse(req.query)
  const filter={}
  if (state) filter.state=state
  if (after) filter._id={$gt:after}
  res.json(await MediaAsset.find(filter).sort({_id:1}).limit(limit).lean())
})
mediaRoutes.get('/reconciliation',async(req,res)=>res.json(await reconcileMedia()))
mediaRoutes.post('/reconciliation',async(req,res)=>res.json(await reconcileMedia({repair:true,actor:req.admin.id})))
mediaRoutes.param('id',(req,res,next,id)=>{objectId.parse(id);next()})
mediaRoutes.get('/:id',async(req,res)=>{
  const asset=await MediaAsset.findById(req.params.id).lean()
  if (!asset) throw fail(404,'Asset not found')
  res.json(asset)
})
mediaRoutes.get('/:id/history',async(req,res)=>{
  res.json(await MediaEvent.find({assetId:req.params.id}).sort({at:-1,_id:-1}).limit(100).lean())
})
mediaRoutes.get('/:id/references',async(req,res)=>{
  const report=await reconcileMedia()
  const match=report.rows.find(row=>row.id===req.params.id)
  if (!match) throw fail(404,'Asset not found')
  res.json(match)
})
mediaRoutes.post('/:id/deletion-review',async(req,res)=>res.json(await deletionReview(req.params.id,req.admin.id)))
