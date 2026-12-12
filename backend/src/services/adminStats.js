import {models} from '../models.js'
import {MediaAsset} from '../models/media.js'
import {z} from 'zod'

const integer=(maximum,fallback)=>z.string().regex(/^[1-9]\d*$/).transform(Number)
  .pipe(z.number().int().max(maximum)).optional().default(String(fallback))
export const pageInput=z.object({page:integer(10000,1),limit:integer(100,20)}).strict()
export const inboxInput=pageInput.extend({
  read:z.enum(['true','false']).optional(),sort:z.enum(['newest','oldest']).default('newest'),
  search:z.string().trim().min(1).max(80).optional(),
})

export async function readPage(model,filter,sort,{page,limit},fields) {
  const [data,total]=await Promise.all([
    model.find(filter,fields).sort(sort).skip((page-1)*limit).limit(limit).lean(),
    model.countDocuments(filter),
  ])
  return {data,pagination:{page,limit,total,totalPages:Math.ceil(total/limit)}}
}
export function inbox(params) {
  const filter={}
  if (params.read==='true') filter.read=true
  if (params.read==='false') filter.read={$ne:true}
  if (params.search) {
    const literal=Array.from(params.search,c=>'\\^$.*+?()[]{}|'.includes(c)?'\\'+c:c).join('')
    filter.name={$regex:'^'+literal,$options:'i'}
  }
  const direction=params.sort==='oldest'?1:-1
  return readPage(models.messages,filter,{createdAt:direction,_id:direction},params,'_id name createdAt read emailFailed')
}
export async function dashboard() {
  const group={_id:null,total:{$sum:1},published:{$sum:{$cond:[{$eq:['$published',true]},1,0]}}}
  const [projects,skills,experience,education,certificates,unreadMessages,pendingMedia,reviewMedia]=await Promise.all([
    models.projects.aggregate([{$group:group}]),
    models.skills.countDocuments({}),models.experience.countDocuments({}),models.education.countDocuments({}),
    models.certificates.countDocuments({}),models.messages.countDocuments({read:{$ne:true}}),
    MediaAsset.countDocuments({state:'pending'}),
    MediaAsset.countDocuments({$or:[{hold:true},{state:'unknown'},{uploadStatus:'uncertain'}]}),
  ])
  const {total=0,published=0}=projects[0]||{}
  return {projects:{total,published,draft:total-published},skills,experience,education,certificates,
    unreadMessages,pendingMedia,reviewMedia}
}
