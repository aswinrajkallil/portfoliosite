import {models} from '../models.js'
import {fail} from '../middleware/http.js'
import {invalidate} from './promptCache.js'
import {createHash} from 'node:crypto'

export const orderSort={order:1,_id:1}
export const orderedCollections=['projects','skills','experience','education','certificates']

// For coordinated writers on a stable collection membership. Expected order is the
// reader's snapshot; every transaction writes every member, including unchanged ranks.
function revision(rows) {
  return createHash('sha256').update(JSON.stringify(rows.map(row=>[String(row._id),row.order,row.__v]))).digest('hex')
}
export async function orderSnapshot(name) {
  const rows=await models[name].find({},'_id order __v').sort(orderSort).lean()
  return {ids:rows.map(row=>String(row._id)),revision:revision(rows)}
}
export async function replaceOrder(name,expected,ids) {
  if (!orderedCollections.includes(name) || !(Array.isArray(expected)||typeof expected==='string') || !Array.isArray(ids) ||
      !ids.every(id=>typeof id==='string') || new Set(ids).size!==ids.length) throw fail(400,'Invalid order')
  const model=models[name]
  await model.db.transaction(async session=>{
    const rows=await model.find({},'_id order __v').sort(orderSort).session(session).lean()
    const current=rows.map(row=>String(row._id))
    const stale=Array.isArray(expected)
      ? expected.length!==current.length || expected.some((id,i)=>id!==current[i])
      : expected!==revision(rows)
    if (stale) throw fail(409,'Order changed')
    const members=new Set(current)
    if (ids.length!==current.length || ids.some(id=>!members.has(id))) throw fail(400,'Invalid order')
    if (ids.length) await model.bulkWrite(ids.map((_id,order)=>({updateOne:{
      filter:{_id},update:{$set:{order},$inc:{__v:1}},
    }})),{session})
  })
  invalidate()
}
