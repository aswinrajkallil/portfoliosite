# Portfolio backend

Express 5 REST API for the portfolio and its admin panel. It requires Node.js 22 or newer, MongoDB, and the environment values described below.

## Local setup

From `backend/`, configure `.env` with a development or test MongoDB database before running a migration or seed. The example URI uses the `portfolio_dev` database.

From `backend/`:

```sh
cp .env.example .env
npm ci
npm run migrate -- --dry-run
npm run migrate
npm run seed
npm start
```

Open `http://localhost:5000/admin/`. The seed uses `$setOnInsert`; running it again does not overwrite existing projects, skills, content, profile, settings, or admin credentials. Initial admin creation uses `ADMIN_EMAIL` and `ADMIN_PASSWORD` only when there is no admin record. The project and settings seed copy is kept in `src/seed/`; the seed includes the 11 roadmap projects plus the three older unpublished records.

Review the migration dry-run counts before applying it. `npm run migrate` fills only missing roadmap project `phase`/`status` values and missing new settings copy fields on existing documents; it does not overwrite populated values. `npm run migrate:fields` runs the older alias/date migration. Both migration commands connect to the configured database, so confirm `MONGODB_URI` points to a development or test database before running either. Dates are stored as BSON dates and returned as ISO 8601 strings.

## Environment

Copy `.env.example` to `.env`. Set `MONGODB_URI`, `JWT_SECRET` (at least 32 characters), `FRONTEND_ORIGINS`, `APP_URL`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`. Use a MongoDB user limited to the portfolio database. The test suite uses its in-memory MongoDB by default; `TEST_MONGODB_URI` is an optional override.

Production also requires `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `RESEND_API_KEY`, `CONTACT_FROM`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`. Startup errors list missing variable names without printing their values. `APP_URL` is compared as an origin, so a trailing slash is accepted. Production cookies require HTTPS. `COOKIE_SAME_SITE` accepts `strict`, `lax`, or `none` (`none` is allowed only in production).

The server trusts one reverse proxy hop. The proxy must replace forwarded client addresses, and direct access to the app should be restricted. Rate limits and the five-minute chatbot cache are per process.

## Public endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/` | Returns `{ "status": "online" }` |
| GET | `/api/health` | Process liveness |
| GET | `/health` | MongoDB readiness |
| GET | `/api/projects` | Published projects, ordered by `order` |
| GET | `/api/projects/:slug` | Published project detail |
| GET | `/api/certificates` | Published certificates |
| GET | `/api/certificates/:key` | Published certificate by MongoDB ID |
| GET | `/api/skills`, `/api/experience`, `/api/education` | Portfolio records |
| GET | `/api/profile` | Most recently updated profile record, or `{}` |
| GET | `/api/settings` | Singleton site settings, or `{}` |
| POST | `/api/chat` | Buddhi chat; accepts up to 10 messages of 500 characters each, or the legacy single `message` field |
| POST | `/api/contact` | Saves a contact message and sends an email notification |

Successful public GET responses use `Cache-Control: public, max-age=60, stale-while-revalidate=300`. Public projects and certificates exclude unpublished records. Contact submissions are limited to five per IP per hour; chat is limited to 50 per IP per 15 minutes. The JSON request body limit is 128 KiB.

Contact returns `201` once the message is saved, even if Resend fails. The saved inbox record then has `emailFailed: true`; check the inbox before asking the sender to try again.

## Admin endpoints

The admin panel uses an `httpOnly` session cookie backed by an HS256 JWT and a server-side session value that supports revocation. Login permits five failed attempts per IP per 15 minutes; successful requests do not use the attempt budget. Admin and auth API responses use `Cache-Control: no-store`. Write requests with an `Origin` header must match `FRONTEND_ORIGINS` or the normalized `APP_URL` origin.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/login`, `/api/auth/logout` | Start or revoke a session |
| GET | `/api/auth/me` | Current admin identity |
| GET, POST | `/api/admin/{projects,certificates,skills,experience,education,profile,messages}` | List or create records |
| GET, PATCH, PUT, DELETE | `/api/admin/{collection}/:id` | Read, partially update, fully replace, or delete a record |
| PATCH | `/api/admin/messages/:id/read` | Mark an inbox message read |
| GET | `/api/admin/chat-config` | Read effective Buddhi settings |
| PATCH | `/api/admin/chat-config` | Update selected fields, including individual behaviour and knowledge fields |
| POST | `/api/admin/chat-config/test` | Preview a complete draft with `{ config, message }`. Returns `{ reply }` without saving |
| POST | `/api/admin/chat-config/reset` | Restore built-in defaults and invalidate the prompt cache |
| GET | `/api/admin/settings` | Read settings |
| PATCH | `/api/admin/settings` | Partially update singleton settings |
| POST | `/api/admin/uploads` | Upload one JPEG, PNG, or WebP image (5 MiB maximum) |

`PUT` validates a complete record; use `PATCH` for partial updates. Project records use `techStack`, `summary`, `coverImage`, `status`, and `order`. `coverImage` is an object with `url` and an optional Cloudinary `publicId`. Legacy fields are copied by the migration and are no longer written.

Deleting a project or certificate, or replacing/removing one of its Cloudinary images, attempts to delete the old asset. Cleanup errors are logged and do not undo a database deletion.

Uploads are checked against image magic bytes before being sent to Cloudinary. Chat, contact, upload, and server errors are returned with generic client messages; server logs contain request method, path, status, duration, and sanitized error details, never request bodies, cookies, tokens, or API keys.

## Seed and migration

Seed files are in `src/seed/`. The project seed follows the frontend roadmap order and text. The older Katha, WoofTale, and Clinic records remain unpublished and contain no descriptions. Skills follow the order in `TechStack.jsx`; the separate animated icon list in `Snake.jsx` stays in the frontend.

```sh
npm run migrate -- --dry-run
npm run migrate
npm run seed
```

`npm run migrate -- --dry-run` prints counts for missing roadmap `phase`/`status` and new settings fields. `npm run migrate` fills those values only when the field is absent. Neither command seeds missing documents. `npm run migrate:fields -- --dry-run` previews the older alias/date/admin-field migration; `npm run migrate:fields` applies it. These commands leave source fields intact. Do not run a migration until the dry-run counts have been reviewed and a database backup exists.

## Tests and checks

```sh
npm run lint
npm test
npm audit --omit=dev
```

Tests use `mongodb-memory-server`; set `TEST_MONGODB_URI` to use a separate MongoDB service instead. Email and Cloudinary calls are mocked in tests. Verify real delivery and OpenRouter/Cloudinary credentials in staging.

## Deployment

For Render or another Node host, set `backend/` as the service root, use `npm ci` for installation, `npm start` to run, and `/health` as the readiness path. Set `NODE_ENV=production`, `APP_URL` to the backend HTTPS origin, and the production environment values listed above. Run the migration and seed once against the target database. Graceful SIGINT/SIGTERM shutdown closes the HTTP server and MongoDB connection after requests drain.

Portfolio contact notifications use the address in `shared/portfolio.mjs`. Configure `CONTACT_FROM` as a verified Resend sender and provision the destination mailbox or forwarding alias.
