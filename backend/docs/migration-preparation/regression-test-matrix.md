# Regression evidence

Existing suite: backend/test/portfolio.spec.js. Added suite: backend/test/compatibility.spec.js. Tests exercise the local Express app using Supertest and isolated model/provider doubles. Test execution status is in the completion report.

|Case|Automated assertion|Scope or remaining check|
|---|---|---|
|Empty portfolio|New empty-edition test verifies eight keys, empty singleton objects, five arrays; profile/settings direct reads.|Existing public-chat projection test verifies exact seven display fields.|
|Published vs draft projects|New mixed fixture checks list + aggregate; existing public test checks query filter.|Real index plan deferred.|
|Published vs draft certificates|Same for certificates.|Detail lookup is source-documented; no live lookup.|
|Multiple profiles|New sorted fixture verifies latest result from aggregate and direct endpoint.|Equal timestamps remain undefined.|
|Divergent settings|New Brand vs New fixture checks separate objects and direct reads.|Actual conflicts require restored data.|
|Legacy gallery|New project fixture keeps bare URL in gallery through site/list/CRUD.|No asset fetched.|
|Invalid/empty dates|New date test requires 400 with field/message and accepted empty input reaching create.|Actual persisted cast and historical BSON types need restored data.|
|Login, expiry, logout|New tests for both prefixes sign in, read me, reject expired signature, revoke and clear cookie; existing test covers rate limit.|Deployed cookie/proxy behavior deferred.|
|Missing/trusted/foreign Origin|New settings test checks all three and dotted writes; existing chat-config tests require trusted Origin on writes.|Keep ordinary settings and stricter config policies distinct.|
|Image/PDF|Existing image success, MIME signature, size limit, provider failure and portrait CAS. New PDF signature rejection and mocked raw upload checks.|Managed PDF serving/recovery requires provider evidence.|
|Shared Cloudinary ID|New project deletion leaves a certificate reference while spy records destroy.|Characterization of current hazard. Change that assertion deliberately when remediation is authorized.|
|Concurrent ordering|Two concurrent HTTP PATCHes in new suite can produce duplicate ranks.|Models are in memory. No assertion of Mongo transaction isolation or forced driver interleaving.|
|Contact notification failure|Existing contact test asserts 201 and emailFailed write after mocked Resend failure.|Delivery retry and real credentials untested.|
|Draft preview|Existing HTTP and controller tests verify reply, no config write, selected knowledge and live cache isolation.|No provider traffic.|
|Wire shape/CRUD|New parameterized tests exercise six methods on seven resources with complete records, arrays, IDs, status and errors; new health test exercises disconnected readiness and liveness.|Real Mongoose timestamps/index enforcement, healthy DB readiness, external clients and browser rendering need later staging.|
|Chat config and messages|Existing tests cover config validators, projection and preview. See supplementary route tests in compatibility.spec.js when present.|Model and HTTP evidence only.|

CI: .github/workflows/backend.yml runs Node 22 npm ci, lint, vitest and non-blocking production npm audit. backend/vitest.config.js discovers test/**/*.spec.js with 15s timeout. npm start, seed, migrate and migrate:fields must not be used as compatibility test setup. The existing migration dry-run unit uses a fake connector and fake collections. No production evidence is inferred from these tests.
