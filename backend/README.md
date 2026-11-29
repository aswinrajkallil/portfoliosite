# Portfolio backend setup

Use Node 22 and run backend commands from the backend directory. Run npm install to install the dependencies and update the lockfile. Copy .env.example to .env. Generate a random JWT secret with node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))". Keep secrets out of Git.

## MongoDB and local startup

For Atlas, create a database user with read/write permission for the portfolio database, allow the backend outbound IP addresses under Network Access, and set MONGODB_URI to the application connection string including the database name. For local development the example uses a local MongoDB service. Set OPENROUTER_API_KEY and APP_URL. Supply ADMIN_EMAIL and ADMIN_PASSWORD for npm run create-admin, then remove the password from the environment. Run npm start. Startup connects to MongoDB, creates indexes, and seeds the original Jarvis instructions only when the configuration record is missing.

## Testing

Run npm test with a local MongoDB service, or set TEST_MONGODB_URI to a dedicated test server. Tests create and remove a randomly named database. The test user must have permission for these databases. GET /health reports readiness. Admin mutations require the X-Admin-Request header with value 1. Browser clients must send credentials. APP_URL should match the backend origin.

## Render and monitoring

Create a Node web service with backend as its root directory. Use npm install as the build command pending dependency lockfile regeneration, and npm start as the start command. Set NODE_ENV to production, enter the database connection string, JWT secret, OpenRouter key, backend HTTPS origin and allowed frontend origins in Render environment settings. Configure /health as the health check. Create the admin separately with the creation script. Use an HTTP monitor in UptimeRobot targeting the deployed HTTPS /health URL. Choose an interval supported by your plan. A monitor does not guarantee that a free instance stays active.
