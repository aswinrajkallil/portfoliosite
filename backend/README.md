# Portfolio backend and admin

Use Node 22 and run the following commands inside backend/. Copy .env.example to .env, set the values below, then run:

    npm install
    npm run seed
    npm start

Open http://localhost:5000/admin/ to manage records. The admin interface is served by Express. Use the record editor for structured fields, the inbox to mark messages read, and the upload form to obtain a Cloudinary URL and publicId for coverImage or gallery. Public React pages continue to use their existing content and EmailJS integration.

## Configuration

Use a MongoDB database user with read/write access to the portfolio database. In Atlas allow the backend outbound IPs. Set JWT_SECRET to a random secret of at least 32 characters. For example, generate one with node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))". Use ADMIN_EMAIL and ADMIN_PASSWORD for initial seeding. The seed creates an account only if none exists. It inserts the seven supplied projects by slug and preserves existing records. Remove the bootstrap password from the service environment afterwards. Katha, WoofTale and Clinic await owner-supplied information.

APP_URL is the public backend origin. FRONTEND_ORIGINS is a comma-separated list of exact browser origins. Production uses HTTPS cookies. The same-origin dashboard works with COOKIE_SAME_SITE=lax. Supply valid OpenRouter and Cloudinary credentials. For Resend, set CONTACT_FROM to an authorized sender and CONTACT_TO to the owner's inbox. A failed notification returns 502 after the message is saved. Check the inbox before resubmitting.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /api/health | Process liveness without a database query |
| GET | /health | Database connection readiness |
| GET | /api/projects, /api/projects/:slug | Published project list and detail |
| GET | /api/skills, /api/experience, /api/education, /api/settings | Public portfolio content |
| POST | /api/contact | Submit name, email, message, and optional empty website honeypot. Five per IP per hour |
| POST | /api/chat | Send up to ten user/assistant messages of up to 500 characters each. Legacy single-message requests also work. Returns reply |
| POST | /api/auth/login, /api/auth/logout | Start or end a cookie session. Login permits five attempts per IP per fifteen minutes |
| GET | /api/auth/me | Current admin email |
| GET, POST | /api/admin/{projects,skills,experience,education} | List or create records |
| GET, PATCH, PUT, DELETE | /api/admin/{collection}/:id | Inspect, update or delete a record |
| GET | /api/admin/messages | Review submissions |
| PATCH, DELETE | /api/admin/messages/:id/read, /api/admin/messages/:id | Mark read or delete respectively |
| PATCH | /api/admin/settings | Update singleton settings |
| POST | /api/admin/uploads | Multipart field image, JPEG/PNG/WebP, up to 5 MiB |

Admin requests use the session cookie. Use credentials: include for cross-origin browser clients. The dashboard handles signing in and out. API failures include message and optionally errors. Chat errors also include reply.

## Verification

Run npm run lint and npm test. Tests use Vitest, Supertest and a dedicated temporary MongoDB database. Set TEST_MONGODB_URI to a MongoDB deployment where the test user can create and drop databases. Resend delivery is mocked. Verify Cloudinary upload, live email delivery and OpenRouter credentials separately in staging.

## Render

Create a Node web service from this repository with backend as its root directory. Use npm install for the first build until the updated package-lock.json has been generated and committed, then use npm ci. Set npm start as the start command and /health as the readiness path. Set NODE_ENV=production, APP_URL to the backend HTTPS origin and the remaining production values from .env.example. Run npm run seed once against the target database. No frontend build is required for /admin/.

The server trusts one reverse proxy hop. Deploy behind a proxy that overwrites forwarded client addresses and restrict direct access to the origin. Rate limits and the five-minute chatbot cache are per process. For multiple instances use a shared rate-limit store. SIGTERM and SIGINT stop new connections and close MongoDB after in-flight HTTP requests drain. Configure an uptime monitor against GET /api/health using an interval supported by the hosting and monitoring plans.
