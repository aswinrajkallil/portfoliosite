import mongoose from 'mongoose'
import { connect } from './src/database.js'
import { createApp } from './src/app.js'
import { logger } from './src/logger.js'

const requiredProductionKeys = [
  'MONGODB_URI',
  'FRONTEND_ORIGINS',
  'APP_URL',
  'OPENROUTER_API_KEY',
  'OPENROUTER_MODEL',
  'RESEND_API_KEY',
  'CONTACT_FROM',
  'CONTACT_TO',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
]

try {
  const app = createApp()

  if (process.env.NODE_ENV === 'production') {
    const missing = requiredProductionKeys.filter(key => !process.env[key])
    if (missing.length) {
      throw Error(`Missing required production environment variables: ${missing.join(', ')}`)
    }
  }

  await connect()
  const port = Number(process.env.PORT || 5000)
  const server = app.listen(port, () => logger.info('backend listening', { port }))
  let shuttingDown = false

  const shutdown = () => {
    if (shuttingDown) return
    shuttingDown = true

    const deadline = setTimeout(() => process.exit(1), 15000)
    deadline.unref()

    server.close(async error => {
      if (error) {
        logger.error('HTTP server shutdown failed', { message: error.message })
        process.exit(1)
      }

      try {
        await mongoose.disconnect()
        clearTimeout(deadline)
        process.exit(0)
      } catch (disconnectError) {
        logger.error('MongoDB shutdown failed', { message: disconnectError.message })
        process.exit(1)
      }
    })
  }

  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)
} catch (error) {
  logger.error('backend startup failed', {
    message: error.message,
    stack: error.stack,
  })
  try {
    await mongoose.disconnect()
  } catch (disconnectError) {
    logger.error('MongoDB cleanup after startup failure failed', {
      message: disconnectError.message,
    })
  }
  process.exitCode = 1
}




