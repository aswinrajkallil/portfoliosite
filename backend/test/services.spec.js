import {afterEach,expect,it,vi} from 'vitest'
import {models} from '../src/models.js'
import {Settings,settingsInput} from '../src/models/portfolio.js'
import {publicList,publicDetail,settings,knowledgeSource} from '../src/services/publicContent.js'
import {inspectMediaReferences} from '../src/services/mediaReferences.js'
import {replaceOrder} from '../src/services/ordering.js'
import {cachedPrompt,invalidate} from '../src/services/promptCache.js'
import {saveSettings} from '../src/services/content.js'

vi.mock('dotenv/config',()=>({}))
afterEach(()=>{vi.restoreAllMocks();invalidate()})

function documents(value) {
  return {sort(){return this},lean:async()=>value}
}
it('allows public media and metadata but excludes private top-level and nested fields on list and detail',async()=>{
  const row={_id:'p',updatedAt:'date',published:true,title:'Title',session:'hidden',
    gallery:['legacy',{url:'image',publicId:'id',token:'private'}]}
  vi.spyOn(models.projects,'find').mockReturnValue(documents([row]))
  vi.spyOn(models.projects,'findOne').mockReturnValue(documents(row))
  const expected={_id:'p',updatedAt:'date',published:true,title:'Title',gallery:['legacy',{url:'image',publicId:'id'}]}
  expect(await publicList('projects')).toEqual([expected])
  expect(await publicDetail('projects','slug')).toEqual(expected)
  expect(await knowledgeSource('projects')).toEqual([{title:'Title'}])
})
it('limits provider facts and preserves independent public settings overrides',async()=>{
  vi.spyOn(models.profile,'findOne').mockReturnValue(documents({name:'Person',email:'private@example.org',session:'private'}))
  vi.spyOn(Settings,'findById').mockReturnValue(documents({heroTitle:'Brand',socials:{github:'https://github.com/fixture',password:'private'},seo:{title:'SEO',token:'private'}}))
  expect(await knowledgeSource('profile')).toEqual({name:'Person'})
  expect(await settings()).toEqual({profileDisplayMode:'avatar',heroTitle:'Brand',socials:{github:'https://github.com/fixture'},seo:{title:'SEO'}})
})
it('allows an HTTP(S) résumé or an explicit clear and identifies the invalid field',()=>{
  for(const resumeUrl of ['https://example.org/resume.pdf','http://example.org/file','']) {
    expect(settingsInput.parse({resumeUrl})).toEqual({resumeUrl})
  }
  for(const resumeUrl of ['file:///tmp/file','javascript:void(0)','relative.pdf']) {
    expect(settingsInput.safeParse({resumeUrl}).error.issues[0].path).toEqual(['resumeUrl'])
  }
})
it('retains each reference including shared and URL-only occurrences',async()=>{
  const image={url:'https://fixture.example/one',publicId:'same'}
  vi.spyOn(models.projects,'find').mockReturnValue(documents([{_id:'p',coverImage:image,gallery:[image.url]}]))
  vi.spyOn(models.certificates,'find').mockReturnValue(documents([{_id:'c',coverImage:image}]))
  vi.spyOn(models.profile,'find').mockReturnValue(documents([{_id:'a',imageUrl:image.url,imagePublicId:image.publicId,resumeUrl:'external'}]))
  vi.spyOn(Settings,'find').mockReturnValue(documents([{_id:'s',resumeUrl:'external',seo:{ogImage:image.url}}]))
  const refs=await inspectMediaReferences()
  expect(refs.filter(ref=>ref.publicId==='same').map(ref=>ref.collection)).toEqual(['projects','certificates','profile'])
  expect(refs.map(ref=>ref.path)).toEqual(['coverImage','gallery.0','coverImage','imageUrl','resumeUrl','seo.ogImage','resumeUrl'])
})
it('rejects stale coordinated reorders and leaves unique consecutive ranks',async()=>{
  const model=models.skills
  const rows=['a','b','c'].map((_id,order)=>({_id,order}))
  const session={}
  // Model committed transaction order; MongoDB driver retries write conflicts on a replica set.
  let pending=Promise.resolve()
  vi.spyOn(model.db,'transaction').mockImplementation(fn=>{
    const result=pending.then(()=>fn(session))
    pending=result.catch(()=>{})
    return result
  })
  vi.spyOn(model,'find').mockImplementation(()=>({
    sort(){return this},session(value){expect(value).toBe(session);return this},
    lean:async()=>[...rows].sort((a,b)=>a.order-b.order),
  }))
  vi.spyOn(model,'bulkWrite').mockImplementation(async(ops,options)=>{
    expect(options.session).toBe(session)
    for(const {updateOne} of ops) rows.find(row=>row._id===updateOne.filter._id).order=updateOne.update.$set.order
  })
  const results=await Promise.allSettled([
    replaceOrder('skills',['a','b','c'],['c','b','a']),
    replaceOrder('skills',['a','b','c'],['b','a','c']),
  ])
  expect(results[0].status).toBe('fulfilled')
  expect(results[1].reason.status).toBe(409)
  expect(rows.map(row=>row.order)).toEqual([2,1,0])
  await expect(replaceOrder('skills',[],['a','a'])).rejects.toMatchObject({status:400})
})
it('invalidates after settings writes and prevents stale in-flight fills from being cached',async()=>{
  let finish
  const pending=cachedPrompt(()=>new Promise(resolve=>{finish=resolve}))
  vi.spyOn(Settings,'findByIdAndUpdate').mockResolvedValue({})
  await saveSettings({heroTitle:'New'})
  finish({system:'old'})
  await pending
  const loader=vi.fn(async()=>({system:'new'}))
  expect((await cachedPrompt(loader)).system).toBe('new')
  expect((await cachedPrompt(loader)).system).toBe('new')
  expect(loader).toHaveBeenCalledTimes(1)
})

it('accepts both player images and rejects unknown display modes',()=>{
  for (const profileDisplayMode of ['avatar','photo']) {
    expect(settingsInput.parse({profileDisplayMode})).toEqual({profileDisplayMode})
  }
  expect(settingsInput.safeParse({profileDisplayMode:'video'}).success).toBe(false)
})
