// Standalone synthetic rehearsal. Never accepts a connection URI, port or source database.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createHash,randomUUID} from 'node:crypto'
import {mkdtemp,mkdir,readFile,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createServer} from 'node:net'
import {performance} from 'node:perf_hooks'
import {setTimeout as delay} from 'node:timers/promises'
import mongoose from 'mongoose'
import request from 'supertest'

const {MongoClient,ObjectId}=mongoose.mongo
const {serialize,deserialize}=mongoose.mongo.BSON
const root=await mkdtemp(join(tmpdir(),'portfolio-fixture-'))
const dbpath=join(root,'data')
await mkdir(dbpath)
const repl='fixture'+randomUUID().replaceAll('-','')
const probe=createServer()
await new Promise((ok,fail)=>probe.once('error',fail).listen(0,'127.0.0.1',ok))
const port=probe.address().port
await new Promise(ok=>probe.close(ok))
const host='127.0.0.1:'+port
const uri='mongodb://'+host
const server=spawn('mongod',['--dbpath',dbpath,'--bind_ip','127.0.0.1','--port',String(port),'--replSet',repl,
  '--logpath',join(root,'mongod.log'),'--oplogSize','64','--wiredTigerCacheSizeGB','0.25'],{windowsHide:true,stdio:'ignore'})
