import * as client from '../../lib/api.js'

export function handleError(error, notify) {
  if (client.isUnauthorizedError(error)) window.dispatchEvent(new Event('admin:expired'))
  else notify?.(error.message, 'error')
  return Object.fromEntries((error.errors || []).map(({field,message}) => [field,message]))
}

async function request(method,section,id,body) {
  const path = '/api/admin/' + encodeURIComponent(section) + (id ? '/' + encodeURIComponent(id) : '')
  try { return await client[method](path, ...(body === undefined ? [] : [body])) }
  catch (error) { handleError(error); throw error }
}
export const list = section => request('get',section)
export const get = (section,id) => request('get',section,id)
export const create = (section,data) => request('post',section,null,data)
export const update = (section,id,data) => request('patch',section,id,data)
export const remove = (section,id) => request('del',section,id)
