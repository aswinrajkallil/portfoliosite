import {beforeAll,afterAll,expect,it,vi} from 'vitest'
import request from 'supertest'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import {randomUUID} from 'node:crypto'
import {createApp} from '../src/app.js'
import {Admin,models} from '../src/models.js'
let app,agent
const database='portfolio_test_'+randomUUID().replaceAll('-','')
beforeAll(async()=>{
 process.env.JWT_SECRET=randomUUID()
 await mongoose.connect(process.env.TEST_MONGODB_URI||'mongodb://127.0.0.1:27017',{dbName:database,serverSelectionTimeoutMS:5000})
 await Promise.all(Object.values(mongoose.models).map(m=>m.init()))
 await Admin.create({email:'test@example.org',passwordHash:await bcrypt.hash('test-password',4)})
 app=createApp();agent=request.agent(app)
})
afterAll(async()=>{vi.unstubAllGlobals();if(mongoose.connection.readyState===1&&mongoose.connection.name===database)await mongoose.connection.dropDatabase();await mongoose.disconnect()})
it('requires authentication and revokes a logged-out cookie',async()=>{
 await request(app).get('/api/auth/me').expect(401)
 await agent.post('/api/auth/login').send({email:'test@example.org',password:'wrong'}).expect(401)
 const login=await agent.post('/api/auth/login').send({email:'test@example.org',password:'test-password'}).expect(200)
 expect(login.headers['set-cookie'][0]).toMatch(/HttpOnly/)
 await agent.get('/api/auth/me').expect(200)
 await agent.post('/api/auth/logout').expect(204)
 await request(app).get('/api/auth/me').set('Cookie',login.headers['set-cookie'][0].split(';')[0]).expect(401)
})
it('validates contact submissions, ignores honeypots and stores accepted messages',async()=>{
 const mail=vi.fn().mockResolvedValue({ok:true});vi.stubGlobal('fetch',mail)
 await request(app).post('/api/contact').send({email:'invalid'}).expect(400)
 const body={name:'Test',email:'test@example.org',message:'Hello'}
 await request(app).post('/api/contact').send({...body,website:'spam'}).expect(201)
 expect(await models.messages.countDocuments()).toBe(0)
 await request(app).post('/api/contact').send(body).expect(201)
 expect(await models.messages.countDocuments()).toBe(1)
 expect(mail).toHaveBeenCalledTimes(1)
})
it('creates, publishes, looks up and deletes a project',async()=>{
 await request(app).post('/api/admin/projects').send({}).expect(401)
 await agent.post('/api/auth/login').send({email:'test@example.org',password:'test-password'}).expect(200)
 const body={title:'Fixture',slug:'fixture',published:false}
 const {body:row}=await agent.post('/api/admin/projects').send(body).expect(201)
 await agent.post('/api/admin/projects').send(body).expect(409)
 await request(app).get('/api/projects/fixture').expect(404)
 await agent.patch('/api/admin/projects/'+row._id).send({published:true}).expect(200)
 expect((await request(app).get('/api/projects').expect(200)).body).toHaveLength(1)
 await request(app).get('/api/projects/fixture').expect(200)
 await agent.delete('/api/admin/projects/'+row._id).expect(200)
 await request(app).get('/api/projects/fixture').expect(404)
})
