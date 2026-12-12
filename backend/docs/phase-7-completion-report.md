# Phase 7 completion report

**The working-copy migration rehearsal passed; the staged backend remains unfit for release.** Node 22.17.0 and a new MongoDB 9.0.2 loopback replica set were used. No existing database, production credentials, external provider, frontend file or Git index was used as a write target.

## Separate Git index finding

Branch main, HEAD beeaa90bd0aee4788e86441d564a38d7a07ee255. adminStats.js is absent from HEAD. The staged addition is blob 2169356e33acfccf8f952c081da20f64537dae82. Piping that exact blob to Node's module syntax checker produced SyntaxError: Unexpected token ']' at line 34 in dashboard's $group. The working-copy blob, normalized with git hash-object --path, is d4928c36ea91c0a6297f9dd741a93d0b140299f8. node --check passed; all 13 focused working-copy V2 tests passed before rehearsal. Both versions were left intact. Never infer that testing the working copy validated the index.

Staged and unstaged adminStats.js diffs recorded at the initial inspection:

```diff
diff --git a/backend/src/services/adminStats.js b/backend/src/services/adminStats.js
new file mode 100644
index 0000000..2169356
--- /dev/null
+++ b/backend/src/services/adminStats.js
@@ -0,0 +1,43 @@
+import {models} from '../models.js'
+import {MediaAsset} from '../models/media.js'
+import {z} from 'zod'
+
+const integer=(maximum,fallback)=>z.string().regex(/^[1-9]\d*$/).transform(Number)
+  .pipe(z.number().int().max(maximum)).optional().default(String(fallback))
+export const pageInput=z.object({page:integer(10000,1),limit:integer(100,20)}).strict()
+export const inboxInput=pageInput.extend({
+  read:z.enum(['true','false']).optional(),sort:z.enum(['newest','oldest']).default('newest'),
+  search:z.string().trim().min(1).max(80).optional(),
+})
+
+export async function readPage(model,filter,sort,{page,limit},fields) {
+  const [data,total]=await Promise.all([
+    model.find(filter,fields).sort(sort).skip((page-1)*limit).limit(limit).lean(),
+    model.countDocuments(filter),
+  ])
+  return {data,pagination:{page,limit,total,totalPages:Math.ceil(total/limit)}}
+}
+export function inbox(params) {
+  const filter={}
+  if (params.read==='true') filter.read=true
+  if (params.read==='false') filter.read={$ne:true}
+  if (params.search) {
+    const literal=Array.from(params.search,c=>'\\^$.*+?()[]{}|'.includes(c)?'\\'+c:c).join('')
+    filter.name={$regex:'^'+literal,$options:'i'}
+  }
+  const direction=params.sort==='oldest'?1:-1
+  return readPage(models.messages,filter,{createdAt:direction,_id:direction},params,'_id name createdAt read emailFailed')
+}
+export async function dashboard() {
+  const [projects,skills,experience,education,certificates,unreadMessages,pendingMedia,reviewMedia]=await Promise.all([
+    models.projects.aggregate([{$group:{_id:null,total:{$sum:1},
+      published:{$sum:{$cond:[{$eq:['$published',true]},1,0]}}}]),
+    models.skills.countDocuments({}),models.experience.countDocuments({}),models.education.countDocuments({}),
+    models.certificates.countDocuments({}),models.messages.countDocuments({read:{$ne:true}}),
+    MediaAsset.countDocuments({state:'pending'}),
+    MediaAsset.countDocuments({$or:[{hold:true},{state:'unknown'},{uploadStatus:'uncertain'}]}),
+  ])
+  const {total=0,published=0}=projects[0]||{}
+  return {projects:{total,published,draft:total-published},skills,experience,education,certificates,
+    unreadMessages,pendingMedia,reviewMedia}
+}
warning: in the working copy of 'backend/src/services/adminStats.js', LF will be replaced by CRLF the next time Git touches it
diff --git a/backend/src/services/adminStats.js b/backend/src/services/adminStats.js
index 2169356..d4928c3 100644
--- a/backend/src/services/adminStats.js
+++ b/backend/src/services/adminStats.js
@@ -29,9 +29,9 @@ export function inbox(params) {
   return readPage(models.messages,filter,{createdAt:direction,_id:direction},params,'_id name createdAt read emailFailed')
 }
 export async function dashboard() {
+  const group={_id:null,total:{$sum:1},published:{$sum:{$cond:[{$eq:['$published',true]},1,0]}}}
   const [projects,skills,experience,education,certificates,unreadMessages,pendingMedia,reviewMedia]=await Promise.all([
-    models.projects.aggregate([{$group:{_id:null,total:{$sum:1},
-      published:{$sum:{$cond:[{$eq:['$published',true]},1,0]}}}]),
+    models.projects.aggregate([{$group:group}]),
     models.skills.countDocuments({}),models.experience.countDocuments({}),models.education.countDocuments({}),
     models.certificates.countDocuments({}),models.messages.countDocuments({read:{$ne:true}}),
     MediaAsset.countDocuments({state:'pending'}),
```

