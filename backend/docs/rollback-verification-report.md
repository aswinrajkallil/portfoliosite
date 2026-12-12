# Rollback and recovery

|Failure|Injection or observation|Recovery and evidence|
|---|---|---|
|Partial nontransactional migration|Injected stop after MongoDB committed the first alias update|Source retained partial data. Rerun converged; independent restored checkpoint retained the original. Going back to the original state needs a snapshot or a verified before-image journal.|
|Unparseable historical date|Invalid project date and historical profile date|Both raw strings were reported; legacy date conversion preserved failed input. Quarantine needs owner review. Some ambiguous strings remain parseable by MongoDB and require preflight.|
|Duplicate key inside transaction|Insert existing _id after an earlier update|Real code 11000, transaction aborted, no partial update.|
|Unique index build with duplicates|Two documents intentionally shared one value|Build rejected; both documents and original _id index survived. No deduplication attempted.|
|Concurrent write conflict|Independent increment after transaction snapshot|Driver retried; both increments survived. Replayed stale reorder separately returned 409.|
|Incorrect canonical output|Personal name substituted hypothetically for intentional hero brand|Before-view detected disagreement; canonical projection remained offline and restored site matched original. No reverse migration required.|
|Late write after checkpoint|Synthetic journal entry replayed twice|Stable-ID upsert yielded one inbox record. This is a fixture mechanism. No production-wide change capture or guaranteed replay of intervening writes exists.|

For future cutover, freeze or capture writes before the recovery point, keep source and target accessible under independent credentials, validate source revision before each batch, and compare restored typed manifests before redirecting reads. The real alias/date CLI has no reverse migration. Manual conflicts, external assets and multi-writer cutover require separate approval and validation.
