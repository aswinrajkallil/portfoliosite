import {models} from '../models.js'
import {Settings,settingsId} from '../models/portfolio.js'
import {ChatConfig,chatConfigId,publicChatInput,resolveConfig} from '../models/chatConfig.js'
import {orderSort} from './ordering.js'
import {identityResponse,pickFields as pick} from './identity.js'

// Include historical fields used by the legacy renderer. Never pass a whole DB row to a caller.
const fields = {
  projects: 'title slug summary description techStack category coverImage gallery githubUrl liveUrl featured phase status published order startDate completionDate imageUrl technologies shortDescription completionStatus displayOrder',
  certificates: 'title issuer description credentialId coverImage verificationUrl issueDate expiryDate skills order published imageUrl displayOrder',
  skills: 'name category proficiency group iconKey level order displayOrder',
  experience: 'company title role description location startDate endDate current order displayOrder',
  education: 'institution course degree field description location grade result startDate endDate order displayOrder',
}
const knowledge = {
  projects:'title summary description techStack category phase status startDate completionDate liveUrl githubUrl',
  certificates:'title issuer issueDate expiryDate skills',
  skills:'name group category proficiency level',
  experience:'company title role description location startDate endDate current',
  education:'institution course degree field description location grade result startDate endDate',
  profile:'name title headline introduction about location',
  settings:'heroTitle heroSubtitle heroDescription availability location',
}
export function project(name,row,provider=false) {
  if (!row) return row
  if (!provider && (name==='profile'||name==='settings')) return identityResponse(name,row)
  const result = pick(row, provider ? knowledge[name] : fields[name]+' _id createdAt updatedAt __v')
  const image = value => value && typeof value === 'object' ? pick(value,'url publicId') : value
  if (result.coverImage) result.coverImage=image(result.coverImage)
  if (Array.isArray(result.gallery)) result.gallery=result.gallery.map(image)
  return result
}
export function publishedFilter(name) {
  return ['projects','certificates'].includes(name) ? {published:true} : {}
}
export function publicListFields(name) {
  return fields[name]+' _id createdAt updatedAt __v'
}
export async function publicList(name, provider=false) {
  let query=models[name].find(publishedFilter(name))
  if (!provider) query=query.sort(orderSort)
  return (await query.lean()).map(row=>project(name,row,provider))
}
export async function publicDetail(name,key) {
  const field=name==='projects'?'slug':'_id'
  return project(name,await models[name].findOne({...publishedFilter(name),[field]:key}).lean())
}
export async function profile(provider=false) {
  return project('profile',await models.profile.findOne().sort({updatedAt:-1}).lean(),provider)
}
export async function settings(provider=false) {
  return project('settings',await Settings.findById(settingsId).lean(),provider)
}
export function knowledgeSource(name) {
  if (name==='profile') return profile(true)
  if (name==='settings') return settings(true)
  return publicList(name,true)
}
export async function site() {
  const [copy,projects,skills,experience,education,certificates,person,config]=await Promise.all([
    settings(),publicList('projects'),publicList('skills'),publicList('experience'),publicList('education'),
    publicList('certificates'),profile(),ChatConfig.findById(chatConfigId).lean(),
  ])
  return {settings:copy||{},projects,skills,experience,education,certificates,profile:person||{},
    chatConfig:publicChatInput.parse(resolveConfig(config,copy?.chatbotGreeting))}
}
