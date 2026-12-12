import {Router} from 'express'
import {z} from 'zod'
import {adminBoundary} from '../middleware/origin.js'
import {authenticate} from '../middleware/auth.js'
import {validate,fail,notFound} from '../middleware/http.js'
import {models,inputs} from '../models.js'
import {mediaStates,MediaAsset,MediaEvent} from '../models/media.js'
import {settingsInput} from '../models/portfolio.js'
import * as published from '../services/publicContent.js'
import * as content from '../services/content.js'
import {orderSnapshot,orderedCollections,orderSort,replaceOrder} from '../services/ordering.js'
import {dashboard,inbox,inboxInput,pageInput,readPage} from '../services/adminStats.js'
import {deletionReview,reconcileMedia,retentionDays} from '../services/mediaLifecycle.js'
import {mediaLimit} from './media.js'

const id=z.string().regex(/^[a-f0-9]{24}$/)
const orderInput=z.object({revision:z.string().regex(/^[a-f0-9]{64}$/),ids:z.array(id)
  .refine(ids=>new Set(ids).size===ids.length,'Duplicate IDs')}).strict()
const single=(load,status=200)=>async(req,res)=>res.status(status).json(await load(req))
const list=load=>async(req,res)=>{
  const {data,pagination}=await load(req)
  res.locals.pagination=pagination
  res.json(data)
}
const mediaPage=pageInput.extend({state:z.enum(mediaStates).optional()})

export function v2Routes(config,auth) {
  const router=Router(),admin=Router()
  router.use(['/auth','/admin'],adminBoundary(config.origins))
  router.use('/auth',auth)
  router.use('/admin',authenticate(config.secret),admin)
  router.get('/site',single(published.site))
  router.get('/projects/:slug',single(async req=>content.required(await published.publicDetail('projects',req.params.slug))))
  for (const resource of orderedCollections) {
    const path='/'+resource,model=models[resource]
    router.get(path,list(async req=>{
      const page=await readPage(model,published.publishedFilter(resource),orderSort,
        pageInput.parse(req.query),published.publicListFields(resource))
      page.data=page.data.map(row=>published.project(resource,row))
      return page
    }))
    admin.get(path,list(req=>readPage(model,{},orderSort,pageInput.parse(req.query))))
    admin.get(path+'/order',single(()=>orderSnapshot(resource)))
    admin.post(path+'/order',validate(orderInput),single(async req=>{
      await replaceOrder(resource,req.body.revision,req.body.ids)
      return {ids:req.body.ids}
    }))
    admin.get(path+'/:id',single(req=>content.get(resource,id.parse(req.params.id))))
    admin.post(path,validate(inputs[resource]),single(req=>content.create(resource,req.body,req.admin.id),201))
    const update=single(req=>content.update(resource,id.parse(req.params.id),req.body,req.admin.id))
    admin.patch(path+'/:id',validate(inputs[resource].partial()),update)
    admin.put(path+'/:id',validate(inputs[resource]),update)
    admin.delete(path+'/:id',single(req=>content.remove(resource,id.parse(req.params.id),req.admin.id)))
  }
  admin.get('/dashboard',single(dashboard))
  admin.get('/messages',list(req=>inbox(inboxInput.parse(req.query))))
  admin.get('/profile',single(async()=>await published.profile()||{}))
  admin.put('/profile',validate(z.object({id,profile:inputs.profile}).strict()),single(async req=>{
    const active=await published.profile()
    if (!active) throw fail(404,'Profile not found')
    if (String(active._id)!==req.body.id) throw fail(409,'Active profile changed')
    return content.update('profile',req.body.id,req.body.profile,req.admin.id)
  }))
  admin.get('/settings',single(async()=>await published.settings()||{}))
  admin.put('/settings',validate(settingsInput),single(req=>content.saveSettings(req.body,req.admin.id)))
  admin.get('/seo',single(async()=>(await published.settings())?.seo||{}))
  admin.put('/seo',validate(settingsInput.shape.seo.unwrap()),single(async req=>
    (await content.saveSettings({seo:req.body},req.admin.id)).seo||{}))

  admin.use('/media',mediaLimit)
  admin.get('/media/policy',single(()=>({retentionDays:retentionDays(),deletionEnabled:false})))
  admin.get('/media',list(req=>{
    const params=mediaPage.parse(req.query)
    return readPage(MediaAsset,params.state?{state:params.state}:{},{_id:1},params)
  }))
  admin.get('/media/reconciliation',single(()=>reconcileMedia()))
  admin.post('/media/reconciliation',single(req=>reconcileMedia({repair:true,actor:req.admin.id})))
  admin.get('/media/:id',single(async req=>content.required(await MediaAsset.findById(id.parse(req.params.id)).lean())))
  admin.get('/media/:id/references',single(async req=>{
    const key=id.parse(req.params.id)
    return content.required((await reconcileMedia()).rows.find(row=>row.id===key))
  }))
  admin.get('/media/:id/history',list(req=>readPage(MediaEvent,{assetId:id.parse(req.params.id)},
    {at:-1,_id:-1},pageInput.parse(req.query))))
  admin.post('/media/:id/deletion-review',single(req=>deletionReview(id.parse(req.params.id),req.admin.id)))
  router.use(notFound)
  return router
}
