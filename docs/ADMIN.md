# Portfolio administration

Open https://www.aswinraj.dev/admin/aswin and sign in with your admin email and password. The frontend verifies the session with the API after login. The browser sends the HTTP-only session cookie on subsequent admin requests. Use **Sign out** on a shared device.

## First admin

From `backend/`, configure `MONGODB_URI` for the intended database. Supply `ADMIN_EMAIL` and `ADMIN_PASSWORD` through the backend environment. Use at least 12 characters and at most 72 UTF-8 bytes for the password.

- Run `npm run create-admin` to create just the account.
- Alternatively, run `npm run seed` to insert missing portfolio seed content and create the first admin if no admin exists.

After successful creation, remove `ADMIN_PASSWORD` from the shell, backend environment file, or hosting configuration where you supplied it. Keep your sign-in password in your password manager.

## Sections

| Section | Purpose |
| --- | --- |
| Overview | Check API health, collection counts, unread messages, and project publication totals. |
| Projects | Edit roadmap copy, phases, status, dates, links, tags, cover, gallery, publication and display order. |
| Skills | Quick-add or edit skill names, groups, levels, icon keys and order. |
| Experience | Manage employers, roles, descriptions, dates, current positions and order. |
| Education | Manage institutions, courses, degrees, fields of study, dates and order. |
| Certificates | Manage issuers, credentials, dates, verification links, skills, cover images, publication and order. |
| Messages | Search contact submissions, filter unread, open to mark read, reply through your mail client, or delete. |
| Profile | Edit the first profile record, or create one if none exists. Includes biography, contact details, location and links. |
| Settings | Edit public hero and section copy, availability, social links, résumé PDF, footer, chat greeting and SEO. |

Use the Move up/down controls for keyboard reordering. Save settings with the sticky save bar. Changes on the live site can take about a minute to appear because public data is cached.

## Existing database

Back up the target database and check the database name in the backend configuration. From `backend/`, preview both migrations and review their counts before applying them in the same order.

~~~sh
npm run migrate:fields -- --dry-run
npm run migrate -- --dry-run
npm run migrate:fields
npm run migrate
~~~

The first migration handles legacy field names and date types. The second fills missing content fields. Run the seed separately if you also want to insert missing records.

## Hosting and environment

Use `backend/` as the Render service root and configure `api.aswinraj.dev` as its HTTPS custom domain. Set these production values:

~~~dotenv
NODE_ENV=production
APP_URL=https://api.aswinraj.dev
FRONTEND_ORIGINS=https://aswinraj.dev,https://www.aswinraj.dev
COOKIE_SAME_SITE=lax
~~~

Supply the remaining backend variables in Render's environment:

| Variables | Used for |
| --- | --- |
| `MONGODB_URI`, `JWT_SECRET` | Database connection and session signing. Use a JWT secret of at least 32 characters. |
| `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | Chatbot responses. |
| `RESEND_API_KEY`, `CONTACT_FROM`, `CONTACT_TO` | Contact email notifications. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image and résumé uploads. |

Render supplies the listening port via `PORT`. Use `npm start` to launch the API.

Use `frontend/` as the Vercel project root, `npm run build` as the build command, and `dist` as the output directory. Connect `aswinraj.dev` and configure `VITE_API_URL=https://api.aswinraj.dev` before building. Vite embeds that public URL at build time. Keep backend credentials on Render.

Admin login does not work on Vercel preview URLs with this configuration. Use the production frontend domain for deployed admin access. If an uploaded résumé PDF does not open, check Cloudinary's PDF delivery setting and confirm that the saved URL opens directly.

### Search indexing and public content updates

Vercel builds the homepage, sharing metadata, structured data, and sitemap from the public `/api/site` response. Trigger a new frontend deployment after publishing, renaming, or unpublishing content so the HTML served without JavaScript stays current. The interactive site still refreshes from the API. A production build needs network access to the configured public API. For an offline build, set `PUBLIC_SITE_SNAPSHOT` to the local path of a recent export of that public endpoint.

Add both `aswinraj.dev` and `www.aswinraj.dev` to the frontend Vercel project and verify DNS and TLS for both. Vercel provides the HTTP-to-HTTPS redirect. Vercel manages the primary-domain redirect. Avoid adding an opposing host redirect in the project config. For Google Search Console, verify the domain through DNS or put the URL-prefix verification meta tag at the marked location in `frontend/index.html`. Submit `https://aswinraj.dev/sitemap.xml` after deployment.
