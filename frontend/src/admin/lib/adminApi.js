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

export const getSession = () => client.get('/api/auth/me')
export const loginSession = (email, password) => client.post('/api/auth/login', { email, password })
export const logoutSession = () => client.post('/api/auth/logout')
export const markMessageRead = id => client.patch('/api/admin/messages/' + id + '/read')

const chatConfig = '/api/admin/chat-config'
export const getChatConfig = () => client.get(chatConfig, { cache: 'no-store' })
export const resetChatConfig = () => client.post(chatConfig + '/reset')
export const saveChatConfig = changes => client.patch(chatConfig, changes)
export const testChatConfig = (config, message) => client.post(chatConfig + '/test', { config, message }, { timeout: 35000 })

export const getSettings = () => client.get('/api/settings', { cache: 'no-store' })
export const saveSettings = changes => client.patch('/api/admin/settings', changes)
export function uploadSettingsAsset(file, pdf) {
  const data = new FormData()
  data.append(pdf ? 'file' : 'image', file)
  return client.upload('/api/admin/uploads' + (pdf ? '/resume' : ''), data, { timeout: 60000 })
}

export const getDashboardHealth = () => client.get('/health')
