# Media registry

MediaAsset is private to the backend. A unique compound index covers account, resource type, delivery type and public ID. Image and raw assets with similar names are distinct. New uploads reserve a random provider name under the existing portfolio folder before a provider call. Once confirmed, the registry records secure delivery URL, provider asset ID, format, dimensions and bytes when supplied. Unchanged historical content requires no backfill or URL rewrite.

Upload status tracks initiated, confirmed or uncertain provider outcome. Lifecycle state tracks pending, attached, shared, orphaned or unknown reference evidence. A pending upload has never had a confirmed attachment. Attached means one distinct collection/record owner; shared means multiple owners. Duplicate gallery slots in one record remain separate reference paths. Orphaned requires a formerly attached registry row, no current hits and complete unambiguous inspection. Unknown or a hold blocks deletion review. Deletion_pending and deleted exist only in the offline job rehearsal.

The registry keeps reference occurrence paths, actor-linked history, last persisted verification, first orphan time, ever-attached flag and optimistic revision. Verification timestamps update when materialized evidence changes or on first verification. A read-only scan does not advance stored timestamps. A fresh review always scans again.

MediaEvent stores internal actor ID, asset ID, action, outcome and timestamp. The sparse unique key deduplicates dry-run results. Event records contain no credentials, uploaded file bytes or inbox contents. MongoDB and provider writes have separate failure modes. Verify actual indexes on an authorized restored deployment before rollout; no database was initialized in this phase.