## Evidence and limits

- 83/83 backend regression tests passed across six suites; backend lint passed in the isolated working-copy copy. The separate focused 13-test run is a subset of the 83. Media tests mocked provider operations and covered pending recovery, shared/unresolved references, holds, retention, fresh review, late attachment and idempotent audit. Production deletion stays disabled.
- Real rehearsal passed 22 named integrity/recovery checks and 107 additional restored-database HTTP probes. The latter included all five public/admin content families in both versions, detail/create/patch/put/delete, all five V2 order snapshots/batches and both sets of media review endpoints. The ordinary regression suites cover authentication aliases, cookies, upload validation, contact/chat, visibility, errors and dashboard/inbox behavior. Provider calls were never run against a live provider.
- Phase 4 dry-run: 603 stable mappings, seven manual findings, two quarantined original date strings and zero accepted legacy identity changes. Repeated real legacy alias/date migration yielded identical database content. A rehearsal-only version journal was recorded. No canonical executor or automatic conflict resolution was added.
- Verified replica-set behavior: duplicate-key transaction abort, failed unique index build without lost rows, driver retry on a write conflict (two callback attempts), concurrent batch success versus 409, dense ranks and simultaneous non-order content update.
- Snapshot and restore of 3314 fixture documents in 12 namespaces matched complete typed document/index/option digests. Restore consumed 954.66 ms. This verifies application-level recovery within the isolated cluster. It does not verify managed backups, PITR, cross-host restoration or media bytes.
- Published-project candidate index reduced documents examined from 450 to 20 for a 20-result page. Inbox createdAt/_id index reduced documents examined from 2400 to 240 for the measured unread offset page. Only disposable fixtures received index builds.
- One extended rehearsal initially expected success for an unpublished certificate and correctly received 404. The final successful fixture probe used a published certificate; no application behavior was changed. Mongoose also warned that the nested media reference field named collection is reserved; observed reconciliation succeeded. Preserve compatibility and assess this warning before a schema change.
- No existing backend file was edited. No installs, deployments, commits, pushes, staging or unstaging. Frontend work continued independently, including additional deletion statuses for data/publicProjects.js, lib/publicationDate.js and lib/toRoman.js under frontend/src.

## Added files

|Path under backend/|Purpose|
|---|---|
|scripts/rehearseMigration.mjs|Repeatable, synthetic-only replica-set rehearsal. Creates isolated temporary files, owns the child server, captures/restores logical BSON and prints measured results.|
|docs/migration-rehearsal-report.md|Framework, partial failure, re-execution and conflict evidence.|
|docs/database-index-audit.md|Actual namespaces, query/index matrix, duplicate checks and explain statistics.|
|docs/transaction-concurrency-report.md|Real transactions, retries, aborts, updates and concurrency limits.|
|docs/backup-restore-rehearsal-report.md|Snapshot timing, checksum, record counts and restore scope.|
|docs/rollback-verification-report.md|Recovery mode for each failure and remaining operational requirements.|
|docs/performance-baseline.md|Fixture sizes, methodology, median and P95.|
|docs/phase-8-readiness-report.md|Release blocker and remaining staging approvals.|
|docs/phase-7-completion-report.md|This report and Git comparison.|

