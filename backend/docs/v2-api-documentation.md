# Version 2 HTTP API

Base path `/api/v2`. All paths below are relative to this base. No legacy route is deprecated. V2 uses the same admin identity, eight-hour session, HttpOnly cookie scoped to /api, configured Secure/SameSite attributes, Origin allowlist, authentication middleware and admin no-store policy. A newly issued session replaces the old session for the same admin. Login failures use the shared legacy/V2 limiter. An accepted missing Origin on ordinary writes remains compatible with legacy policy.

Success: `{"data":{"email":"admin@example.org"}}`. Lists: `{"data":[],"pagination":{"page":1,"limit":20,"total":0,"totalPages":0}}`. Errors: `{"error":{"code":"VALIDATION_ERROR","message":"Validation failed","details":[{"field":"limit","message":"…"}]}}`. Status mapping: 400 VALIDATION_ERROR, 401 UNAUTHENTICATED, 403 FORBIDDEN, 404 NOT_FOUND, 409 CONFLICT, 413 PAYLOAD_TOO_LARGE, 415 UNSUPPORTED_MEDIA_TYPE, 429 RATE_LIMITED, 500 INTERNAL_ERROR, 502 UPSTREAM_ERROR, 503 UNAVAILABLE. Non-field errors have an empty details array. JSON bodies retain the 128 KiB ceiling.

Paged endpoints take positive decimal page (default 1, max 10000) and limit (default 20, max 100). Unknown query fields, fractions, repeated values and out-of-range values fail validation. A page beyond the last page returns an empty array and the actual total. Compound sorts include _id for stable ties. Counts and page reads are parallel and can observe slightly different states during concurrent writes.

## Authentication and public data

|Method/path|Access and input|data on success|Legacy equivalent|
|---|---|---|---|
|POST /auth/login|Public, strict {email,password}|200 {email} and session cookie|POST /api/auth/login and /api/admin/auth/login|
|GET /auth/me|Session|{email}|Both legacy me routes|
|POST /auth/logout|Session, no body|200 {} and cleared cookie|Both legacy logout routes return 204|
|GET /site|Public|Same eight site keys and values as /api/site inside data. Phase 4 active identity allowlist, latest profile, independent Settings and public chat configuration.|GET /api/site|
|GET /projects, /skills, /experience, /education, /certificates|Public, page/limit|Paged allowed fields; published-only projects/certificates, order then _id|Legacy unpaged public lists|
|GET /projects/:slug|Public project slug|Published project or 404|GET /api/projects/:key|

## Admin content and operations

Every route below requires a valid admin session. R expands exclusively to projects, skills, experience, education and certificates. Resource IDs are 24 lower-case hexadecimal characters.

|Method/path|Input|data on success|Legacy equivalent|
|---|---|---|---|
|GET /admin/R|page,limit|Page of full administrative records, order,_id ascending|GET /api/admin/R returns array|
|POST /admin/R|Strict content schema for R|201 complete record including _id|Same legacy POST|
|GET /admin/R/:id|ID|Full record|Same legacy GET|
|PATCH /admin/R/:id|Partial strict content input|Updated full record|Same legacy PATCH|
|PUT /admin/R/:id|Full strict content input; existing optional fields use shared update semantics|Updated full record|Same legacy PUT|
|DELETE /admin/R/:id|ID|Removed record; provider bytes retained|Same legacy DELETE|
|GET /admin/R/order|None|{ids,revision}, full collection including drafts|No batch equivalent|
|POST /admin/R/order|{revision,ids}, 64 lowercase hexadecimal revision, entire unique ID permutation|{ids} in committed order. Stale revision 409, invalid permutation 400|Multiple legacy individual PATCH requests|
|GET /admin/profile|None|Current active public profile fields and metadata, or {}|GET /api/profile; legacy admin collection also contains historical records|
|PUT /admin/profile|{id,profile}, full strict Profile input; identifies observed active record|Updated record; 404 if none, 409 if selection changed before update|PATCH/PUT /api/admin/profile/:id. Create the first profile through legacy admin.|
|GET /admin/settings|None|Settings projection or {}|GET /api/settings|
|PUT /admin/settings|Strict settings subset; dotted nested updates|Full updated settings|PATCH /api/admin/settings|
|GET /admin/seo|None|Configured {title?,description?,ogImage?} or {}|Nested settings.seo|
|PUT /admin/seo|Strict subset of title, description, HTTP(S) ogImage|Merged SEO document|PATCH /api/admin/settings with {seo:{…}}|
|GET /admin/dashboard|None|Project totals, collection counts, unreadMessages, pendingMedia and reviewMedia|Legacy admin computes counts from full lists|
|GET /admin/messages|page,limit,read=true/false,sort=newest/oldest, optional literal sender-name prefix search|Page of {_id,name,createdAt,read,emailFailed} where present|GET /api/admin/messages returns full records|

Exact create/update fields and per-field constraints are shared with backend/src/models/content.js and models/portfolio.js and enumerated in migration-preparation/api-compatibility-baseline.md. V2 has no independent schema that can drift from those validators. Administrative writes invoke existing cache invalidation and managed-media attachment checks. V2 has no inbox deletion or mutation route. Phase 4 canonical conflict resolution remains offline.

## Admin media

|Method/path|Input|data on success|Legacy equivalent|
|---|---|---|---|
|GET /admin/media|page,limit; optional state=pending/attached/shared/orphaned/unknown|Page of registry rows including hold and orphanedAt|/api/admin/media uses cursor pagination|
|GET /admin/media/policy|None|{retentionDays,deletionEnabled:false}; invalid nonfinite configuration serializes as null|Phase 5 retention configuration|
|GET /admin/media/:id|ID|Registry record|/api/admin/media/:id|
|GET /admin/media/:id/references|ID|Fresh occurrence paths and shared/blocked evidence|Same Phase 5 operation|
|GET /admin/media/:id/history|ID,page,limit|Lifecycle and dry-run review events ordered by at,_id descending|Phase 5 history caps latest 100|
|GET /admin/media/reconciliation|None|Fresh comparison with rows, missing, unresolved, duplicates, urlOnly, pendingReview, providerOnly|Phase 5 GET reconciliation|
|POST /admin/media/reconciliation|No required body|Repair comparison, revision-checked metadata only|Phase 5 POST reconciliation|
|POST /admin/media/:id/deletion-review|ID, no required body|{assetId,dryRun:true,reason}; shared final-scan and hold/retention checks|Same Phase 5 operation|

The reconciliation report is one compound object with evidence arrays. The inventory and history routes are paged lists. Both versions share the same management limiter. Neither version exposes a provider deletion endpoint. Legacy multipart upload routes, chat endpoints, contact form and health endpoints remain available at their existing paths.
