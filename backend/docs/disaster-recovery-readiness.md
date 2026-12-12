# Disaster recovery readiness

|Capability|Evidence|Outstanding release gate|
|---|---|---|
|Logical backup and restore|Phase 7 captured 613,040 bytes and restored 3,314 typed documents across 12 namespaces in the same isolated replica set. SHA-256 matched for documents, IDs, timestamps, options and index specs; app/API checks passed. Fixture capture 69.65 ms and restore 954.66 ms.|Test actual approved backup tooling, encryption, access controls and retention. Quiescent synthetic capture cannot establish an online production recovery point.|
|Independent-host restoration|No cross-host restore executed.|Restore on independent infrastructure with the intended MongoDB version/FCV, credentials, network access and bootstrap order. Verify typed manifests and both API generations.|
|PITR and failover|Real single-node transactions retried and aborted correctly. No multi-member election, oplog replay or PITR recovery demonstrated.|Rehearse loss of primary and recovery to an identified timestamp; check intervening inbox/media/admin writes.|
|Provider bytes|DB holds references and provider identities. Mock lifecycle protections passed.|Prove recovery of original Cloudinary images and raw résumé PDFs in an authorized test account; preserve delivery metadata and shared references.|
|Application versions|Node 22.17.0, locked dependencies and MongoDB 9.0.2 verified locally.|Confirm exact target Node/Mongo/driver/platform versions and backward compatibility of rollback artifact.|
|RTO/RPO|No owner-approved objectives supplied. Fixture timing excludes provisioning, data transfer, provider recovery and approval.|Owner sets tolerable downtime and data loss; measure full restore/replay/verification against both objectives.|

Application rollback may be sufficient for a code-only release with compatible records. There is no proven general reverse migration. A snapshot restoration alone can discard later messages and edits. Require a recovery point plus protected intervening-write replay before separately authorizing database rollback.