## Initial working tree

```text
## main...origin/main
A  backend/docs/canonical-data-ownership-matrix.md
A  backend/docs/historical-data-preservation-report.md
A  backend/docs/media-api-documentation.md
A  backend/docs/media-deletion-safety-report.md
A  backend/docs/media-reference-reconciliation-report.md
A  backend/docs/media-registry-architecture.md
A  backend/docs/media-upload-lifecycle-report.md
A  backend/docs/migration-framework-design.md
A  backend/docs/migration-preparation/api-compatibility-baseline.md
A  backend/docs/migration-preparation/database-backup-restore-plan.md
A  backend/docs/migration-preparation/media-reference-inventory-plan.md
A  backend/docs/migration-preparation/migration-safety-report.md
A  backend/docs/migration-preparation/phase-2-completion-report.md
A  backend/docs/migration-preparation/profile-settings-conflict-ledger.md
A  backend/docs/migration-preparation/regression-test-matrix.md
A  backend/docs/phase-3-completion-report.md
A  backend/docs/phase-4-completion-report.md
A  backend/docs/phase-5-completion-report.md
A  backend/docs/phase-5-readiness-report.md
A  backend/docs/phase-6-readiness-report.md
A  backend/docs/profile-settings-seo-conflict-report.md
A  backend/docs/seo-architecture-report.md
A  backend/docs/shadow-comparison-report.md
A  backend/scripts/inspectIdentitySnapshot.js
M  backend/scripts/migrateFields.js
M  backend/src/app.js
M  backend/src/controllers/chat.js
M  backend/src/controllers/uploads.js
A  backend/src/middleware/origin.js
A  backend/src/middleware/v2.js
A  backend/src/models/media.js
M  backend/src/models/portfolio.js
M  backend/src/routes/auth.js
M  backend/src/routes/content.js
A  backend/src/routes/media.js
AM backend/src/routes/v2.js
AM backend/src/services/adminStats.js
A  backend/src/services/content.js
A  backend/src/services/identity.js
A  backend/src/services/identityShadow.js
A  backend/src/services/mediaLifecycle.js
A  backend/src/services/mediaReferences.js
A  backend/src/services/ordering.js
A  backend/src/services/promptCache.js
AM backend/src/services/publicContent.js
A  backend/src/services/session.js
A  backend/test/compatibility.spec.js
A  backend/test/fixtures/deletionRehearsal.js
A  backend/test/fixtures/mediaLifecycle.js
A  backend/test/identityShadow.spec.js
A  backend/test/media.spec.js
M  backend/test/portfolio.spec.js
A  backend/test/services.spec.js
 M frontend/index.html
 M frontend/src/App.css
 D frontend/src/Components/AnimatedTrack.jsx
 D frontend/src/Components/Chatbot.css
 M frontend/src/Components/Chatbot.jsx
 D frontend/src/Components/Contact.css
 M frontend/src/Components/Contact.jsx
 D frontend/src/Components/Cursor.css
 D frontend/src/Components/Cursor.jsx
 M frontend/src/Components/EditorialRecord.jsx
 D frontend/src/Components/EditorialSections.css
 D frontend/src/Components/Footer.css
 M frontend/src/Components/Footer.jsx
 M frontend/src/Components/Hero.jsx
 M frontend/src/Components/Home.jsx
 D frontend/src/Components/NewspaperHeader.jsx
 M frontend/src/Components/NewspaperLayout.jsx
 D frontend/src/Components/Project.css
 M frontend/src/Components/Project.jsx
 D frontend/src/Components/RecordDialog.jsx
 M frontend/src/Components/RecordSection.jsx
 D frontend/src/Components/Snake.jsx
 D frontend/src/Components/Social.jsx
 M frontend/src/Components/TechStack.jsx
 M frontend/src/admin/AdminApp.jsx
 M frontend/src/admin/Chatbot.jsx
 M frontend/src/admin/Login.jsx
 M frontend/src/admin/Messages.jsx
 M frontend/src/admin/Settings.jsx
 M frontend/src/admin/lib/adminApi.js
 M frontend/src/data/SiteContext.jsx
 M frontend/src/data/useSite.js
 M frontend/src/index.css
 M frontend/src/prerender.jsx
 M frontend/tailwind.config.js
?? backend/docs/admin-dashboard-architecture.md
?? backend/docs/inbox-pagination-documentation.md
?? backend/docs/ordering-concurrency-report.md
?? backend/docs/phase-6-completion-report.md
?? backend/docs/phase-7-readiness-report.md
?? backend/docs/v2-api-documentation.md
?? backend/docs/v2-api-migration-guide.md
?? backend/test/v2.spec.js
?? frontend/RETRO-SIGN-OFF.md
?? frontend/src/Components/ArcadeHud.jsx
?? frontend/src/Components/ArcadeSection.jsx
?? frontend/src/Components/ArcadeSpace.jsx
?? frontend/src/Components/ArcadeStages.css
?? frontend/src/Components/Comms.css
?? frontend/src/Components/DefenseModal.jsx
?? frontend/src/Components/RetroArcade.css
?? frontend/src/Components/RocketCursor.jsx
?? frontend/src/Components/asteroidDefense.js
?? frontend/src/data/siteTypes.js
?? frontend/src/services/publicApi.js
?? frontend/src/services/siteApi.js
?? frontend/src/utils/retroSfx.js
```

