import {models} from '../models.js'
import {Settings} from '../models/portfolio.js'

// Read-only occurrences. Matching URLs are evidence; public IDs alone do not identify an account.
export async function inspectMediaReferences() {
  const [projects,certificates,profiles,settings]=await Promise.all([
    models.projects.find({},'coverImage gallery imageUrl').lean(),
    models.certificates.find({},'coverImage imageUrl').lean(),
    models.profile.find({},'imageUrl imagePublicId resumeUrl').lean(),
    Settings.find({},'resumeUrl seo.ogImage').lean(),
  ])
  return [['projects',projects],['certificates',certificates],['profile',profiles],['settings',settings]]
    .flatMap(([collection,rows])=>rows.flatMap(row=>recordReferences(collection,row)))
}

export function recordReferences(collection,row) {
  const refs=[]
  function add(path,value,publicId) {
    if ((value==null || value==='') && !publicId) return
    const url=typeof value==='string'?value:value?.url
    refs.push({collection,recordId:String(row._id),path,url,publicId:publicId||value?.publicId})
  }
  if (collection==='projects'||collection==='certificates') {
    add('coverImage',row.coverImage)
    add('imageUrl',row.imageUrl)
    if (Array.isArray(row.gallery)) row.gallery.forEach((item,i)=>add('gallery.'+i,item))
    else if (row.gallery!=null) add('gallery',{})
  } else if (collection==='profile') {
    add('imageUrl',row.imageUrl,row.imagePublicId)
    add('resumeUrl',row.resumeUrl)
  } else if (collection==='settings') {
    add('seo.ogImage',row.seo?.ogImage)
    add('resumeUrl',row.resumeUrl)
  }
  return refs
}
