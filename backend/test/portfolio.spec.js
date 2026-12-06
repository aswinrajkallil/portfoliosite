import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import bcrypt from 'bcryptjs'
import { createApp } from '../src/app.js'
import { Admin, inputs, models } from '../src/models.js'
import { Settings, settingsId, settingsInput } from '../src/models/portfolio.js'
import { v2 as cloudinary } from 'cloudinary'
import { runMigration } from '../scripts/migrateFields.js'
import { hasPdfMagicBytes } from '../src/controllers/uploads.js'
import { invalidate } from '../src/controllers/chat.js'

function query(value) {
  const result = {
    sort: vi.fn(() => result),
    select: vi.fn(() => result),
    lean: vi.fn(async () => value),
    then: (resolve, reject) => Promise.resolve(value).then(resolve, reject),
  }
  return result
}

let app
let admin
let passwordHash

describe('phase 1 content fields', () => {
  it('accepts roadmap phase and all three UI project statuses', () => {
    for (const status of ['planned', 'in-progress', 'completed']) {
      expect(inputs.projects.safeParse({ title: 'Example', slug: 'example', phase: 'Phase 2', status }).success).toBe(true)
    }
    expect(inputs.projects.safeParse({ title: 'Example', slug: 'example', status: 'unknown' }).success).toBe(false)
  })

  it('accepts optional editable site copy fields', () => {
    const parsed = settingsInput.parse({ footerName: 'Aswin Raj', chatbotGreeting: 'Hello', contactTitle: 'Get In Touch' })
    expect(parsed).toEqual({ footerName: 'Aswin Raj', chatbotGreeting: 'Hello', contactTitle: 'Get In Touch' })
    expect(settingsInput.safeParse({ unrecognizedCopy: 'value' }).success).toBe(false)
  })

  it('recognizes PDF magic bytes without trusting the client MIME type', () => {
    expect(hasPdfMagicBytes(Buffer.from('%PDF-1.7 test'))).toBe(true)
    expect(hasPdfMagicBytes(Buffer.from('not a PDF'))).toBe(false)
  })
})

async function loggedInAgent() {
  const agent = request.agent(app)
  await agent
    .post('/api/auth/login')
    .send({ email: admin.email, password: 'test-password' })
    .expect(200)
  return agent
}

beforeEach(async () => {
  invalidate()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  process.env.JWT_SECRET = 'test-secret-that-is-long-enough-32'
  process.env.APP_URL = 'https://portfolio.example/'
  process.env.FRONTEND_ORIGINS = 'http://localhost:5173'
  passwordHash = await bcrypt.hash('test-password', 4)
  admin = {
    _id: 'admin-id',
    id: 'admin-id',
    email: 'test@example.org',
    passwordHash,
    session: undefined,
    save: vi.fn(async function save() { return this }),
  }

  vi.spyOn(Admin, 'findOne').mockImplementation(() => query(admin))
  for (const model of Object.values(models)) {
    vi.spyOn(model, 'find').mockImplementation(() => query([]))
  }
  vi.spyOn(models.profile, 'findOne').mockImplementation(() => query({}))
  vi.spyOn(models.messages, 'create').mockResolvedValue({ _id: 'message-id' })
  vi.spyOn(models.messages, 'updateOne').mockResolvedValue({ modifiedCount: 1 })
  vi.spyOn(Settings, 'findById').mockImplementation(() => query({}))
  vi.spyOn(Settings, 'findByIdAndUpdate').mockResolvedValue({ heroTitle: 'Aswin Raj K C' })
  app = createApp()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('chat', () => {
  it('sends facts to OpenRouter and returns the reply', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      choices: [{ message: { content: 'Aswin works with React.' } }],
    })))
    vi.stubGlobal('fetch', fetch)

    await request(app)
      .post('/api/chat')
      .send({ message: 'What does Aswin use?' })
      .expect(200, { reply: 'Aswin works with React.' })

    const body = JSON.parse(fetch.mock.calls[0][1].body)
    expect(body.max_tokens).toBe(350)
    expect(body.messages[0].content).toContain('Use only the portfolio facts below, never invent')
    expect(body.messages[0].content).toContain('finish complete sentences')
  })

  it('includes published certificate facts in the system prompt', async () => {
    vi.spyOn(models.certificates, 'find').mockImplementation(() =>
      query([{ title: 'Verified Certificate', issuer: 'Verified Issuer', issueDate: new Date('2024-01-02'), skills: ['React'] }]),
    )
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      choices: [{ message: { content: 'Certificate available.' } }],
    })))
    vi.stubGlobal('fetch', fetch)

    await request(app).post('/api/chat').send({ message: 'Certificates?' }).expect(200)
    const system = JSON.parse(fetch.mock.calls[0][1].body).messages[0].content
    expect(system).toContain('Verified Certificate')
    expect(system).toContain('Verified Issuer')
    expect(system).toContain('React')
  })

  it('returns a generic error for an upstream failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 503 })))
    const response = await request(app)
      .post('/api/chat')
      .send({ message: 'Hello' })
      .expect(503)
    expect(response.body.message).toBe('Jarvis is temporarily unavailable.')
  })

  it('rejects invalid and oversized message histories before calling fetch', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    await request(app).post('/api/chat').send({ message: 'x'.repeat(501) }).expect(400)
    await request(app)
      .post('/api/chat')
      .send({ messages: Array.from({ length: 11 }, () => ({ role: 'user', content: 'Hi' })) })
      .expect(400)
    expect(fetch).not.toHaveBeenCalled()
  })
})

