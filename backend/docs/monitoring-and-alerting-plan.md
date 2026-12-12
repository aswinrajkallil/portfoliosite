# Monitoring checklist

Use the target's existing facilities after approval. No collector, alert subscription or paid service was installed.

|Signal|Available source|Action or alert|
|---|---|---|
|Process vs DB readiness|/api/health returns liveness; /health reflects Mongoose connection state.|Poll both independently; investigate sustained readiness 503 with liveness 200 as DB connectivity. Liveness failure is an application/process incident.|
|Errors and latency|Structured HTTP method, path, status and duration; sanitized error logs.|Compare 5xx counts/rates and latency distribution by normalized route to approved staging baseline. Avoid using raw dynamic paths as metric dimensions.|
|Auth and limits|HTTP 401/403/429 and rate-limit headers.|Watch sustained increases relative to normal admin traffic; check cookie mode, origin, proxy hops and process-local counters.|
|Media|Admin dashboard pending/review counts, reconciliation report, lifecycle audit and refresh failure logs.|Alert on growth across observations, aged pending reservations, repeated reconciliation failures and failed registration. Investigate under admin authorization without sending raw inventories externally.|
|Ordering|409 responses and request durations on batch ordering.|Measure conflict rate separately from 5xx. Investigate repeated stale revisions, unsupported transactions and retry latency.|
|DB health and queries|Readiness and driver/server stats when authorized. Query plans measured in Phase 7.|Collect pool current/in-use/wait if available, selection timeouts, replication lag and slow-query shapes. App does not export pool/lag/slow-query metrics; enable through approved database monitoring.|
|Notifications and chat|Provider failure logs; stored emailFailed status; chat 503.|Track failures and recovery without logging recipient, message, history or prompt. Keep business acknowledgment distinct from notification delivery.|

During a release, capture a pre-change baseline, poll health continuously and observe at least one complete normal admin/public workflow. Owner approves duration and thresholds against real traffic before rollout. Never log cookies, Authorization, dotenv, DB URI, provider secrets or payloads. Existing string redaction is a safeguard, not proof that every nested custom log field is safe.
