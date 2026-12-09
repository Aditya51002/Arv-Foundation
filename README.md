# Arv Foundation

This repository contains the source for the Arv Foundation website — a full-stack application with a public site and an admin dashboard for managing the foundation's activities. This README intentionally avoids any sensitive credentials or connection strings. Use environment variables for secrets.

## Overview

- Public-facing site with pages for Initiatives, Work, About, Partners, Gallery, Services, Newsletter, and Contact
- Admin dashboard to manage drives, gallery images, content, contributions, partnerships, internship applications, contacts, volunteers, subscribers, and certificates

## Quick Start (Developer)

1. Clone the repository and install dependencies

```bash
git clone <repository-url>
cd arv-foundation
npm install
cd server
npm install
```

2. Create environment variables

Create a `.env` file in the root (from `.env.example`) for the frontend, and a `.env` file inside `server/` (from `server/.env.example`) for the backend. Do NOT commit `.env` files.

**Frontend (`.env`):**

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | Required in production builds | Backend API base URL (defaults to `http://localhost:5000` in dev/localhost) |

**Backend (`server/.env`):**

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No (default `5000`) | HTTP server port |
| `MONGODB_URI` | Yes | Primary MongoDB Atlas connection string |
| `MONGODB_URI_FALLBACK` | No | Optional non-SRV fallback MongoDB URI |
| `MONGODB_DNS_SERVERS` | No | Optional comma-separated DNS servers for SRV lookups |
| `JWT_SECRET` | Yes | Signing secret for user JWTs (also fallback for newsletter unsubscribe HMACs) |
| `ADMIN_JWT_SECRET` | Yes | Separate signing secret for admin JWTs |
| `UNSUBSCRIBE_SECRET` | Recommended | Dedicated HMAC secret for newsletter unsubscribe links (falls back to `JWT_SECRET`) |
| `USER_JWT_EXPIRES` | No (default `1d`) | Expiration window for user tokens |
| `ADMIN_JWT_EXPIRES` | No (default `8h`) | Expiration window for admin tokens |
| `FRONTEND_URLS` | Yes | Comma-separated list of allowed CORS origin URLs |
| `API_PUBLIC_URL` | Recommended | Public base URL of the backend API (defaults to `http://localhost:${PORT}`; used in newsletter unsubscribe links) |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary API secret |
| `EMAIL_USER` | Yes | SMTP sender email address (Gmail) |
| `EMAIL_PASS` | Yes | SMTP app password |
| `ADMIN_EMAIL` | Yes | Recipient email address for admin notifications |
| `ADMIN_USERNAME` | For `createAdmin.js` | Admin username when seeding an admin user |
| `ADMIN_PASSWORD` | For `createAdmin.js` | Admin password (minimum 12 characters) |
| `QA_ADMIN_EMAIL` | For `qa/api-tests.js` | Admin email for QA runner |
| `QA_ADMIN_PASSWORD` | For `qa/api-tests.js` | Admin password for QA runner |
| `QA_USER_EMAIL` | For `qa/api-tests.js` | User email for QA runner |
| `QA_USER_PASSWORD` | For `qa/api-tests.js` | User password for QA runner |

3. Start development servers

Backend (from `server`):

```bash
npm run dev
```

Frontend (from project root, in a separate terminal):

```bash
npm run dev
```

The frontend typically runs on `http://localhost:5173` and the backend on `http://localhost:5000` by default. Adjust ports in your `.env` as needed.

## Deployment

### Backend (Render)

Configure every environment variable from [`server/.env.example`](server/.env.example) in the Render service settings (all required variables are validated at startup in `server/config/env.js`, and the server exits with code `1` if any required variable is missing):

