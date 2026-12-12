# Logical BSON snapshot and restore

A quiescent fixture database, fixture_source, was captured to a local BSON file and restored into a previously empty fixture_restored database on the isolated replica set. The harness uses sorted namespaces and IDs, collection options, index specs and complete documents. The archive contained 613040 bytes. Capture including serialization and disk write took 69.65 ms. Disk read, collection creation, document inserts and index recreation took 954.66 ms. Verification time is outside the restore measurement.

|Collection|Restored documents|
|---|---:|
|admins|1|
|certificates|120|
|chatconfigs|0|
|educations|50|
|experiences|50|
|mediaassets|40|
|mediaevents|0|
|messages|2400|
|profiles|2|
|projects|600|
|sitesettings|1|
|skills|50|

SHA-256 of the archive and independently recaptured restored namespace contents matched: `1949c9702648dcc1d2aa3c0cda4c54829cc520e5beca9346419c2bb9665e17ac`. For these fixture BSON types this verifies per-document IDs, field values/types, dates, missing fields, timestamps, media occurrence shapes, synthetic inbox state, collection options and index definitions. The source used after forking the checkpoint continued independently; restore did not overwrite the source.

Application checks on the restored database verified the legacy eight-key site against its pre-migration baseline, equivalent V2 data, cookie aliases, dashboard totals and unread count. After baseline measurements the harness exercised another 107 HTTP operations on restored synthetic records. An illustrative post-checkpoint message journal was replayed twice with one resulting ID.

mongod and mongosh were present. mongodump and mongorestore were unavailable. This was a real application-level BSON restore between databases, not a test of Database Tools, full cluster metadata, auth users, UUID preservation, oplog/PITR, encryption-key recovery, Cloudinary originals or disaster recovery on a second host. The harness is limited to small synthetic datasets and is unsuitable as a production backup tool. Retain the Phase 2 provider-consistent snapshot and independent recovery gates.
