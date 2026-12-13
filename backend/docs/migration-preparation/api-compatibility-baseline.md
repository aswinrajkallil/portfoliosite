# Legacy HTTP contract

Scope: the local working copy identified in the completion report. Paths below are relative to the repository unless stated otherwise. No live requests were used to discover contracts.

## Wire rules

JSON body ceiling is 128 KiB. Success uses bare objects or arrays; records include Mongo _id and persisted fields including timestamps when present. No list pagination envelope. Auth/admin responses are no-store; public content has max-age=60, stale-while-revalidate=300. Errors use {message}; validation adds errors:[{field,message}] with dotted field paths. Malformed JSON/ID or invalid input 400, missing/expired session 401, rejected Origin 403, missing record 404, duplicate key or portrait conflict 409, excessive size 413, unsupported upload 415, limiter 429, unexpected failure 500. Chat handler errors additionally expose reply; limiter responds separately. Preserve status, headers, field names, missing vs empty, and content types.

## Public routes

|Method and path|Input, operation and successful response|Caller|
|---|---|---|
|GET /api/site|No input. Eight parallel Mongoose reads. Fixed Settings and ChatConfig IDs, latest updated profile, five arrays ordered by order then _id. Projects and certificates published only. Returns {settings,profile,projects,certificates,skills,experience,education,chatConfig}; absent profile/settings become {}. ChatConfig only enabled, assistantName, headerSubtitle, inputPlaceholder, greeting, errorMessage, suggestedQuestions.|frontend/src/services/siteApi.js fetchSite → data/SiteContext.jsx SiteProvider; frontend/scripts/prerender.mjs loadSite requires named profile and complete lists.|
|GET /api/profile; GET /api/settings|Most recently updated profile or fixed settings document, each defaults to {}.|Profile consumed through site. Settings directly by admin/lib/adminApi.js getSettings → Settings.jsx and backend/admin/admin.js load.|
|GET /api/projects; GET /api/certificates|Find published:true, sort order,_id ascending, bare array.|No direct HTTP call identified; site supplies UI.|
|GET /api/skills; GET /api/experience; GET /api/education|Find all, same sort/array.|Same aggregate consumer.|
|GET /api/projects/:key; GET /api/certificates/:key|Published project by slug or certificate by Mongo ID; record or 404. Invalid certificate ID can return 400.|No direct frontend HTTP call identified.|
|POST /api/contact|Strict name 1–120, valid email ≤254, message 1–5000, optional website ≤2048. Five/hour. Filled honeypot skips writes. Otherwise create unread message, notify Resend, mark emailFailed if notification fails. 201 {message:"Message received"} even on notification failure.|Components/Contact.jsx sendEmail → services/publicApi.js sendContact.|
|POST /api/chat|Strict {message} or {messages:[{role,content}]}; user/assistant, 1–10 entries, trimmed text 1–500. 50/15 min. Config + enabled portfolio reads on cache miss, OpenRouter call, {reply}; disabled/upstream failure 503.|Components/Chatbot.jsx → publicApi.js sendChat.|
|GET /api/health; GET /health|Liveness 200 {status,service}; readiness uses connection state, 200/503 {status,service,uptime,timestamp}. No query.|siteApi.js warmServer; adminApi.js getDashboardHealth → AdminApp.jsx Shell respectively.|
|GET /; GET /robots.txt; GET /admin/ and assets|Online status JSON; deny-all plain text; static HTML/JS/CSS respectively. No DB.|Backend static browser admin uses its own origin.|

## Session and private routes

Both /api/auth and /api/admin/auth mount routes/auth.js authRoutes. POST /login validates strict email,password (normalized email, password 1–72 characters), reads hash, rotates stored session UUID, signs HS256 for eight hours, returns 200 {email} with HttpOnly session cookie, path /api, configured SameSite, Secure in production. Five failed attempts/15 minutes. GET /me verifies cookie and stored session, returns {email}. POST /logout conditionally unsets matching session, clears cookie and returns 204 empty. React adminApi.js loginSession/getSession/logoutSession and backend/admin/admin.js use /api/auth. No caller of the alias was identified.

All following paths start /api/admin and require a verified cookie and matching Admin record. Unapproved supplied Origin on unsafe methods returns 403. Missing Origin is accepted for ordinary mutations; chat-config writes require it. Every success below is 200 unless specified.

**Generated endpoints.** R expands independently to projects, skills, experience, education, certificates, profile and messages. These 42 method/path pairs are registered by backend/src/routes/content.js.

