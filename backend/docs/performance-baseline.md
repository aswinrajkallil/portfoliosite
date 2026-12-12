# Synthetic local performance baseline

MongoDB 9.0.2, single-node replica set, Node v22.17.0, Windows loopback. Timings below were taken against the restored original indexes. Each operation ran once as warm-up followed by 15 sequential samples measured with performance.now(). Nearest-rank P95 is therefore the maximum sample. These are low-load measurements, not capacity estimates.

|Operation|Scope|Median ms|P95 ms|
|---|---|---:|---:|
|site|Supertest HTTP GET /api/site, full JSON and eight Mongo reads|19.10|26.75|
|dashboard|Actual dashboard service; group plus counts|4.90|10.63|
|inbox|Actual unread inbox service, page 4, limit 20, newest|3.27|4.68|
|publishedProjects|Actual unpaginated public service; 450 published projects|8.04|11.57|
|reconciliation|Actual read-only registry/reference scan and in-memory comparison|10.03|13.07|

Fixture sizes: 600 projects, 120 certificates, 50 each skills/experience/education, 2400 inbox messages (800 unread), 2 profiles, 1 settings, 1 admin, 40 managed assets, and no initial chat config or media events. Project covers and one-element galleries reuse 40 synthetic identities; certificates also share them. All inbox timestamps tie, exercising the _id tie-breaker. Tests used synthetic content and no Cloudinary traffic.

The site timing includes HTTP serialization; the other timings measure invoked service functions plus actual MongoDB I/O. Comparing these rows as implementation speedups would be misleading. Index audit reports separate before/after explain evidence. Production distribution, network round trips, concurrent load, cache behavior and tail latency remain staging measurements.
