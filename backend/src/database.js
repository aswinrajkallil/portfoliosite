import 'dotenv/config'
import mongoose from 'mongoose'
export async function connect() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required')
  await mongoose.connect(process.env.MONGODB_URI,{serverSelectionTimeoutMS:10000})
  await Promise.all(Object.values(mongoose.models).map(model => model.init()))
  console.log('mongodb is connected');
  
}
