# Inbox list

GET /api/v2/admin/messages uses a bounded skip/limit and parallel filtered count. Default newest sorts createdAt descending, then _id descending. Oldest reverses both. read=true matches true; read=false includes historical missing/null read flags under the existing unread UI convention. Search is a case-insensitive literal prefix of sender name, capped at 80 trimmed characters; regular expression metacharacters are escaped. Email and message-body search are intentionally outside this endpoint's scope.

Example: GET /api/v2/admin/messages?page=2&limit=10&read=false&sort=oldest. The database projection includes only _id, name, createdAt, read and emailFailed. The response contains data and pagination {page,limit,total,totalPages}; empty sets have totalPages:0. The stable tie-breaker orders equal timestamps consistently, but insertions between requests can move records across offset pages.

Authentication, Origin handling and private no-store caching apply. The route performs no message writes. Candidate indexes for staging: {createdAt:-1,_id:-1} and {read:1,createdAt:-1,_id:-1}. Evaluate actual unread distribution, $ne selectivity, skip depths and collation before adding either. Case-insensitive prefix search may scan. For a larger inbox evaluate cursor pagination as a separate contract.