describe('contact', () => {
  it('returns 201 and marks the saved message when email delivery fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 502 })))
    const response = await request(app)
      .post('/api/contact')
      .send({ name: 'Test Visitor', email: 'visitor@example.org', message: 'A portfolio question.' })
      .expect(201)

    expect(response.body).toEqual({ message: 'Message received' })
    expect(models.messages.updateOne).toHaveBeenCalledWith(
      { _id: 'message-id' },
      { $set: { emailFailed: true } },
    )
  })
})

describe('uploads', () => {
  async function agent() {
    return loggedInAgent()
  }

  it('uploads valid image bytes to Cloudinary', async () => {
    vi.spyOn(cloudinary.uploader, 'upload_stream').mockImplementation((options, callback) => ({
      end: () => callback(null, {
        secure_url: 'https://res.cloudinary.com/demo/image/upload/test.png',
        public_id: 'portfolio/test',
      }),
    }))
    const client = await agent()
    const response = await client
      .post('/api/admin/uploads')
      .attach('image', Buffer.from('89504e470d0a1a0a', 'hex'), { filename: 'test.png', contentType: 'image/png' })
      .expect(201)
    expect(response.body.publicId).toBe('portfolio/test')
  })

  it('rejects incorrect magic bytes and oversized files', async () => {
    const client = await agent()
    await client
      .post('/api/admin/uploads')
      .attach('image', Buffer.from('not-an-image'), { filename: 'bad.png', contentType: 'image/png' })
      .expect(415)
    await client
      .post('/api/admin/uploads')
      .attach('image', Buffer.alloc(5 * 1024 * 1024 + 1, 1), { filename: 'large.png', contentType: 'image/png' })
      .expect(413)
  })
})

describe('admin and public routes', () => {
  it('patches settings and rejects an unapproved Origin', async () => {
    const client = await loggedInAgent()
    await client
      .patch('/api/admin/settings')
      .set('Origin', 'https://portfolio.example')
      .send({ heroTitle: 'Aswin Raj K C' })
      .expect(200)
    expect(Settings.findByIdAndUpdate).toHaveBeenCalledWith(
      settingsId,
      { $set: { heroTitle: 'Aswin Raj K C' } },
      { new: true, upsert: true },
    )

    await request(app)
      .patch('/api/admin/settings')
      .set('Origin', 'https://evil.example')
      .send({ heroTitle: 'Injected' })
      .expect(403)
  })

  it('keeps public lists limited to published records and exposes no messages route', async () => {
    const published = [{ _id: 'published', title: 'Public', published: true }]
    vi.spyOn(models.projects, 'find').mockImplementation(filter => query(filter?.published ? published : []))
    const response = await request(app).get('/api/projects').expect(200)
    expect(response.body).toEqual(published)
    expect(models.projects.find).toHaveBeenCalledWith({ published: true })
    const certificates = [{ _id: 'published-certificate', title: 'Certificate', published: true }]
    vi.spyOn(models.certificates, 'find').mockImplementation(filter =>
      query(filter?.published ? certificates : []),
    )
    await request(app).get('/api/certificates').expect(200, certificates)
    await request(app).get('/api/messages').expect(404)
    expect(response.headers['cache-control']).toContain('max-age=60')
  })

  it('does not count successful logins against the five-failure limit', async () => {
    const client = request.agent(app)
    for (let attempt = 0; attempt < 4; attempt += 1) {
      await client.post('/api/auth/login').send({ email: admin.email, password: 'wrong' }).expect(401)
    }
    await client.post('/api/auth/login').send({ email: admin.email, password: 'test-password' }).expect(200)
    await client.post('/api/auth/login').send({ email: admin.email, password: 'wrong' }).expect(401)
    await client.post('/api/auth/login').send({ email: admin.email, password: 'wrong' }).expect(429)
  })
})

describe('field migration', () => {
  it('prints dry-run counts without updating any collection', async () => {
    const makeCollection = () => ({
      countDocuments: vi.fn().mockResolvedValue(2),
      updateMany: vi.fn(),
    })
    const modelMap = Object.fromEntries(
      ['projects', 'certificates', 'skills', 'experience', 'education'].map(name => [
        name,
        { collection: makeCollection() },
      ]),
    )
    const adminModel = { collection: makeCollection() }
    const output = vi.fn()

    const counts = await runMigration({
      dryRun: true,
      connectDatabase: vi.fn(),
      modelMap,
      adminModel,
      output,
    })

    expect(counts['projects.technologies -> techStack']).toBe(2)
    expect(JSON.parse(output.mock.calls[0][0]).mode).toBe('dry-run')
    for (const model of Object.values(modelMap)) {
      expect(model.collection.updateMany).not.toHaveBeenCalled()
    }
    expect(adminModel.collection.updateMany).not.toHaveBeenCalled()
  })
})
