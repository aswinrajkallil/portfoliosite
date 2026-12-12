# Staging validation

**Hosted staging unverified.** No operator-approved nonproduction host, separate database identity, test provider credentials or recipient sink could be established. No remote connection, account creation, billable provisioning or deployment was attempted.

Local evidence came from a fresh single-member MongoDB 9.0.2 replica set on loopback using synthetic records. The probe checked mongod PID, unique replica-set name and fresh dbPath before initiation. Dotenv was isolated, the application received fixture-only configuration, outbound application fetch was disabled and no provider operation was requested. Automatic index and collection initialization were disabled on the Mongoose connection. The projects fixture had only its intrinsic _id_ index. No migration or secondary-index build was run. The prior Phase 7 migration/restore run is separately identified; its results are not counted as fresh Phase 8 migrations.

Nine local assertions passed: duplicate-key transaction abort without partial update, real write-conflict retry (two callback attempts), one committed reorder plus one stale 409, unique dense ranks, simultaneous content update retained, exact eight-key legacy site, equivalent V2 site, both legacy session aliases, and consistent dashboard/inbox counts. Local DB reported 11 active/current server connections at the final sample (includes test/monitoring clients); the driver reported maxPoolSize 100. This is neither a peak nor a production sizing target. Configured connection selection timeout is 10 s; remote timeout/failover behavior is pending. No live target index or migration status was inspected.

### Performance recheck

Node 22.17.0, sequential local requests, one warm-up and 15 timed samples; nearest-rank P95 is the maximum. Phase 7 used restored declared indexes; Phase 8 avoided secondary-index builds. Rows do not measure regression or improvement under identical deployment conditions.

|Operation|Phase 7 median / P95 ms|Phase 8 median / P95 ms|
|---|---:|---:|
|/api/site, local HTTP and JSON|19.10 / 26.75|38.08 / 59.62|
|Dashboard aggregation service|4.90 / 10.63|6.91 / 7.90|
|Unread inbox page 4, 20 rows|3.27 / 4.68|5.72 / 6.85|
|Full published projects service|8.04 / 11.57|11.75 / 13.42|
|Read-only media reconciliation|10.03 / 13.07|16.98 / 20.68|

Fixture: 600 projects (450 published), 120 certificates, 50 each skills/experience/education, 2,400 messages (800 unread), two profiles, one settings record, one admin and 40 managed media identities. MongoDB startup/model loading emitted the existing Mongoose warning about the nested field named collection. No production traffic, durability, concurrency capacity or latency SLO was established.

To verify hosted staging: obtain owner attestation for DB/provider separation, sink mail and prevent external deletes, verify versions/indexes and deploy the reconciled candidate under a separate authorized plan. Exercise real TLS cookie round-trips and Origin checks, run smoke tests, capture metrics and retain redacted results.