let startupError
server.once('error',error=>{startupError=error})
let client
const result={checks:[],ms:{},plans:{}}
function check(name,ok){assert.ok(ok,name);result.checks.push(name)}
function digest(buffer){return createHash('sha256').update(buffer).digest('hex')}
const fixtureDate=new Date('2025-01-01T00:00:00Z')
const id=i=>new ObjectId(i.toString(16).padStart(24,'0'))
try {
  client=new MongoClient(uri,{directConnection:true,serverSelectionTimeoutMS:20000})
  await client.connect()
  if(startupError||server.exitCode!==null) throw Error('Fixture process did not start')
  const control=client.db('admin')
  const opts=await control.command({getCmdLineOpts:1})
  assert.equal(resolve(opts.parsed.storage.dbPath),resolve(dbpath))
  assert.equal(opts.parsed.replication.replSet,repl)
  assert.equal((await control.command({serverStatus:1})).pid,server.pid)
  await control.command({replSetInitiate:{_id:repl,members:[{_id:0,host}]}})
  for(let i=0;i<100 && !(await control.command({hello:1})).isWritablePrimary;i++) await delay(100)
  assert.equal((await control.command({hello:1})).isWritablePrimary,true)
  result.version=(await control.command({buildInfo:1})).version
  process.env.DOTENV_CONFIG_PATH=join(root,'absent.env')
  process.env.MONGODB_URI=uri+'/fixture_source?replicaSet='+repl
  process.env.JWT_SECRET=randomUUID()
  process.env.APP_URL='https://fixture.invalid'
  process.env.FRONTEND_ORIGINS='https://fixture.invalid'
  process.env.NODE_ENV='test'
  process.env.COOKIE_SAME_SITE='lax'
  globalThis.fetch=async()=>{throw Error('External fetch disabled')}
  const {createApp}=await import('../src/app.js')
  const {models,Admin}=await import('../src/models.js')
  const {Settings,settingsId}=await import('../src/models/portfolio.js')
  const {MediaAsset,MediaEvent}=await import('../src/models/media.js')
  const {planIdentity}=await import('../src/services/identityShadow.js')
  const {runMigration}=await import('./migrateFields.js')
  const {site,publicList}=await import('../src/services/publicContent.js')
  const {dashboard,inbox}=await import('../src/services/adminStats.js')
  const {orderSnapshot,replaceOrder}=await import('../src/services/ordering.js')
  const {reconcileMedia}=await import('../src/services/mediaLifecycle.js')
  const {default:jwt}=await import('jsonwebtoken')
  await mongoose.connect(process.env.MONGODB_URI)
  await Promise.all(Object.values(mongoose.models).map(m=>m.init()))
  const db=mongoose.connection.db
  const many=(n,fn)=>Array.from({length:n},(_,i)=>({...fn(i),_id:id(i+100),createdAt:fixtureDate,updatedAt:fixtureDate,__v:0}))
  const image=i=>({url:'https://fixture.invalid/'+i,publicId:'portfolio/'+i})
  await models.projects.collection.insertMany(many(600,i=>({title:'Project '+i,slug:'p-'+i,published:i%4!==0,order:i,
    coverImage:image(i%40),gallery:[image(i%40).url],...(i===0?{startDate:'31/02/2023',technologies:['JS']}:{})})))
  await models.certificates.collection.insertMany(many(120,i=>({title:'Cert '+i,issuer:'Fixture',published:i%2===0,order:i,coverImage:image(i%40)})))
  for(const name of ['skills','experience','education']) await models[name].collection.insertMany(many(50,i=>({name:'Skill',group:'Tools',company:'Fixture',institution:'Fixture',course:'Course',order:i})))
  await models.messages.collection.insertMany(many(2400,i=>({name:'Fixture '+i,email:'fixture@example.invalid',message:'Synthetic',read:i%3!==0})))
  await MediaAsset.collection.insertMany(many(40,i=>({...image(i),account:'fixture',resourceType:'image',deliveryType:'upload',state:'pending',uploadStatus:'confirmed'})))
  await models.profile.collection.insertMany([{_id:id(30),name:'History',createdAt:'ambiguous',updatedAt:fixtureDate},
    {_id:id(31),name:'Person',email:'one@example.invalid',location:'A',imageUrl:'invalid',updatedAt:new Date('2026-01-01')}])
  await Settings.collection.insertOne({_id:new ObjectId(settingsId),heroTitle:'Studio',email:'two@example.invalid',location:'B',seo:{title:'Stored'}})
  await Admin.collection.insertOne({_id:id(10),email:'admin@example.invalid',session:'fixture'})
  result.collections=Object.fromEntries(Object.entries(mongoose.models).map(([k,m])=>[k,m.collection.name]))
  const profiles=await models.profile.find().lean(),settings=await Settings.find().lean()
  const source={profiles,settings,activeProfileId:String(id(31)),renderedSeo:{title:'Rendered'},records:{projects:await models.projects.find().lean()}}
  const plan=planIdentity(source)
  check('same versioned dry-run twice',JSON.stringify(plan)===JSON.stringify(planIdentity(source))&&plan.version===1)
  check('stable mappings',plan.mapping.every(r=>r.oldId===r.proposedId))
  check('original invalid dates',plan.quarantine.some(q=>q.original==='31/02/2023')&&plan.quarantine.some(q=>q.original==='ambiguous'))
  check('manual conflicts retained',['email','location','imageUrl','seo.title'].every(k=>plan.conflicts.some(c=>c.field===k&&c.manual)))
  const baseline=await site()
  check('bad proposed brand rejected against legacy',baseline.settings.heroTitle==='Studio'&&baseline.profile.name==='Person'&&baseline.settings.heroTitle!==plan.canonical.profile.name)
  result.shadow={mappings:plan.mapping.length,changes:plan.changes.length,quarantined:plan.quarantine.length,manual:plan.conflicts.filter(c=>c.manual).length}

  async function capture(database) {
    const snapshot=[]
    for(const info of (await database.listCollections().toArray()).sort((a,b)=>a.name.localeCompare(b.name))) {
      const coll=database.collection(info.name)
      const indexes=(await coll.indexes()).sort((a,b)=>a.name.localeCompare(b.name))
      snapshot.push({name:info.name,options:info.options,indexes,rows:await coll.find().sort({_id:1}).toArray()})
    }
    return snapshot
  }
  const start=performance.now()
  const archive=serialize({collections:await capture(db)})
  const archivePath=join(root,'fixture.bson')
  await writeFile(archivePath,archive)
  result.ms.snapshot=performance.now()-start
  result.archiveBytes=archive.length
  result.archiveDigest=digest(archive)
  const restored=client.db('fixture_restored')
  assert.equal((await restored.listCollections().toArray()).length,0)
  const restoreStart=performance.now()
  for(const {name,options,indexes,rows} of deserialize(await readFile(archivePath)).collections) {
    const coll=await restored.createCollection(name,options)
    if(rows.length) await coll.insertMany(rows)
    for(const {key,v,...opts} of indexes) if(opts.name!=='_id_') await coll.createIndex(key,opts)
  }
  result.ms.restore=performance.now()-restoreStart
  const restoredSnapshot=await capture(restored)
  result.counts=Object.fromEntries(restoredSnapshot.map(c=>[c.name,c.rows.length]))
  check('restored typed documents, counts, IDs, timestamps, options and index definitions',digest(serialize({collections:restoredSnapshot}))===result.archiveDigest)
  const duplicates=await models.projects.aggregate([{$group:{_id:'$slug',n:{$sum:1}}},{$match:{n:{$gt:1}}}])
  result.duplicateGroups={projectSlug:duplicates.length}
  for(const [key,model,group] of [['adminEmail',Admin,'$email'],['managedMedia',MediaAsset,{a:'$account',t:'$resourceType',d:'$deliveryType',p:'$publicId'}],['eventKey',MediaEvent,'$key']]){
    result.duplicateGroups[key]=(await model.aggregate([{$group:{_id:group,n:{$sum:1}}},{$match:{n:{$gt:1}}}])).length
  }
  const audit=db.collection('fixture_migration_audit')
  const auditKey={_id:'v1-synthetic'}
  await audit.updateOne(auditKey,{$setOnInsert:{version:1,before:result.archiveDigest}},{upsert:true})
  // Rehearsal-only journal; legacy migrations themselves do not create these entries.
  const execute=(modelMap=models)=>runMigration({dryRun:false,connectDatabase:async()=>{},modelMap,adminModel:Admin,output:()=>{}})
  const partialProject={collection:{
    countDocuments:(...args)=>models.projects.collection.countDocuments(...args),
    updateMany:async(...args)=>{
      await models.projects.collection.updateMany(...args)
      throw Error('injected stop after commit')
    },
  }}
  await assert.rejects(execute({...models,projects:partialProject}),/injected stop/)
  check('partial migration committed one alias, checkpoint remained original',
    (await models.projects.collection.findOne({_id:id(100)})).techStack[0]==='JS' &&
    (await restored.collection('projects').findOne({_id:id(100)})).techStack===undefined)
  await execute()
  const migrated=serialize({rows:await models.projects.collection.find().sort({_id:1}).toArray()})
  const wholeFirst=digest(serialize({collections:await capture(db)}))
  await execute()
  check('whole database identical after second migration',wholeFirst===digest(serialize({collections:await capture(db)})))
  check('repeated actual alias/date migration identical',digest(migrated)===digest(serialize({rows:await models.projects.collection.find().sort({_id:1}).toArray()})))
  const changed=await models.projects.collection.findOne({_id:id(100)})
  check('alias copied and invalid raw date preserved',changed.techStack[0]==='JS'&&changed.startDate==='31/02/2023')
  await audit.updateOne(auditKey,{$set:{afterProjects:digest(migrated),status:'verified'}})
  check('one fixture journal entry',await audit.countDocuments({})===1)
  const exercise=db.collection('fixture_failure')
  await exercise.insertMany([{_id:1,key:'repeat'},{_id:2,key:'repeat'}])
  await assert.rejects(exercise.createIndex({key:1},{unique:true}),e=>e.code===11000)
  check('failed unique build kept original rows/indexes',await exercise.countDocuments({})===2&&(await exercise.indexes()).length===1)
  await assert.rejects(mongoose.connection.transaction(async session=>{
    await exercise.updateOne({_id:1},{$set:{partial:true}},{session})
    await exercise.insertOne({_id:2},{session})
  }),e=>e.code===11000)
  check('duplicate-key abort rolls back earlier write',await exercise.countDocuments({partial:true})===0)
  let attempts=0
  await mongoose.connection.transaction(async session=>{
    attempts++
    await exercise.findOne({_id:1},{session})
    if(attempts===1) await exercise.updateOne({_id:1},{$inc:{counter:1}})
    await exercise.updateOne({_id:1},{$inc:{counter:1}},{session})
  })
  result.retryAttempts=attempts
  check('real conflict retried without lost update',attempts>1&&(await exercise.findOne({_id:1})).counter===2)
  const snap=await orderSnapshot('skills'),reverse=[...snap.ids].reverse()
  const concurrent=await Promise.allSettled([replaceOrder('skills',snap.revision,reverse),replaceOrder('skills',snap.revision,reverse)])
  check('one transactional reorder and one stale 409',concurrent.filter(x=>x.status==='fulfilled').length===1&&concurrent.some(x=>x.reason?.status===409))
  const ordered=await models.skills.find().sort({order:1}).lean()
  check('unique dense ranks',ordered.every((r,i)=>r.order===i&&String(r._id)===reverse[i]))
  const second=await orderSnapshot('skills')
  await Promise.all([replaceOrder('skills',second.revision,[...second.ids].reverse()),
    models.skills.updateOne({_id:id(100)},{$set:{name:'Concurrent content edit'}})])
  check('concurrent content edit and reorder both survived',(await models.skills.findById(id(100))).name==='Concurrent content edit' &&
    (await orderSnapshot('skills')).ids[0]===String(id(100)))
  async function explain(label,query) {
    const stats=(await query.explain('executionStats')).executionStats
    const stages=[]
    function visit(node){if(node.stage) stages.push(node.stage);for(const v of Object.values(node)) if(v&&typeof v==='object')visit(v)}
    visit(stats.executionStages)
    result.plans[label]={n:stats.nReturned,keys:stats.totalKeysExamined,docs:stats.totalDocsExamined,stages:[...new Set(stages)]}
  }
  const pub=()=>models.projects.collection.find({published:true}).sort({order:1,_id:1}).limit(20)
  const inboxQuery=()=>models.messages.collection.find({read:{$ne:true}}).sort({createdAt:-1,_id:-1}).skip(60).limit(20)
  await explain('publishedBefore',pub());await explain('inboxBefore',inboxQuery())
  await models.projects.collection.createIndex({published:1,order:1,_id:1})
  await models.messages.collection.createIndex({createdAt:-1,_id:-1})
  await explain('publishedAfter',pub());await explain('inboxAfter',inboxQuery())
  await mongoose.disconnect()
  await mongoose.connect(uri+'/fixture_restored?replicaSet='+repl)
  const app=createApp(),api=request(app)
  const cookie='session='+jwt.sign({sid:'fixture'},process.env.JWT_SECRET,{subject:String(id(10))})
  const read=async path=>(await api.get(path).set('Cookie',cookie).expect(200)).body
  const view=await read('/api/site')
  check('restored legacy eight-key site matches source',Object.keys(view).length===8&&JSON.stringify(view)===JSON.stringify(baseline))
  check('restored V2 equals legacy',JSON.stringify((await read('/api/v2/site')).data)===JSON.stringify(view))
  check('restored session accepts both aliases',(await read('/api/auth/me')).email===(await read('/api/admin/auth/me')).email)
  check('restored inbox and dashboard counts',(await read('/api/v2/admin/messages?read=false')).pagination.total===800&&(await read('/api/v2/admin/dashboard')).data.projects.total===600)
  result.bench={}
  async function bench(name,fn) {
    await fn()
    const times=[]
    for(let i=0;i<15;i++){const t=performance.now();await fn();times.push(performance.now()-t)}
    times.sort((a,b)=>a-b)
    result.bench[name]={median:times[7],p95:times[14]}
  }
  await bench('site',()=>read('/api/site'))
  await bench('dashboard',dashboard)
  await bench('inbox',()=>inbox({page:4,limit:20,read:'false',sort:'newest'}))
  await bench('publishedProjects',()=>publicList('projects'))
  await bench('reconciliation',()=>reconcileMedia())
  const samples={projects:{title:'Fixture',slug:'fixture-new'},skills:{name:'Fixture',group:'Tools'},
    experience:{company:'Fixture'},education:{institution:'Fixture',course:'Course'},certificates:{title:'Fixture',issuer:'Fixture'}}
  let probes=0
  async function probe(method,path,status=200,body){
    const req=api[method](path).set('Cookie',cookie)
    if(body!==undefined) req.send(body)
    const response=await req.expect(status)
    probes++
    return response.body
  }
  for(const [name,body] of Object.entries(samples)){
    for(const prefix of ['/api','/api/v2']){
      const path=prefix+'/admin/'+name
      await probe('get',prefix+'/'+name)
      await probe('get',path)
      const created=await probe('post',path,201,body)
      const key=(created.data||created)._id
      for(const [method,input] of [['get',undefined],['patch',{}],['put',body],['delete',undefined]]) await probe(method,path+'/'+key,200,input)
      if(prefix==='/api/v2'){
        const {data}=await probe('get',path+'/order')
        await probe('post',path+'/order',200,data)
      }
    }
  }
  for(const prefix of ['/api/admin/media','/api/v2/admin/media']){
    for(const suffix of ['', '/reconciliation','/'+id(100),'/'+id(100)+'/references','/'+id(100)+'/history']) await probe('get',prefix+suffix)
    await probe('post',prefix+'/reconciliation')
    await probe('post',prefix+'/'+id(100)+'/deletion-review')
  }
  for(const suffix of ['/api/projects/p-1','/api/v2/projects/p-1','/api/certificates/'+id(100),'/api/settings','/api/profile',
    '/api/v2/admin/settings','/api/v2/admin/seo','/api/v2/admin/profile','/api/v2/admin/media/policy','/health','/api/health']) await probe('get',suffix)
  await probe('put','/api/v2/admin/settings',200,{footerTagline:'Fixture'})
  await probe('put','/api/v2/admin/seo',200,{title:'Fixture'})
  result.additionalHttpProbes=probes
  const postCheckpoint={_id:id(9000),name:'Synthetic late submission',read:false,emailFailed:true,createdAt:fixtureDate}
  const journal=client.db('fixture_source').collection('fixture_write_journal')
  await journal.insertOne({_id:'late-message',record:postCheckpoint})
  const replay=async()=>{const entry=await journal.findOne({_id:'late-message'})
    await models.messages.collection.updateOne({_id:entry.record._id},{$setOnInsert:entry.record},{upsert:true})}
  await replay();await replay()
  check('restore plus replay preserves a synthetic late message exactly once',await models.messages.countDocuments({_id:id(9000)})===1)
  console.log('REHEARSAL_RESULT '+JSON.stringify(result))
} finally {
  await mongoose.disconnect()
  if(client) await client.close()
  if(server.pid && server.exitCode===null) server.kill()
}
