import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import {createApp} from '../src/app.js'
import {Admin,models} from '../src/models.js'
let server,base,cookie
const headers={'Content-Type':'application/json','X-Admin-Request':'1'}
async function api(path,method='GET',body){
 return fetch(base+path,{method,headers:{...headers,...(cookie?{Cookie:cookie}:{})},body:body===undefined?undefined:JSON.stringify(body)})
}
before(async()=>{
 await mongoose.connect(process.env.TEST_MONGODB_URI||'mongodb://127.0.0.1:27017',{dbName:'portfolio_test_'+randomUUID().replaceAll('-',''),serverSelectionTimeoutMS:5000})
 await Promise.all(Object.values(mongoose.models).map(m=>m.init()))
 process.env.JWT_SECRET=randomUUID()
 await Admin.create({email:'admin@example.test',hash:await bcrypt.hash('test-password',4)})
 server=createApp().listen(0,'127.0.0.1')
 await new Promise(resolve=>server.once('listening',resolve))
 base='http://127.0.0.1:'+server.address().port
})
after(async()=>{if(server) await new Promise(resolve=>server.close(resolve));if(mongoose.connection.name?.startsWith('portfolio_test_'))await mongoose.connection.dropDatabase();await mongoose.disconnect()})
test('health, cookie session, protected CRUD and publication',async()=>{
 assert.equal((await api('/health')).status,200)
 assert.equal((await api('/api/admin/projects')).status,401)
 const login=await api('/api/admin/auth/login','POST',{email:'admin@example.test',password:'test-password'})
 assert.equal(login.status,200)
 assert.match(login.headers.get('set-cookie'),/HttpOnly/)
 cookie=login.headers.get('set-cookie').split(';')[0]
 assert.equal((await api('/api/admin/auth/me')).status,200)
 for(const [name,fields] of [['projects',{slug:'test'}],['certificates',{issuer:'Test'}]]){
  const path='/api/admin/'+name
  assert.equal((await api(path,'POST',{})).status,400)
  const created=await api(path,'POST',{title:'Test',...fields})
  assert.equal(created.status,201)
  const {_id}=await created.json()
  const publicItem='/api/'+name+'/'+(fields.slug||_id)
  assert.equal((await api(publicItem)).status,404)
  assert.deepEqual(await (await api('/api/'+name)).json(),[])
  assert.equal((await api(path+'/'+_id,'PUT',{published:true})).status,200)
  assert.equal((await api(publicItem)).status,200)
  assert.equal((await api(path+'/invalid')).status,400)
  assert.equal((await api(path+'/'+_id,'DELETE')).status,200)
  assert.equal((await api(publicItem)).status,404)
 }
 assert.equal((await api('/api/admin/chat-config','PUT',{instructions:'Integration test'})).status,200)
 assert.equal((await (await api('/api/admin/chat-config')).json()).instructions,'Integration test')
 assert.equal((await api('/api/admin/auth/logout','POST')).status,204)
 assert.equal((await api('/api/admin/auth/me')).status,401)
})
