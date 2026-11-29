import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import {z} from 'zod'
import {Admin} from '../src/models.js'
import {connect} from '../src/database.js'
try {
  const email = z.string().trim().email().toLowerCase().parse(process.env.ADMIN_EMAIL)
  const password = process.env.ADMIN_PASSWORD || ''
  if (password.length < 12 || Buffer.byteLength(password)>72) throw Error()
  await connect()
  await Admin.create({email,passwordHash:await bcrypt.hash(password,12)})
  console.log('Admin created.')
} catch { console.error('Creation failed. Check database access, unique email and password length (12 characters minimum, 72 bytes maximum).'); process.exitCode=1 }
finally {await mongoose.disconnect()}
