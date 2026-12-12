# Administrative media HTTP API

All paths below are under /api/admin/media. Existing authentication, origin handling and no-store policy apply. The new management router limits requests to 60/minute per limiter key. Unauthenticated/expired sessions receive 401. Foreign supplied Origin on writes receives 403. IDs must be 24 hexadecimal characters. Validation uses the existing 400 field-error envelope. No new React or static-admin screen consumes these endpoints.

|Method and path|Input and effect|Success|
|---|---|---|
|GET /|Optional state, after (ObjectId cursor), limit 1–100, default 50. Ascending _id.|Bare array of registry rows. Use final _id as next cursor.|
|GET /:id|Inspect registry entry.|Full row or 404.|
|GET /:id/references|Fresh read-only cross-collection scan.|Inferred state, references and ambiguity flag, or 404.|
|GET /:id/history|Read latest 100 events, descending time and ID.|Event array; empty if none.|
|GET /reconciliation|Read-only registry/reference comparison.|rows, missing, unresolved, duplicates, urlOnly, pendingReview, providerOnly.|
|POST /reconciliation|Run revision-checked metadata repair. No provider call. Re-run after partial failure.|Scan report describing inspected evidence.|
|POST /:id/deletion-review|Fresh scan and retention check, records deduplicated audit outcome.|{assetId,dryRun:true,reason}; absent asset 404. Rejected eligibility is a review result.|

Use the state filter for pending, shared or orphaned candidates. An orphaned registry state is not deletion authorization. No public media inventory, provider inventory import route, deletion queue trigger or real deletion endpoint exists. The legacy POST /api/admin/uploads and /uploads/resume remain separate and keep their multipart fields and responses.
