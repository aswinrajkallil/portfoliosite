# Dry-run framework v1

From backend/, run `node scripts/inspectIdentitySnapshot.js path/to/approved-fixture.json`. Use synthetic or expressly approved non-production data. No URI, database connector, write mode or provider client is needed. The input is local JSON. Run the function directly for JS Date fixtures. Protect any use of --private-details; it includes original identity values. Do not send that output to shared logs.

Input example:

```json
{"activeProfileId":"p2","profiles":[{"_id":"p1","name":"Earlier"},{"_id":"p2","name":"Current"}],"settings":[{"_id":"000000000000000000000002","heroTitle":"Brand"}],"renderedSeo":{"title":"Build fixture"}}
```

The plan records version, mode, collection-qualified old/proposed IDs, original legacy projection, canonical candidates, comparable projected wire values, presence-sensitive changes, conflicts and quarantined dates. Multiple profiles require the observed active ID. Duplicate/missing IDs fail validation. Preserve snapshot order, BSON types and immutable source archive outside the public report. Use normalized string IDs for this comparison; a JSON fixture is insufficient as a BSON backup.

Re-running the same snapshot yields the same plan. A future executor would need separately authorized versioned decisions, source revision preconditions, committed batches and a write journal. No executor is provided. Rollback in a later phase requires the original archive plus intervening writes, including messages; the public projection alone cannot restore data. Apply the Phase 2 restore checklist before considering cutover.
