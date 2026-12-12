# Backend after Phases 1–8

Node ESM/Express composes crawler headers, request logging, Helmet, credentialed CORS, JSON limits, validation, authentication boundaries and error handling. Mongoose models persist portfolio content, messages, admins, chat config, settings, media assets and audit events. The React and backend-hosted admins remain valid legacy consumers; frontend implementation is independently owned.

Legacy public routes return raw arrays/objects and /api/site composes eight public keys. V2 wraps single resources and paginates lists, shares services, and adds aggregate dashboard, bounded inbox, batch ordering and media policy/reviews. The old health endpoints separately report liveness/readiness. Legacy contact persists first and attempts email; chatbot loads selected public facts and calls a completion provider. No deprecation or forced frontend switchover.

Auth uses bcrypt login, rotating persisted session identity, signed HS256 JWT and HttpOnly /api cookie. All admin APIs require a live database-backed session; approved origins, cache policy, cookie settings and limiters constrain browser access. A new login invalidates the previous session for that administrator.

Public identity uses allowlists. Historical profiles remain a collection; latest-updated profile and fixed settings remain separate. Phase 4 canonical ownership and dry-run planning preserve deliberate hero/footer overrides and quarantine invalid dates. SEO settings are stored and projected; the frontend prerender controls emitted metadata. No production merge or canonical cutover.

Managed uploads reserve account/type/public identity before provider upload. Content saves validate new managed pairs, maintain URL-only compatibility and trigger best-effort reference reconciliation. Holds and retention are enforced during fresh deletion review. Unknown external usage, partial DB/provider failures and historical references require operator review. Provider deletion execution is absent.

Content mutations invalidate process-local chat cache with generation protection against stale in-flight fills. Public Cache-Control, browser snapshots and generated pages have separate lifetimes. Multi-instance invalidation and rate budgets need deployment-level verification. Ordering uses expected revision, full permutation, transactions and dense ranks across stable membership. Legacy independent PATCHes and concurrent inserts are outside that guarantee.

Existing migration scripts, offline shadow planner and synthetic replica-set harness have distinct privileges and behavior. The Phase 7 evidence establishes fixture idempotency, logical BSON restoration and real transaction retries. It does not establish production-wide audit journaling, reversible migrations, PITR or full disaster recovery. Monitoring currently comes from health endpoints, request/error logs, dashboard counts and media audits. There is no installed metrics service in this release validation.
