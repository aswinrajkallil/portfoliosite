import mongoose from 'mongoose'
import { pathToFileURL } from 'node:url'
import { connect } from '../src/database.js'
import { Admin, models } from '../src/models.js'

const aliases = {
  projects: {
    technologies: { canonical: 'techStack' },
    shortDescription: { canonical: 'summary' },
    imageUrl: { canonical: 'coverImage', transform: 'image' },
    completionStatus: { canonical: 'status' },
    displayOrder: { canonical: 'order' },
  },
  certificates: {
    imageUrl: { canonical: 'coverImage', transform: 'image' },
    displayOrder: { canonical: 'order' },
  },
  skills: { displayOrder: { canonical: 'order' } },
  experience: { displayOrder: { canonical: 'order' } },
  education: { displayOrder: { canonical: 'order' } },
}
const dateFields = ['startDate', 'completionDate', 'issueDate', 'expiryDate', 'endDate']

function aliasFilter(oldField, canonicalField) {
  return {
    [oldField]: { $exists: true, $nin: [null, ''] },
    $or: [
      { [canonicalField]: { $exists: false } },
      { [canonicalField]: null },
      { [canonicalField]: '' },
      { [canonicalField]: {} },
      { [canonicalField]: { $size: 0 } },
    ],
  }
}

async function migrateAlias(collection, oldField, definition, dryRun) {
  const canonicalField = definition.canonical
  const filter = aliasFilter(oldField, canonicalField)
  const count = await collection.countDocuments(filter)

  if (!dryRun && count) {
    const value = definition.transform === 'image'
      ? { url: `$${oldField}` }
      : `$${oldField}`
    await collection.updateMany(filter, [{ $set: { [canonicalField]: value } }])
  }

  return count
}

async function migrateDates(collection, field, dryRun) {
  const filter = {
    $expr: {
      $and: [
        { $eq: [{ $type: `$${field}` }, 'string'] },
      ],
    },
  }
  const count = await collection.countDocuments(filter)

  if (!dryRun && count) {
    await collection.updateMany(filter, [{
      $set: {
        [field]: {
          $convert: {
            input: `$${field}`,
            to: 'date',
            onError: `$${field}`,
            onNull: null,
          },
        },
      },
    }])
  }

  return count
}

export async function runMigration({
  dryRun: runDry = process.argv.includes('--dry-run'),
  connectDatabase = connect,
  modelMap = models,
  adminModel = Admin,
  output = console.log,
} = {}) {
  await connectDatabase()
  const counts = {}

  for (const [collectionName, collectionAliases] of Object.entries(aliases)) {
    const collection = modelMap[collectionName].collection
    for (const [oldField, definition] of Object.entries(collectionAliases)) {
      counts[`${collectionName}.${oldField} -> ${definition.canonical}`] =
        await migrateAlias(collection, oldField, definition, runDry)
    }
  }

  const datesByCollection = {
    projects: ['startDate', 'completionDate'],
    certificates: ['issueDate', 'expiryDate'],
    experience: ['startDate', 'endDate'],
    education: ['startDate', 'endDate'],
  }
  for (const [collectionName, fields] of Object.entries(datesByCollection)) {
    for (const field of fields) {
      counts[`${collectionName}.${field} -> Date`] = await migrateDates(
        modelMap[collectionName].collection,
        field,
        runDry,
      )
    }
  }

  const adminHashCount = await adminModel.collection.countDocuments({
    hash: { $exists: true, $nin: [null, ''] },
    $or: [
      { passwordHash: { $exists: false } },
      { passwordHash: null },
      { passwordHash: '' },
    ],
  })
  counts['Admin.hash -> passwordHash'] = adminHashCount
  if (!runDry && adminHashCount) {
    await adminModel.collection.updateMany(
      {
        hash: { $exists: true, $nin: [null, ''] },
        $or: [
          { passwordHash: { $exists: false } },
          { passwordHash: null },
          { passwordHash: '' },
        ],
      },
      [{ $set: { passwordHash: '$hash' } }],
    )
  }

  output(JSON.stringify({ mode: runDry ? 'dry-run' : 'migration', counts }, null, 2))
  return counts
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await runMigration()
  } catch (error) {
    console.error(`Migration failed: ${error.message}`)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}