## Final working tree

The status evidence below includes HEAD and the fingerprint of the staged patch. Initial staged-patch fingerprint: f894a051e50eb75c8f416a75b6920226c04224d8.

```text
## main...origin/main
A  backend/docs/canonical-data-ownership-matrix.md
A  backend/docs/historical-data-preservation-report.md
A  backend/docs/media-api-documentation.md
A  backend/docs/media-deletion-safety-report.md
A  backend/docs/media-reference-reconciliation-report.md
A  backend/docs/media-registry-architecture.md
A  backend/docs/media-upload-lifecycle-report.md
A  backend/docs/migration-framework-design.md
A  backend/docs/migration-preparation/api-compatibility-baseline.md
A  backend/docs/migration-preparation/database-backup-restore-plan.md
A  backend/docs/migration-preparation/media-reference-inventory-plan.md
A  backend/docs/migration-preparation/migration-safety-report.md
A  backend/docs/migration-preparation/phase-2-completion-report.md
A  backend/docs/migration-preparation/profile-settings-conflict-ledger.md
A  backend/docs/migration-preparation/regression-test-matrix.md
A  backend/docs/phase-3-completion-report.md
A  backend/docs/phase-4-completion-report.md
A  backend/docs/phase-5-completion-report.md
A  backend/docs/phase-5-readiness-report.md
A  backend/docs/phase-6-readiness-report.md
A  backend/docs/profile-settings-seo-conflict-report.md
A  backend/docs/seo-architecture-report.md
A  backend/docs/shadow-comparison-report.md
A  backend/scripts/inspectIdentitySnapshot.js
M  backend/scripts/migrateFields.js
M  backend/src/app.js
M  backend/src/controllers/chat.js
M  backend/src/controllers/uploads.js
A  backend/src/middleware/origin.js
A  backend/src/middleware/v2.js
A  backend/src/models/media.js
M  backend/src/models/portfolio.js
M  backend/src/routes/auth.js
M  backend/src/routes/content.js
A  backend/src/routes/media.js
AM backend/src/routes/v2.js
AM backend/src/services/adminStats.js
A  backend/src/services/content.js
A  backend/src/services/identity.js
A  backend/src/services/identityShadow.js
A  backend/src/services/mediaLifecycle.js
A  backend/src/services/mediaReferences.js
A  backend/src/services/ordering.js
A  backend/src/services/promptCache.js
AM backend/src/services/publicContent.js
A  backend/src/services/session.js
A  backend/test/compatibility.spec.js
A  backend/test/fixtures/deletionRehearsal.js
A  backend/test/fixtures/mediaLifecycle.js
A  backend/test/identityShadow.spec.js
A  backend/test/media.spec.js
M  backend/test/portfolio.spec.js
A  backend/test/services.spec.js
 M frontend/index.html
 M frontend/src/App.css
 D frontend/src/Components/AnimatedTrack.jsx
 D frontend/src/Components/Chatbot.css
 M frontend/src/Components/Chatbot.jsx
 D frontend/src/Components/Contact.css
 M frontend/src/Components/Contact.jsx
 D frontend/src/Components/Cursor.css
 D frontend/src/Components/Cursor.jsx
 M frontend/src/Components/EditorialRecord.jsx
 D frontend/src/Components/EditorialSections.css
 D frontend/src/Components/Footer.css
 M frontend/src/Components/Footer.jsx
 M frontend/src/Components/Hero.jsx
 M frontend/src/Components/Home.jsx
 D frontend/src/Components/NewspaperHeader.jsx
 M frontend/src/Components/NewspaperLayout.jsx
 D frontend/src/Components/Project.css
 M frontend/src/Components/Project.jsx
 D frontend/src/Components/RecordDialog.jsx
 M frontend/src/Components/RecordSection.jsx
 D frontend/src/Components/Snake.jsx
 D frontend/src/Components/Social.jsx
 M frontend/src/Components/TechStack.jsx
 M frontend/src/admin/AdminApp.jsx
 M frontend/src/admin/Chatbot.jsx
 M frontend/src/admin/Login.jsx
 M frontend/src/admin/Messages.jsx
 M frontend/src/admin/Settings.jsx
 M frontend/src/admin/lib/adminApi.js
 M frontend/src/data/SiteContext.jsx
 D frontend/src/data/publicProjects.js
 M frontend/src/data/useSite.js
 M frontend/src/index.css
 D frontend/src/lib/publicationDate.js
 D frontend/src/lib/toRoman.js
 M frontend/src/prerender.jsx
 M frontend/tailwind.config.js
?? backend/docs/admin-dashboard-architecture.md
?? backend/docs/backup-restore-rehearsal-report.md
?? backend/docs/database-index-audit.md
?? backend/docs/inbox-pagination-documentation.md
?? backend/docs/migration-rehearsal-report.md
?? backend/docs/ordering-concurrency-report.md
?? backend/docs/performance-baseline.md
?? backend/docs/phase-6-completion-report.md
?? backend/docs/phase-7-completion-report.md
?? backend/docs/phase-7-readiness-report.md
?? backend/docs/phase-8-readiness-report.md
?? backend/docs/rollback-verification-report.md
?? backend/docs/transaction-concurrency-report.md
?? backend/docs/v2-api-documentation.md
?? backend/docs/v2-api-migration-guide.md
?? backend/scripts/rehearseMigration.mjs
?? backend/test/v2.spec.js
?? frontend/RETRO-SIGN-OFF.md
?? frontend/src/Components/ArcadeHud.jsx
?? frontend/src/Components/ArcadeSection.jsx
?? frontend/src/Components/ArcadeSpace.jsx
?? frontend/src/Components/ArcadeStages.css
?? frontend/src/Components/Comms.css
?? frontend/src/Components/DefenseModal.jsx
?? frontend/src/Components/RetroArcade.css
?? frontend/src/Components/RocketCursor.jsx
?? frontend/src/Components/asteroidDefense.js
?? frontend/src/data/siteTypes.js
?? frontend/src/services/publicApi.js
?? frontend/src/services/siteApi.js
?? frontend/src/utils/retroSfx.js
beeaa90bd0aee4788e86441d564a38d7a07ee255
f894a051e50eb75c8f416a75b6920226c04224d8
```
