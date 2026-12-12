import {describe,expect,it} from 'vitest'
import {planIdentity} from '../src/services/identityShadow.js'
import {legacyIdentity,ownership,profileFields,settingsFields} from '../src/services/identity.js'
import {settingsId} from '../src/models/portfolio.js'
import {runMigration} from '../scripts/migrateFields.js'

function fixture() {
  return {activeProfileId:'p2',profiles:[
    {_id:'p1',name:'Historical',createdAt:'31/02/2021'},
    {_id:'p2',name:'Person',email:'a@example.org',updatedAt:'2025-01-01',imageUrl:'not-a-url'},
  ],settings:[{_id:settingsId,heroTitle:'Brand',email:'b@example.org',location:'Kerala',seo:{title:'Stored',secret:'hidden'}}],
  renderedSeo:{title:'Built'}}
}
describe('canonical identity shadow',()=>{
  it('assigns every supported field to a domain or a documented legacy alias',()=>{
    expect(ownership.profile).toEqual(profileFields.split(' '))
    const aliases=['email','location','socials','resumeUrl','seo','chatbotGreeting']
    expect([...ownership.siteContent,...aliases].sort()).toEqual(settingsFields.split(' ').sort())
    expect(ownership.seo).toEqual(['title','description','ogImage'])
  })
  it('retains deliberate overrides, approves no conflicting email and only fills missing compatible values in shadow',()=>{
    const plan=planIdentity(fixture())
    expect(plan.canonical.siteContent.heroTitle).toBe('Brand')
    expect(plan.canonical.profile).not.toHaveProperty('email')
    expect(plan.conflicts).toContainEqual(expect.objectContaining({field:'email',manual:true,proposed:null}))
    expect(plan.before.profile).not.toHaveProperty('location')
    expect(plan.changes).toEqual([{field:'profile.location',before:{present:false},after:{present:true,value:'Kerala'}}])
    expect(plan.before.settings.email).toBe('b@example.org')
  })
  it('reports observed SEO disagreement, invalid URLs and historical originals',()=>{
    const plan=planIdentity(fixture())
    for (const field of ['seo.title','imageUrl','name']) expect(plan.conflicts.some(x=>x.field===field && x.manual)).toBe(true)
    expect(plan.quarantine).toEqual([{collection:'profile',id:'p1',field:'createdAt',original:'31/02/2021'}])
    expect(plan.canonical.seo).toEqual({title:'Stored'})
  })
  it('requires an explicit observed profile among multiple records, and rejects ambiguous IDs',()=>{
    const input=fixture()
    delete input.activeProfileId
    expect(()=>planIdentity(input)).toThrow('activeProfileId')
    input.profiles[1]._id='p1'
    expect(()=>planIdentity(input)).toThrow('duplicate ID')
  })
  it('retains invalid SEO input for review and excludes invalid canonical candidates',()=>{
    const input=fixture()
    input.settings[0].seo.ogImage='file:///invalid'
    const plan=planIdentity(input)
    expect(plan.before.settings.seo.ogImage).toBe('file:///invalid')
    expect(plan.canonical.seo).not.toHaveProperty('ogImage')
    expect(plan.canonical.profile).not.toHaveProperty('imageUrl')
    expect(plan.conflicts.some(issue=>issue.field==='seo.ogImage' && issue.manual)).toBe(true)
  })
  it('is repeatable and read-only, retains all IDs and rejects apply mode',()=>{
    const input=fixture(),original=structuredClone(input)
    const first=planIdentity(input)
    expect(planIdentity(input)).toEqual(first)
    expect(input).toEqual(original)
    expect(first.mapping.map(x=>x.oldId)).toEqual(['p1','p2',settingsId])
    expect(first.mapping.every(x=>x.oldId===x.proposedId)).toBe(true)
    expect(()=>planIdentity(input,{mode:'apply'})).toThrow('Only dry-run')
  })
  it('distinguishes absent, explicitly cleared and null values in the active legacy view',()=>{
    for (const email of [null,'']) {
      const input=fixture()
      input.profiles[1].email=email
      const plan=planIdentity(input)
      expect(plan.before.profile.email).toBe(email)
      expect(plan.projected.profile.email).toBe(email)
    }
    expect(planIdentity({}).conflicts.some(x=>x.field==='name')).toBe(true)
    expect(legacyIdentity('settings',{seo:null,private:'hidden'})).toEqual({seo:null})
  })
  it('keeps an unconvertible string in the existing migration pipeline',async()=>{
    const conversions=[]
    const collection={countDocuments:async()=>1,updateMany:async(filter,update)=>{
      if (filter.$expr) conversions.push(Object.entries(update[0].$set)[0])
    }}
    const modelMap=Object.fromEntries(['projects','certificates','skills','experience','education'].map(k=>[k,{collection}]))
    await runMigration({connectDatabase:async()=>{},dryRun:false,modelMap,adminModel:{collection},output:()=>{}})
    expect(conversions).toHaveLength(8)
    for (const [key,value] of conversions) expect(value.$convert.onError).toBe('$'+key)
  })
})
