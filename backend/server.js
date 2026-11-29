import mongoose from 'mongoose'
import {createApp,configId} from './src/app.js'
import {connect} from './src/database.js'
import {models} from './src/models.js'
import legacy from './scripts/legacyKnowledge.js'
try {
  const app=createApp()
  if(!process.env.OPENROUTER_API_KEY) throw Error()
  await connect()
  await models['chat-config'].updateOne({_id:configId},{$setOnInsert:{instructions:legacy.systemPrompt}},{upsert:true})
  app.listen(process.env.PORT||5000)
} catch {console.error('Startup failed. Check required environment settings and MongoDB connectivity.');await mongoose.disconnect();process.exitCode=1}
