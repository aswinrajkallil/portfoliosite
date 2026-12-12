import {readFile} from 'node:fs/promises'
import {planIdentity} from '../src/services/identityShadow.js'

const [filename,option,...extra]=process.argv.slice(2)
if (!filename || extra.length || (option!==undefined && option!=='--private-details')) {
  throw Error('Usage: node scripts/inspectIdentitySnapshot.js local-fixture.json [--private-details]')
}
const snapshot=JSON.parse(await readFile(filename,'utf8'))
const plan=planIdentity(snapshot)
const summary={version:plan.version,mode:plan.mode,records:plan.mapping.length,
  changedFields:plan.changes.map(change=>change.field),findings:plan.conflicts.length,
  manualReviews:plan.conflicts.filter(issue=>issue.manual).length,quarantinedDates:plan.quarantine.length}
console.log(JSON.stringify(option==='--private-details'?plan:summary,null,2))
