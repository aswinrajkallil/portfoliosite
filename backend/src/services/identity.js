import { CONTACT_EMAIL, socialNetwork } from '../../../shared/portfolio.mjs'
// Stored profile and settings are separate legacy contracts. Shadow projections may
// inherit an absent field; the live view must preserve absence, null and overrides.
export const profileFields='name title headline introduction about imageUrl imagePublicId resumeUrl email socialLinks location'
export const settingsFields='heroTitle heroSubtitle heroDescription availability profileDisplayMode email location socials resumeUrl seo footerName footerTagline copyrightText chatbotGreeting contactTitle contactDescription roadmapTitle roadmapDescription techStackTitle connectTitle technologiesTitle technologiesDescription'
export const seoFields='title description ogImage'
const metadata='_id createdAt updatedAt __v'
export function pickFields(row,keys) {
  return Object.fromEntries(keys.split(' ').filter(key=>Object.hasOwn(row,key)).map(key=>[key,row[key]]))
}
export function legacyIdentity(kind,row) {
  if (!row) return row
  const fields=kind==='profile'?profileFields:settingsFields
  const view=pickFields(row,fields+' '+metadata)
  if (view.socials) view.socials=pickFields(view.socials,'github linkedin')
  if (view.seo) view.seo=pickFields(view.seo,seoFields)
  return view
}
export const ownership=Object.freeze({
  profile:profileFields.split(' '),
  siteContent:settingsFields.split(' ').filter(key=>!['email','location','resumeUrl','socials','seo','chatbotGreeting'].includes(key)),
  seo:seoFields.split(' '),
  chatbot:['greeting'],
})

export function identityResponse(kind, row) {
  if (!row || !['settings','profile'].includes(kind)) return row
  const view = legacyIdentity(kind, row.toObject?.() ?? row)
  if (Object.hasOwn(view,'email')) view.email = CONTACT_EMAIL
  if (Array.isArray(view.socialLinks)) view.socialLinks = view.socialLinks.filter(socialNetwork)
  if (kind === 'settings') {
    view.profileDisplayMode ??= 'avatar'
    if (view.socials) view.socials = Object.fromEntries(Object.entries(view.socials).filter(([key,url]) => socialNetwork(url)?.toLowerCase() === key))
  }
  return view
}
