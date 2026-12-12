# Sanitized environment and isolation checklist

Local audit inspected key presence without displaying values. All 12 required names below were nonblank in the local backend dotenv file; the JWT length check passed. The file is Git-ignored and untracked by Git. The release exports excluded it. No explicitly approved hosted staging target or dedicated backend staging dotenv file was supplied. Local presence does not verify ownership, validity, scope, rotation, remote presence or separation of staging and production secrets.

|Configuration|What to verify before staging|
|---|---|
|MONGODB_URI|Dedicated staging DB/identity and confirmed replica set, TLS and restricted network access. Never reuse the production URI. Production startup checks presence; connection selects a server with a 10 s timeout and initializes registered models. Model initialization can create indexes: check existing definitions, privileges and approved index policy before startup.|
|JWT_SECRET|Environment-specific high-entropy secret; minimum 32 characters. Rotation invalidates signed sessions. Store in target secret manager.|
|NODE_ENV, COOKIE_SAME_SITE|Production mode sets Secure; always HttpOnly, path /api, eight-hour cookie/JWT. Check frontend/API site relationship and test browser cookies through TLS. None requires production mode. Do not weaken cookies to pass a localhost test.|
|FRONTEND_ORIGINS, APP_URL|Exact approved origin list for credentialed CORS; APP_URL also used for trusted same-origin static admin and provider attribution. Validate actual reverse proxy hop count (application trusts one).|
|CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET|Dedicated test account or scope and test-only folder; verify independent credentials without printing them. Provider deletion execution is absent; keep disabled.|
|RESEND_API_KEY, CONTACT_FROM, CONTACT_TO|Dedicated test credentials and recipient sink; enforce no mail delivery to real users. Contact persists first and then invokes provider.|
|OPENROUTER_API_KEY, OPENROUTER_MODEL|Isolated credentials, approved model and spending limit or provider double; no live completions during validation.|
|PORT and host|server.listen uses configured port or its default, no explicit host binding. Restrict exposure at deployment layer; verify TLS termination and forwarded client address.|
|MEDIA_RETENTION_DAYS|Default 30; invalid or sub-day setting blocks eligibility. A retention change cannot enable deletion.|
|Provisioning and logs|ADMIN_EMAIL/ADMIN_PASSWORD are one-off provisioning inputs. Audit without invoking seed/create-admin. Structured logs write to stdout/stderr; no external collector was configured. Redact request secrets and restrict retention/access.|
|Readiness and quotas|/api/health liveness; /health DB readiness. Login 5 failed attempts/15 min, contact 5/hour, chat 50/15 min, media management 60/min via in-process limiter. Verify cross-instance behavior and upload cost controls.|

Development, staging and production separation is a release gate assigned to the environment owner. No actual environment values, example credentials copied from the machine, external addresses or personal records are included.
