import mongoose from 'mongoose'
import { pathToFileURL } from 'node:url'
import { readFile } from 'node:fs/promises'
import { connect } from '../src/database.js'
import { models } from '../src/models.js'
import { Settings, settingsId } from '../src/models/portfolio.js'

const settingsFields = [
  'footerName',
  'footerTagline',
  'copyrightText',
  'chatbotGreeting',
  'contactTitle',
  'contactDescription',
  'roadmapTitle',
  'roadmapDescription',
  'techStackTitle',
  'connectTitle',
  'technologiesTitle',
  'technologiesDescription',
]

async function readSeed(name) {
  return JSON.parse(await readFile(new URL(`../src/seed/${name}.json`, import.meta.url), 'utf8'))
}

async function fillMissing(collection, filter, field, value, dryRun) {
  const missingFilter = { ...filter, [field]: { $exists: false } }
  const count = await collection.countDocuments(missingFilter)

  if (!dryRun && count > 0) {
    await collection.updateMany(missingFilter, { $set: { [field]: value } })
  }

  return count
}

export async function runContentMigration({
  dryRun = process.argv.includes('--dry-run'),
  connectDatabase = connect,
  projectCollection = models.projects.collection,
  settingsCollection = Settings.collection,
  output = console.log,
} = {}) {
  await connectDatabase()

  const counts = {}
  const projects = await readSeed('projects')

  for (const project of projects) {
    if (!project.phase && !project.status) continue
    const filter = { slug: project.slug }

    if (project.phase) {
      counts[`projects.${project.slug}.phase`] = await fillMissing(
        projectCollection,
        filter,
        'phase',
        project.phase,
        dryRun,
      )
    }

    if (project.status) {
      counts[`projects.${project.slug}.status`] = await fillMissing(
        projectCollection,
        filter,
        'status',
        project.status,
        dryRun,
      )
    }
  }

  const settings = await readSeed('settings')
  for (const field of settingsFields) {
    counts[`settings.${field}`] = await fillMissing(
      settingsCollection,
      { _id: settingsId },
      field,
      settings[field],
      dryRun,
    )
  }

  output(JSON.stringify(counts, null, 2))
  return counts
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await runContentMigration()
  } catch {
    console.error('Content migration failed. Check database access and configuration.')
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}