|Method/path|Input and DB behavior|Response and callers|
|---|---|---|
|GET /R|find all; messages createdAt descending, profile updatedAt descending, others order then _id ascending.|Bare array. adminApi.list → AdminApp Shell (all), ContentManager (six), Messages (inbox); backend admin load.|
|GET /R/:id|findById, missing 404.|Record. adminApi.get wrapper, no screen call identified.|
|POST /R|Strict full schema below; create; invalidate prompt.|201 full record. adminApi.create → ProjectEditor/ContentEditor, backend JSON editor; no inbox create UI.|
|PATCH /R/:id|Strict partial input. Read before, $set, return new document, invalidate. Profile image compare-and-set; missing image URL with ID 400, changed portrait 409.|Full record. adminApi.update → ProjectEditor, ContentEditor, ContentManager.move; static editor. Inbox read uses dedicated action.|
|PUT /R/:id|Full validated input, same $set update, omitted optional fields may survive.|Full record; no screen call identified.|
|DELETE /R/:id|Read then delete, request cleanup for removed images, invalidate.|Deleted record. ContentManager.destroy, Messages.destroy → adminApi.remove; static admin delete.|

**Strict content inputs** in backend/src/models/content.js. Star denotes required full-write input. Date fields accept YYYY-MM-DD or empty; timestamps returned from Mongo can be ISO date-times. Order is an integer. Generic text ≤16000 characters. Lists of tags ≤200. All support IDs on output, not as extra input fields.

|R|Accepted fields|
|---|---|
|projects|title*, slug* (lowercase hyphenated), summary, description, techStack, category, coverImage, gallery (≤100 URL strings or image objects), githubUrl, liveUrl, featured, phase, status (planned/in-progress/completed), published (default true), order, startDate, completionDate|
|certificates|title*, issuer*, description, credentialId, coverImage, verificationUrl, issueDate, expiryDate, skills, order, published (default false)|
|skills|name*, group* (Frontend/Backend/Database/Tools), category, proficiency, iconKey, level (0–100), order|
|experience|company*, title, role, description, startDate, endDate, current, order|
|education|institution*, course*, degree, field, startDate, endDate, description, order|
|profile|name*, title, introduction, about, imageUrl, imagePublicId (portfolio/profile folder pattern), resumeUrl, email, socialLinks (≤100 HTTP/S URLs), location|
|messages|name*, email*, message*, read, emailFailed|

|Other private method/path|Input, persistence and output|Consumer|
|---|---|---|
|PATCH /messages/:id/read|No body required. Set read=true; updated message or 404.|adminApi.markMessageRead → Messages.open; static admin.|
|PATCH /settings|Strict partial heroTitle, heroSubtitle, heroDescription, availability, profileDisplayMode, email, location, socials.{github,linkedin}, resumeUrl, seo.{title,description,ogImage}, footerName, footerTagline, copyrightText, chatbotGreeting, contactTitle, contactDescription, roadmapTitle, roadmapDescription, techStackTitle, connectTitle, technologiesTitle, technologiesDescription. Fixed-ID dotted upsert for nested fields. Full settings. resumeUrl effectively accepts optional text due to spread order.|adminApi.saveSettings → Settings; static editor.|
|POST /uploads|Multipart image; optional purpose=profile. One JPEG/PNG/WebP ≤5 MiB, magic signature and declared MIME. Memory to Cloudinary image, no DB write. 201 {url,publicId}. Missing/wrong field 400, provider 502.|admin/lib/uploadImage.js uploadImage → ContentEditor/ProjectImages; adminApi.uploadSettingsAsset → Settings; static uploader.|
|POST /uploads/resume|Multipart file; PDF MIME + %PDF- signature, ≤5 MiB. Upload raw generated ID, no DB write. Same envelope/statuses.|adminApi.uploadSettingsAsset → Settings.pick.|
|GET /chat-config|Read fixed config, resolve settings greeting/defaults; full admin config.|adminApi.getChatConfig → admin/Chatbot.jsx.|
|PATCH /chat-config|Strict partial config; dotted updates for knowledge/behaviour. Upsert, invalidate; full resolved config.|saveChatConfig, same screen.|
|POST /chat-config/test|{config,message}; complete config, text 1–500. Read enabled facts, invoke provider, no persistence. {reply} or 503.|testChatConfig, same screen.|
|POST /chat-config/reset|No required body. Fixed-ID upsert defaults and invalidate. Full resolved config.|resetChatConfig, same screen.|

Chat config fields: enabled, assistantName, headerSubtitle, inputPlaceholder, greeting, errorMessage, suggestedQuestions (≤6), behaviour.{tone,responseLength,language,customInstructions,refusalMessage}, knowledge.{projects,skills,experience,education,certificates,profile,settings,extraFacts}, model, temperature (0–2), maxTokens (50–1000), historyLimit (1–10). Exact string bounds and enums are in backend/src/models/chatConfig.js. Public callers never receive operational behaviour/model fields.

Implementation anchors: backend/src/app.js createApp; middleware/{auth,http}.js; routes/{auth,content}.js; controllers/{uploads,chat,contact}.js. Frontend paths above are relative to frontend/src unless otherwise qualified. Browser cache, prerender, both admin clients and potential external callers remain compatibility consumers.
