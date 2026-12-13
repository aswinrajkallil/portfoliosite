import {identityResponse} from './identity.js'
import {afterMediaWrite,validateAttachments} from './mediaLifecycle.js'
import {models} from '../models.js'
import {Settings,settingsId} from '../models/portfolio.js'
import {ChatConfig,chatConfigId,resolveConfig,defaults} from '../models/chatConfig.js'
import {fail} from '../middleware/http.js'
import {invalidate} from './promptCache.js'
import {orderSort} from './ordering.js'

export function required(row) {
  if (!row) throw fail(404,'Record not found')
  return row
}
export async function list(name) {
  const sort=name==='messages'?{createdAt:-1}:name==='profile'?{updatedAt:-1}:orderSort
  const rows=await models[name].find().sort(sort).lean()
  return name==='profile'?rows.map(row=>identityResponse(name,row)):rows
}
export async function get(name,id) {return identityResponse(name,required(await models[name].findById(id)))}
export async function create(name,data,actor) {
  await validateAttachments(name,data)
  const row=await models[name].create(data)
  invalidate()
  await afterMediaWrite(name,null,row,actor)
  return identityResponse(name,row)
}
export async function update(name,id,data,actor) {
  const model=models[name]
  const before=required(await model.findById(id).lean())
  await validateAttachments(name,data,before)
  let row
  if (name==='profile' && Object.hasOwn(data,'imageUrl')) {
    const changes={$set:data}
    if (!data.imagePublicId && data.imageUrl!==before.imageUrl) changes.$unset={imagePublicId:1}
    row=await model.findOneAndUpdate({_id:before._id,imageUrl:before.imageUrl??null,imagePublicId:before.imagePublicId??null},changes,{new:true})
    if (!row) throw fail(409,'The profile photo changed. Reload before replacing it.')
  } else {
    if (name==='profile' && data.imagePublicId) throw fail(400,'Profile image URL is required')
    row=await model.findByIdAndUpdate(id,{$set:data},{new:true})
  }
  invalidate()
  await afterMediaWrite(name,before,row,actor)
  return identityResponse(name,row)
}
export async function remove(name,id,actor) {
  const row=required(await models[name].findByIdAndDelete(id))
  invalidate()
  await afterMediaWrite(name,row,null,actor)
  return identityResponse(name,row)
}
function leafChanges(data,groups) {
  const changes={}
  for (const [key,value] of Object.entries(data)) {
    if (groups.includes(key)) {
      for (const [child,entry] of Object.entries(value)) changes[key+'.'+child]=entry
    } else changes[key]=value
  }
  return changes
}
export async function saveSettings(data,actor) {
  const row=await Settings.findByIdAndUpdate(settingsId,{$set:leafChanges(data,['socials','seo'])},{new:true,upsert:true})
  invalidate()
  if (Object.hasOwn(data,"resumeUrl") || Object.hasOwn(data.seo||{},"ogImage")) {
    await afterMediaWrite('settings',null,row,actor)
  }
  return identityResponse('settings',row)
}
async function configWithFallback(row) {
  const settings=row?.greeting?null:await Settings.findById(settingsId).lean()
  return resolveConfig(row,settings?.chatbotGreeting)
}
export async function chatConfig() {return configWithFallback(await ChatConfig.findById(chatConfigId).lean())}
export async function saveChatConfig(data) {
  const changes=data===undefined ? defaults() : leafChanges(data,['knowledge','behaviour'])
  const row=await ChatConfig.findByIdAndUpdate(chatConfigId,{$set:changes},{new:true,upsert:true}).lean()
  invalidate()
  return configWithFallback(row)
}
export async function markRead(id) {
  return required(await models.messages.findByIdAndUpdate(id,{read:true},{new:true}))
}
