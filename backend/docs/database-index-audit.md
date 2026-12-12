# Index audit

Names are the actual Mongoose collection names observed on the fixture replica set. Source anchors: services/publicContent.js, adminStats.js, ordering.js, mediaReferences.js, mediaLifecycle.js; middleware/auth.js; routes/media.js and v2.js. No schema or production index changed.

|Collection|Keys in order|Query supported|Unique?|Disposition and risk|
|---|---|---|---|---|
|projects|slug:1|Published project detail and seed lookup|Existing unique|Fixture duplicate groups 0. Preserve; check live missing/null and collation before rebuild.|
|projects|published:1, order:1, _id:1|Published page sorted by order then ID|No|Tested candidate; existing published,order index lacks tie-break. Measure write cost before consolidation.|
|certificates|published:1, order:1, _id:1|Same published list; detail by _id already indexed|No|Analogous candidate; not separately benchmarked. No global uniqueness on issuer credentials.|
|projects, certificates, skills, experiences, educations|order:1, _id:1|Full admin list and complete ordering snapshot; unfiltered public lists|No|Consider only for sufficiently large collections. Unique rank would conflict with legacy independent PATCHes and legitimate transitional ties. Full permutations still touch every record.|
|profiles|updatedAt:-1|Current public profile and admin list|No|Only two fixture profiles; defer. Tied dates and historical IDs are unresolved business cases.|
|sitesettings, chatconfigs|_id:1|Fixed singleton reads and updates|Existing unique|No further index.|
|admins|email:1; _id:1|Email login; session lookup by _id plus session|Existing unique on each|Single-admin fixture had no duplicate emails. _id narrows session check to one row. No standalone session index indicated.|
|messages|createdAt:-1, _id:-1|Inbox stable sort and offset|No|Tested on page 4 unread; improves sort, still examines skipped/nonmatching records.|
|messages|read:1, createdAt:-1, _id:-1|Potential exact boolean read-state list/count|No|Deferred. Current unread uses $ne:true and includes missing/null. Literal case-insensitive sender prefix search needs its own measurement; do not assume this index serves it.|
|mediaassets|account:1, resourceType:1, deliveryType:1, publicId:1; url:1|Managed identity and URL matching|Existing compound unique; URL nonunique|0 duplicate identity groups in fixture. Never make URL globally unique; historic URLs and types need review.|
|mediaassets|state:1, _id:1|Management list filtered by state and ordered by ID; counts|No|Candidate for larger registries. Review uses OR across hold/state/uploadStatus, so this index alone may not serve review count.|
|mediaevents|assetId:1, at:-1, _id:-1|Paged administrative history|No|Candidate replacing or supplementing existing assetId index; fixture initially had no events. No measured speed claim.|
|mediaevents|key:1|Idempotent review audit upsert|Existing sparse unique|0 duplicate groups on empty initial event fixture. Later mocked/rehearsed replay tests address behavior; production uniqueness remains unverified.|

Dashboard project grouping and total counts need collection-wide evidence. Cross-collection media reconciliation intentionally inspects all references, including drafts. A per-publication filter or URL-only index cannot supply comprehensive ownership evidence. No unique index is proposed for names, ranks or certificate titles. A disposable duplicate-key fixture proved that a failed unique build retained both documents and only the original _id index.

### Execution statistics

|Query (20 results)|Existing plan|Fixture candidate plan|
|---|---|---|
|Published projects|450 keys, 450 documents, blocking SORT|20 keys, 20 documents, LIMIT/FETCH/IXSCAN|
|Unread inbox, skip 60|0 keys, 2400 documents, COLLSCAN/SORT|240 keys, 240 documents, IXSCAN/FETCH, no blocking sort|

Only the two measured candidate indexes were created, both on the disposable source fixture. The restored baseline used the original indexes. Explain the same queries on an authorized representative snapshot before recommending rollout.
