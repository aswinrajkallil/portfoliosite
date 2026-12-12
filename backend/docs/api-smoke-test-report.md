# API and media smoke evidence

|Surface|Local verification and limits|
|---|---|
|Public site and resources|Exact keys settings, projects, skills, experience, education, certificates, profile, chatConfig; null/empty defaults, filtered publication, sorted lists, IDs, nested allowlists and legacy branding. Real Mongo local V2 data matched the legacy payload.|
|Authentication|Both legacy aliases, V2 session sharing, cookie path/HttpOnly, rotated sessions, expiry, rejection and cleared logout. V1 returns 204; V2 returns 200 with an empty data object. Production HTTPS browser delivery remains a staging check.|
|Admin writes|Verified 401/403, trusted/missing/foreign Origin policies, field details, strict validation, canonical read isolation, full legacy CRUD records and cache invalidation. Admin-only SEO updates preserve untouched nested fields.|
|Operations|V2 dashboard aggregates; inbox uses validated pagination, unread filtering, stable sort and limited personal fields. Ordering verifies complete membership, revision and one winner on contention. Legacy per-record rank PATCH remains independent.|
|Providers|Fixture tests cover upload intent reservation, receipt confirmation, failed registration, pending recovery, shared references, unresolved URL evidence, hold/retention, fresh dry-run audit and late attachment. No live upload/delete or provider inventory. Contact notification failures and chat draft preview used doubles.|
|Traffic controls and errors|Regression cases cover failed login limits, request size/type bounds, invalid chat histories, 400/401/403/404/409 responses, V2 error envelopes, disconnected readiness and cache generation. No claim of load-testing every quota across instances.|

Current local evidence: 83/83 tests across six suites and a real replica-set smoke subset. Prior integration evidence: Phase 7 separately recorded 107 additional restored-database HTTP probes across both API generations. Those are historical probes, not 107 newly executed hosted staging requests. Legacy static-admin, React admin and frontend build behavior on the intended target still require independent staging verification.
