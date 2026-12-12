# Real transaction evidence

MongoDB 9.0.2, WiredTiger, one loopback replica-set member. A Mongoose transaction read a document, an independent writer incremented it, and the original transaction attempted its own increment. The driver ran the transaction body 2 times. The final counter was two, with both writes retained.

Two concurrent calls to the actual Phase 3/6 replaceOrder service used one revision and the same reversed 50-skill permutation. One committed, the other returned status 409; every resulting rank equaled its position 0–49 and every ID matched the winning order. A subsequent reorder ran concurrently with a skill name update. Both the requested order and the name survived. The HTTP suites separately assert the V2 conflict envelope, invalid permutations and legacy PATCH behavior.

A transaction performed a successful partial update and then an insert conflicting with an existing _id. MongoDB returned code 11000; the earlier update was absent afterward. An attempted unique index on deliberately duplicated values failed separately and left the original records readable.

No multi-node failover, election, network partition or production topology was tested. Individual legacy rank writes can still create duplicate ranks, and a concurrent insert can change collection membership outside the batch protocol.
