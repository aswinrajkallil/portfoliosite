import {isDeepStrictEqual as equal} from 'node:util'
import {z} from 'zod'
import {settingsInput,settingsId} from '../models/portfolio.js'
import {inputs} from '../models.js'
import {legacyIdentity,ownership,pickFields,seoFields} from './identity.js'

const shared=['email','location','resumeUrl']
const presentation={heroTitle:'name',footerName:'name',heroSubtitle:'title',heroDescription:'introduction'}
const dates=new Set(['createdAt','updatedAt','startDate','endDate','completionDate','issueDate','expiryDate'])
const calendar=z.string().date()
function validDate(value) {
  if (value instanceof Date) return Number.isFinite(value.getTime())
  if (typeof value!=='string') return false
  if (calendar.safeParse(value).success) return true
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(value) &&
    calendar.safeParse(value.slice(0,10)).success && z.string().datetime().safeParse(value).success
}
function slot(row,key) {
  return Object.hasOwn(row,key)?{present:true,value:row[key]}:{present:false}
}
function differences(before,after) {
  const changes=[]
  for (const section of ['profile','settings']) {
    for (const key of new Set([...Object.keys(before[section]),...Object.keys(after[section])])) {
      const from=slot(before[section],key),to=slot(after[section],key)
      if (!equal(from,to)) changes.push({field:section+'.'+key,before:from,after:to})
    }
  }
  return changes
}

// Private offline inputs only. activeProfileId identifies the actual legacy read;
// a timestamp tie or several profiles is never resolved by picking an arbitrary winner.
export function planIdentity(snapshot,{mode='dry-run'}={}) {
  if (mode!=='dry-run') throw Error('Only dry-run is supported')
  const {profiles=[],settings=[],activeProfileId,renderedSeo={},records={}}=snapshot
  const conflicts=[],quarantine=[],mapping=[]
  function note(field,source,existing,proposed,rule,manual=true) {
    conflicts.push({field,source,existing,proposed,rule,manual})
  }
  for (const [collection,rows] of Object.entries({...records,profile:profiles,settings})) {
    const seen=new Set()
    for (const row of rows) {
      if (row._id==null || seen.has(String(row._id))) throw Error('Missing or duplicate ID in '+collection)
      const id=String(row._id)
      seen.add(id)
      mapping.push({collection,oldId:id,proposedId:id})
      for (const [key,value] of Object.entries(row)) {
        if (dates.has(key) && !validDate(value)) quarantine.push({collection,id,field:key,original:value})
      }
    }
  }
  const active=activeProfileId==null && profiles.length===1?profiles[0]:profiles.find(row=>String(row._id)===String(activeProfileId))
  if ((profiles.length && !active) || (activeProfileId!=null && !active)) throw Error('Supply the observed legacy activeProfileId')
  const copy=settings.find(row=>String(row._id)===settingsId)
  for (const [collection,rows,current] of [['profile',profiles,active],['settings',settings,copy]]) {
    for (const row of rows) if (row!==current) {
      const source=collection+':'+row._id
      note('_id',source,slot(row,'_id'),null,'Retain entire historical record and stable ID')
      const historical=legacyIdentity(collection,row)
      for (const key of Object.keys(historical)) {
        if (!['_id','updatedAt','createdAt','__v'].includes(key) && !equal(slot(row,key),slot(current||{},key))) {
          note(key,source,slot(row,key),null,'Historical difference; archive original without merging')
        }
      }
    }
  }
  const person=legacyIdentity('profile',active)||{}
  const site=legacyIdentity('settings',copy)||{}
  const before={profile:person,settings:site}
  const identity=pickFields(person,ownership.profile.join(' '))
  const content=pickFields(site,ownership.siteContent.join(' '))
  const seo=site.seo && typeof site.seo==='object'?pickFields(site.seo,seoFields):{}
  const projected={profile:{...person},settings:{...site}}
  for (const [collection,row,schema] of [['profile',person,inputs.profile],['settings',site,settingsInput]]) {
    for (const [key,validator] of Object.entries(schema.shape)) {
      if (Object.hasOwn(row,key) && !validator.safeParse(row[key]).success) {
        note(key,collection,slot(row,key),null,'Invalid stored value; retain original')
        if (collection==='profile') delete identity[key]
        else delete content[key]
      }
    }
  }
  if (!person.name) note('name','profile',slot(person,'name'),null,'Missing identity; editorial brand is insufficient')
  for (const key of shared) {
    const p=slot(person,key),s=slot(site,key)
    const schema=inputs.profile.shape[key]
    const candidate=p.present?p:s
    if (p.present && s.present && !equal(p,s)) {
      delete identity[key]
      note(key,'profile + settings',{profile:p,settings:s},null,'Different identities; owner decision required')
    } else if (candidate.present && candidate.value && schema.safeParse(candidate.value).success) {
      identity[key]=candidate.value
      projected.profile[key]=candidate.value
      projected.settings[key]=candidate.value
      if (p.present && s.present) note(key,'profile + settings',{profile:p,settings:s},candidate,'Identical copies',false)
    } else {
      delete identity[key]
      note(key,'profile + settings',{profile:p,settings:s},null,'Absent, blank or invalid; preserve original states')
    }
  }
  for (const [override,field] of Object.entries(presentation)) {
    if (Object.hasOwn(site,override) && Object.hasOwn(person,field) && !equal(site[override],person[field])) {
      note(override,'settings + profile',{override:site[override],identity:person[field]},slot(site,override),'Keep independently owned presentation override',false)
    }
  }
  if (person.headline && person.title && person.headline!==person.title) note('headline','profile',{headline:person.headline,title:person.title},null,'Preserve both role labels')
  if (person.about && site.heroDescription && person.about!==site.heroDescription) note('about','profile + settings',{about:person.about,heroDescription:site.heroDescription},slot(person,'about'),'Retain long biography and separate hero excerpt',false)
  if (Object.hasOwn(site,'socials')) note('socialLinks','profile + settings',{list:slot(person,'socialLinks'),named:slot(site,'socials')},null,'Preserve both shapes; provider mapping requires review')
  for (const key of ownership.seo) {
    const stored=slot(seo,key),observed=slot(renderedSeo,key)
    if (observed.present && !equal(stored,observed)) note('seo.'+key,'settings.seo + renderer',{stored,observed},stored,'Preserve stored metadata and report rendered difference')
    if (stored.present && !settingsInput.safeParse({seo:{[key]:stored.value}}).success) {
      delete seo[key]
      note('seo.'+key,'settings.seo',stored,null,'Invalid SEO candidate; preserve raw value')
    }
  }
  return {version:1,mode,mapping,before,canonical:{profile:identity,siteContent:content,seo},
    projected,changes:differences(before,projected),conflicts,quarantine}
}
