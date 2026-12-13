import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { PassThrough } from 'node:stream'
import { createApp } from '../src/app.js'
import { Admin, models } from '../src/models.js'
import { Settings } from '../src/models/portfolio.js'
import { ChatConfig } from '../src/models/chatConfig.js'
import { v2 as cloudinary } from 'cloudinary'

vi.mock('dotenv/config', () => ({}))
vi.mock('../src/services/mediaLifecycle.js', async () => (await import('./fixtures/mediaLifecycle.js')).mockMediaLifecycle())
const id = '000000000000000000000111'
const origin = 'https://fixture.example'
const secret = 'fixture-signing-key-used-by-this-suite-only'
const image = { url: origin + '/image.png', publicId: 'fixture/shared' }
const collections = {
  projects: { title: 'Project', slug: 'project', gallery: [image.url], published: true },
  certificates: { title: 'Certificate', issuer: 'Fixture', published: true },
  profile: { name: 'Profile name' },
  education: { institution: 'Institution', course: 'Course' },
  skills: { name: 'Skill', group: 'Tools' },
  experience: { company: 'Company' },
  messages: { name: 'Sender', email: 'fixture@example.org', message: 'Synthetic fixture' },
}

let app, admin, rows, cookie
function query(value) {
  return {
    sort(order) {
      if (Array.isArray(value)) value = [...value].sort((a,b) => {
        for (const [key,direction] of Object.entries(order)) {
          if (a[key] > b[key]) return direction
          if (a[key] < b[key]) return -direction
        }
        return 0
      })
      return this
    },
    select() { return this },
    lean: async () => value,
    then(resolve, reject) { return Promise.resolve(value).then(resolve, reject) },
  }
}

beforeEach(async () => {
  vi.stubEnv('JWT_SECRET', secret)
  vi.stubEnv('NODE_ENV', 'test')
  vi.stubEnv('COOKIE_SAME_SITE', 'lax')
  vi.stubEnv('FRONTEND_ORIGINS', origin)
  vi.stubEnv('APP_URL', origin)
  vi.stubGlobal('fetch', vi.fn(() => { throw Error('Unexpected provider request') }))
  vi.spyOn(cloudinary.uploader, 'destroy').mockResolvedValue({ result: 'ok' })
  vi.spyOn(cloudinary.uploader, 'upload_stream').mockImplementation(() => { throw Error('Unexpected upload') })
  admin = { id, email: 'fixture@example.org', session: 'fixture', passwordHash: await bcrypt.hash('fixture', 4), save: vi.fn() }
  vi.spyOn(Admin, 'findOne').mockImplementation(filter =>
    query(filter.email === admin.email || (filter._id === id && filter.session === admin.session) ? admin : null))
  vi.spyOn(Admin, 'updateOne').mockImplementation(async () => { admin.session = undefined })
  cookie = 'session=' + jwt.sign({ sid: admin.session }, secret, { subject: id, expiresIn: '1h' })
  rows = {}
  for (const [key,model] of Object.entries(models)) {
    rows[key] = []
    vi.spyOn(model, 'find').mockImplementation((filter = {}) =>
      query(rows[key].filter(row => Object.entries(filter).every(([k,v]) => row[k] === v))))
    vi.spyOn(model, 'findById').mockImplementation(keyId => query(rows[key].find(r => r._id === keyId)))
    vi.spyOn(model, 'create').mockImplementation(async data => {
      const row = { ...data, _id: id }
      rows[key].push(row)
      return row
    })
    vi.spyOn(model, 'findByIdAndUpdate').mockImplementation(async (keyId, change) => {
      const row = rows[key].find(r => r._id === keyId)
      Object.assign(row, change.$set || change)
      return { ...row, toObject: () => ({ ...row }) }
    })
    vi.spyOn(model, 'findByIdAndDelete').mockImplementation(async keyId =>
      rows[key].splice(rows[key].findIndex(row => row._id === keyId), 1)[0])
  }
  vi.spyOn(models.profile, 'findOne').mockImplementation(() => ({
    sort(order) { return { lean: async () => (await query(rows.profile).sort(order))[0] } },
  }))
  vi.spyOn(Settings, 'findById').mockImplementation(() => query(null))
  vi.spyOn(ChatConfig, 'findById').mockImplementation(() => query(null))
  app = createApp()
})
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.unstubAllEnvs() })