- Required: `MONGODB_URI`, `JWT_SECRET`, `ADMIN_JWT_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `EMAIL_USER`, `EMAIL_PASS`, `ADMIN_EMAIL`, `FRONTEND_URLS`
- Important / recommended:
  - `ADMIN_JWT_SECRET`: must be distinct from `JWT_SECRET` (admins and users use separate signing secrets).
  - `FRONTEND_URLS`: comma-separated list of deployed frontend origins allowed by CORS (e.g., `https://arv-foundation.vercel.app`).
  - `PUBLIC_SITE_URL`: canonical live frontend origin (defaults to `FRONTEND_URLS[0]`, required in production; must not contain `localhost`), used to build password reset links.
  - `ADMIN_EMAIL`: recipient address for admin form notifications.
  - `EMAIL_USER`: must be an **organisation-owned email account**, not a personal inbox.
  - `BREVO_API_KEY`: optional Brevo transactional HTTP API key (300 free emails/day); when set, outbound mail uses `https://api.brevo.com/v3/smtp/email` over HTTPS so SMTP port blocks on free hosts do not block delivery.
  - `API_PUBLIC_URL`: public URL of the Render backend (e.g., `https://arv-foundation-backend.onrender.com`), used to build newsletter unsubscribe links pointing directly at the API rather than the frontend.
  - `UNSUBSCRIBE_SECRET`: dedicated HMAC secret for newsletter unsubscribe links so rotating `JWT_SECRET` does not invalidate previously sent unsubscribe links.
  - `SENTRY_DSN`: optional Sentry DSN for backend 5xx error tracking (request bodies and Authorization headers are scrubbed).
  - `CLOUDINARY_FOLDER`: Cloudinary root folder prefix (`arv-test` by default; must NOT contain `test` in production, e.g., `arv-prod`).
  - `RETENTION_MONTHS`: optional retention window in months (default `24`) used by `server/scripts/retention.js`.
  - `PORT`, `MONGODB_URI_FALLBACK`, `MONGODB_DNS_SERVERS`, `USER_JWT_EXPIRES`, `ADMIN_JWT_EXPIRES`: optional server/database tuning.

### Frontend (Vercel)

Set the following environment variables in Vercel:

- `VITE_API_URL`: set to your deployed Render backend URL (e.g., `https://arv-foundation-backend.onrender.com`). Because Vite inlines `VITE_*` variables at **build time**, and the production bundle throws if `VITE_API_URL` is missing, you must set `VITE_API_URL` and trigger a fresh **redeploy** on Vercel.
- `VITE_SENTRY_DSN` *(optional)*: Sentry DSN for frontend crash reporting inside `Sentry.ErrorBoundary`.
- `VITE_SITE_URL` *(recommended)*: canonical public site origin (e.g., `https://arvfoundation.org`) injected into Open Graph tags, `robots.txt`, and `sitemap.xml` at build time.

### Post-Deploy Auth Notice

- Rotating `JWT_SECRET` and separating `ADMIN_JWT_SECRET` invalidates all previously issued user and admin tokens—every user and admin must log in again after deployment.

### Automated Nightly Backups (GitHub Actions)

Because MongoDB Atlas M0 does not include automated backups, `.github/workflows/backup.yml` runs a daily encrypted `mongodump` at `20:30 UTC` (`02:00 IST`) and retains encrypted artifacts for 7 days. Configure these **GitHub repository secrets**:

- `MONGODB_URI_BACKUP`: connection string for a **read-only** MongoDB Atlas user on the production database.
- `BACKUP_AGE_PUBLIC_KEY`: `age` public key (`age1...`) generated via `age-keygen`. Keep the private key offline in a secure vault; see [`server/scripts/restore-backup.md`](server/scripts/restore-backup.md) for restore steps.

### Uptime Monitoring (Free UptimeRobot)

Set up a free **UptimeRobot** HTTP(S) monitor:

1. Monitor Type: **HTTP(s)** pointing to `https://<your-render-service>.onrender.com/healthz`
2. Monitoring Interval: **5 minutes**
3. Alert Contacts: point to the **organisation email inbox** (`ADMIN_EMAIL` / org support email).
4. In addition to alerting when MongoDB disconnects or the API goes down, the 5-minute ping keeps Render's free web service warm.

### Production Launch Checklist

Before cutting over to live traffic (`NODE_ENV=production`), verify each of the following:

