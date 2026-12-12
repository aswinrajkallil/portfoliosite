# Deletion safeguards

Production-facing deletion management supports review only. There is no provider destroy adapter, execution switch, DELETE route or production deletion worker. Changing a retention variable cannot enable deletion. Durable review results are keyed by asset, registry revision, actor and decision. Every request recomputes the evidence even when its audit key exists.

Eligibility requires confirmed managed identity, a previously attached asset now registered as orphaned, a fresh complete scan with zero references, no ambiguity, no hold, stable registry revision and sufficient time since orphanedAt. MEDIA_RETENTION_DAYS defaults to 30 and must be finite and at least one. Unverified metadata, duplicate identities, unresolved references, failed collection reads, unknown/pending/shared states or changed registry rows all fail closed. Stale pending uploads are a review queue only.

The isolated deletion rehearsal uses an in-memory provider set. It simulates deletion_pending, rechecks after a late attachment opportunity, records rejection or deleted and makes replay of a completed job idempotent. No SDK deletion call occurs, even in tests. The rehearsal has no route and cannot accept a real provider adapter.

A DB scan alone cannot lock out future legacy writes, prove nobody uses a historical URL externally, or prove Cloudinary recoverability. A separately authorized execution phase needs a durable worker, attachment fencing during deletion, enterprise-wide reference coverage where applicable, verified backups and a final provider identity/version check. Review output is never an executable authorization.