it('returns the complete empty edition and empty singleton objects', async () => {
  const {body} = await request(app).get('/api/site').expect(200)
  expect(body).toEqual({ profile: {}, settings: {}, chatConfig: expect.objectContaining({enabled:true}),
    projects: [], certificates: [], education: [], experience: [], skills: [] })
  for (const name of ['profile','settings']) await request(app).get('/api/'+name).expect(200,{})
})

it('selects latest profile and preserves independently branded settings, published rows and string galleries', async () => {
  rows.profile = [{_id:'old',updatedAt:'2020',name:'Old'}, {_id:id,updatedAt:'2021',name:'New'}]
  const settings = {heroTitle:'Brand'}
  Settings.findById.mockReturnValue(query(settings))
  for (const key of ['projects','certificates']) {
    rows[key] = [{...collections[key],_id:id}, {...collections[key],_id:'draft',published:false}]
    await request(app).get('/api/'+key).expect(200,[rows[key][0]])
  }
  const {body} = await request(app).get('/api/site').expect(200)
  expect(body).toMatchObject({profile:rows.profile[1], settings, projects:[rows.projects[0]], certificates:[rows.certificates[0]]})
  await request(app).get('/api/profile').expect(200,rows.profile[1])
  await request(app).get('/api/settings').expect(200,{...settings,profileDisplayMode:'avatar'})
})

it.each(Object.keys(collections))('keeps all six admin CRUD wire contracts for %s', async key => {
  const path = '/api/admin/'+key
  const api = request(app)
  await api.get(path).expect(401)
  const {body:created} = await api.post(path).set('Cookie',cookie).send(collections[key]).expect(201)
  expect(created).toMatchObject({...collections[key],_id:id})
  await api.get(path).set('Cookie',cookie).expect(200,[created])
  await api.get(path+'/'+id).set('Cookie',cookie).expect(200,created)
  await api.patch(path+'/'+id).set('Cookie',cookie).send({}).expect(200,created)
  await api.put(path+'/'+id).set('Cookie',cookie).send(collections[key]).expect(200,created)
  await api.delete(path+'/'+id).set('Cookie',cookie).expect(200,created)
  await api.get(path+'/'+id).set('Cookie',cookie).expect(404)
})

it('keeps field errors and accepts an empty calendar date', async () => {
  const post = date => request(app).post('/api/admin/projects').set('Cookie',cookie)
    .send({...collections.projects,startDate:date})
  const {body} = await post('2025-02-30').expect(400)
  expect(body.errors).toContainEqual({field:'startDate',message:expect.any(String)})
  await post('').expect(201)
  expect(models.projects.create).toHaveBeenCalledWith(expect.objectContaining({startDate:''}))
})

it.each(['/api/auth','/api/admin/auth'])('rotates, expires and revokes the session under %s', async prefix => {
  const api = request(app)
  const login = await api.post(prefix+'/login').send({email:admin.email,password:'fixture'}).expect(200,{email:admin.email})
  const header = login.headers['set-cookie'][0]
  expect(header).toMatch(/HttpOnly/i)
  expect(header).toContain('Path=/api')
  const session = header.split(';')[0]
  await api.get(prefix+'/me').set('Cookie',session).expect(200,{email:admin.email})
  const expired = jwt.sign({sid:admin.session},secret,{subject:id,expiresIn:-1})
  await api.get(prefix+'/me').set('Cookie','session='+expired).expect(401)
  const logout = await api.post(prefix+'/logout').set('Cookie',session).expect(204)
  expect(logout.headers['set-cookie'][0]).toMatch(/^session=;/)
  await api.get(prefix+'/me').set('Cookie',session).expect(401)
})

