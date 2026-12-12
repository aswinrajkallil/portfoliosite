import {mediaRoutes} from './media.js'
import {Router} from 'express'
import {inputs} from '../models.js'
import {settingsInput} from '../models/portfolio.js'
import {chatConfigPatch} from '../models/chatConfig.js'
import {validate} from '../middleware/http.js'
import {requireChatWriteOrigin} from '../middleware/origin.js'
import {testChat,testChatInput} from '../controllers/chat.js'
import {imageUpload,pdfUpload,upload,uploadPdf} from '../controllers/uploads.js'
import * as content from '../services/content.js'
import * as published from '../services/publicContent.js'
import {orderedCollections} from '../services/ordering.js'

export const publicContent=Router(), adminContent=Router()
const json=(load,status=200)=>async(req,res)=>res.status(status).json(await load(req))
publicContent.use((req,res,next)=>{
  res.set('Cache-Control','public, max-age=60, stale-while-revalidate=300')
  next()
})
publicContent.get('/site',json(published.site))
publicContent.get('/settings',json(async()=>await published.settings()||{}))
publicContent.get('/profile',json(async()=>await published.profile()||{}))
for (const name of orderedCollections) {
  publicContent.get('/'+name,json(()=>published.publicList(name)))
}
for (const name of ['projects','certificates']) {
  publicContent.get('/'+name+'/:key',json(async req=>content.required(await published.publicDetail(name,req.params.key))))
}
for (const name of [...orderedCollections,'profile','messages']) {
  const path='/'+name
  adminContent.get(path,json(()=>content.list(name)))
  adminContent.get(path+'/:id',json(req=>content.get(name,req.params.id)))
  adminContent.post(path,validate(inputs[name]),json(req=>content.create(name,req.body,req.admin.id),201))
  const update=json(req=>content.update(name,req.params.id,req.body,req.admin.id))
  adminContent.patch(path+'/:id',validate(inputs[name].partial()),update)
  adminContent.put(path+'/:id',validate(inputs[name]),update)
  adminContent.delete(path+'/:id',json(req=>content.remove(name,req.params.id,req.admin.id)))
}
adminContent.patch('/messages/:id/read',json(req=>content.markRead(req.params.id)))
adminContent.patch('/settings',validate(settingsInput),json(req=>content.saveSettings(req.body,req.admin.id)))
adminContent.post('/uploads',imageUpload,upload)
adminContent.post('/uploads/resume',pdfUpload,uploadPdf)
adminContent.use('/media',mediaRoutes)
adminContent.get('/chat-config',json(content.chatConfig))
adminContent.use('/chat-config',requireChatWriteOrigin)
adminContent.patch('/chat-config',validate(chatConfigPatch),json(req=>content.saveChatConfig(req.body)))
adminContent.post('/chat-config/test',validate(testChatInput),testChat)
adminContent.post('/chat-config/reset',json(()=>content.saveChatConfig()))
