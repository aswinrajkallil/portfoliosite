import mongoose from 'mongoose'
import {connect} from './src/database.js'
import {createApp} from './src/app.js'
try{
 const app=createApp()
 if(process.env.NODE_ENV==='production'){
  for(const key of ['FRONTEND_ORIGINS','APP_URL','OPENROUTER_API_KEY','OPENROUTER_MODEL','RESEND_API_KEY','CONTACT_FROM','CONTACT_TO','CLOUDINARY_CLOUD_NAME','CLOUDINARY_API_KEY','CLOUDINARY_API_SECRET'])if(!process.env[key])throw Error('Missing configuration')
 }
 await connect()
    const server = app.listen(process.env.PORT || 5000, () => {
    console.log(`Backend running on port ${process.env.PORT || 5000}`);
    });
 const shutdown=()=>{
  const deadline=setTimeout(()=>process.exit(1),15000)
  deadline.unref()
  server.close(async()=>{try{await mongoose.disconnect()}finally{clearTimeout(deadline)}})
 }
 process.once('SIGINT',shutdown)
 process.once('SIGTERM',shutdown)
}catch{console.error('Backend startup failed. Check environment settings and MongoDB connectivity.');await mongoose.disconnect();process.exitCode=1}