it('preserves settings siblings and existing Origin exceptions', async () => {
  const settings = {socials:{github:'https://github.com/fixture',linkedin:'https://linkedin.com/in/fixture'}}
  const write = vi.spyOn(Settings,'findByIdAndUpdate').mockResolvedValue(settings)
  const patch = () => request(app).patch('/api/admin/settings').set('Cookie',cookie)
  for (const header of [null,origin]) {
    const req = patch()
    if (header) req.set('Origin',header)
    await req.send({socials:{github:settings.socials.github}}).expect(200,{...settings,profileDisplayMode:'avatar'})
  }
  expect(write.mock.calls[0][1]).toEqual({$set:{'socials.github':settings.socials.github}})
  await patch().set('Origin','https://foreign.invalid').send({}).expect(403)
})

it('uploads raw PDFs through a fake stream and rejects mismatched bytes', async () => {
  const upload = () => request(app).post('/api/admin/uploads/resume').set('Cookie',cookie)
  const options = {filename:'fixture.pdf',contentType:'application/pdf'}
  await upload().attach('file',Buffer.from('invalid'),options).expect(415)
  expect(cloudinary.uploader.upload_stream).not.toHaveBeenCalled()
  cloudinary.uploader.upload_stream.mockImplementation((params,callback) => {
    expect(params.resource_type).toBe('raw')
    const stream = new PassThrough()
    stream.on('finish',() => callback(null,{secure_url:origin+'/fixture.pdf',public_id:'fixture.pdf'}))
    return stream
  })
  await upload().attach('file',Buffer.from('%PDF-1.7'),options)
    .expect(201,{url:origin+'/fixture.pdf',publicId:'fixture.pdf'})
})

it('keeps shared media after deleting a referencing record', async () => {
  rows.projects = [{_id:id,coverImage:image}]
  rows.certificates = [{_id:'other',coverImage:image}]
  await request(app).delete('/api/admin/projects/'+id).set('Cookie',cookie).expect(200)
  expect(rows.certificates[0].coverImage.publicId).toBe(image.publicId)
  expect(cloudinary.uploader.destroy).not.toHaveBeenCalled()
})

it('accepts concurrent independent order writes assigning the same rank', async () => {
  rows.skills = [{_id:id,order:1},{_id:'other',order:2}]
  await Promise.all(rows.skills.map(row => request(app).patch('/api/admin/skills/'+row._id)
    .set('Cookie',cookie).send({order:0}).expect(200)))
  expect(rows.skills.map(row => row.order)).toEqual([0,0])
})

it('distinguishes process liveness from disconnected database readiness', async () => {
  await request(app).get('/api/health').expect(200,{status:'ok',service:'portfolio-backend'})
  const {body} = await request(app).get('/health').expect(503)
  expect(body).toMatchObject({status:'unavailable',timestamp:expect.any(String),uptime:expect.any(Number)})
})

it('returns a full message after marking it read', async () => {
  rows.messages = [{...collections.messages,_id:id,read:false}]
  await request(app).patch('/api/admin/messages/'+id+'/read').set('Cookie',cookie)
    .expect(200,{...collections.messages,_id:id,read:true})
})

it('returns full resolved config for read and reset', async () => {
  const path = '/api/admin/chat-config'
  const {body:initial} = await request(app).get(path).set('Cookie',cookie).expect(200)
  expect(initial).toMatchObject({enabled:true,behaviour:expect.any(Object),knowledge:expect.any(Object)})
  const write = vi.spyOn(ChatConfig,'findByIdAndUpdate').mockReturnValue(query(initial))
  await request(app).post(path+'/reset').set('Cookie',cookie).set('Origin',origin).expect(200,initial)
  expect(write).toHaveBeenCalledWith(expect.any(String),{$set:initial},{new:true,upsert:true})
})