1. **Dedicated Production Database:** Create a brand-new MongoDB Atlas M0 cluster/project specifically for production (never share a cluster or test data with development/staging).
2. **Isolated Cloudinary Storage:** Use a separate production Cloudinary account—or at minimum set `CLOUDINARY_FOLDER=arv-prod` (startup check rejects any folder name containing `"test"`).
3. **Fresh Production Secrets:** Generate brand-new values for `JWT_SECRET`, `ADMIN_JWT_SECRET`, `UNSUBSCRIBE_SECRET`, and `EMAIL_PASS` (or `BREVO_API_KEY`). Never copy secrets from `.env.example` or test environments.
4. **No Test Data:** Ensure production collections start clean (content defaults are safely idempotent on startup via `$setOnInsert`).
5. **Backfill Existing Admin Roles (if upgrading existing DB):** Run `node server/scripts/backfill-admin-roles.js` once against the database to promote existing admins to `"owner"`.
6. **Verify Startup Guard:** When `NODE_ENV=production`, `server.js` runs `server/scripts/check-prod-env.js` and exits with code `1` if placeholder secrets, `localhost` CORS origins, or a `"test"` Cloudinary folder are detected.

## Admin Account Recovery

- **Keep at least two owner accounts** in production so a single owner can use **Admin → Account** (`Send reset link`) to recover another admin without shell access.
- If the only owner is locked out or their mailbox is unavailable, run the CLI recovery script from a trusted shell (e.g., Render Shell) with the password passed via `NEW_ADMIN_PASSWORD` (never via CLI arguments):

```bash
cd server
NEW_ADMIN_PASSWORD='<strong-password>' node scripts/reset-admin-password.js --email owner@example.org
```

- The password must be 8–128 characters with at least one letter and one number. Running the script revokes all existing sessions for that admin (`tokenVersion` increment) and logs `admin.password_reset_cli` to the audit trail.

## Important Security Notes

- Never commit real credentials, secrets, or database URIs into the repository.
- If any secret has been committed, rotate/revoke it immediately and scrub the repository history using `git-filter-repo`.
- `.env` and `server/.env` are listed in `.gitignore`.
- **GitHub Repository Settings (human action required):**
  - Enable **Branch protection** on `main` (require pull request before merging, require status checks to pass including `lint-build-and-test` and `secret-scan`, disallow direct pushes).
  - Enable **Secret scanning** and **Push protection** in GitHub Repository → **Settings → Code security & analysis**.
- **Content Security Policy (`vercel.json`):**
  - Security headers (`Content-Security-Policy-Report-Only`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`) are configured in [`vercel.json`](vercel.json).
  - Update `connect-src` in `vercel.json` to your exact production Render API origin once provisioned, and switch `Content-Security-Policy-Report-Only` to enforced `Content-Security-Policy` after running 1 week in production with zero violations.

## Analytics & Search Console (Post-Launch)

- **Vercel Web Analytics:** Enabled via `@vercel/analytics/react` in `src/main.jsx` (cookieless, privacy-friendly; toggle on under **Vercel Project → Analytics**).
- **Google Search Console:**
  1. Add the production domain (`VITE_SITE_URL`) as a property in [Google Search Console](https://search.google.com/search-console).
  2. Verify ownership via DNS TXT record (recommended) or HTML tag.
  3. Submit `https://<your-domain>/sitemap.xml` under **Indexing → Sitemaps** once live.

## Project Structure

```
arv-foundation/
├── .env.example
├── public/
├── server/
│   ├── .env.example
│   ├── config/
│   ├── constants/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── seed/
│   ├── services/
│   ├── utils/
│   └── server.js
├── src/            # React frontend
│   ├── components/
│   ├── constants/
│   ├── context/
│   ├── data/
│   ├── pages/
│   └── utils/
├── package.json
└── vite.config.js
```

## Running Tests & Linting

```bash
# Run frontend linting
npm run lint

# Build frontend for production
npm run build

# Run backend tests
cd server && npm test
```
