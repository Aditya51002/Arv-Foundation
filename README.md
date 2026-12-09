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
| `JWT_SECRET` | Yes | Signing secret for user JWTs (also used for newsletter unsubscribe HMACs) |
| `ADMIN_JWT_SECRET` | Yes | Separate signing secret for admin JWTs |
| `USER_JWT_EXPIRES` | No (default `1d`) | Expiration window for user tokens |
| `ADMIN_JWT_EXPIRES` | No (default `8h`) | Expiration window for admin tokens |
| `FRONTEND_URLS` | Yes | Comma-separated list of allowed CORS origin URLs |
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

## Important Security Notes

- Never commit real credentials, secrets, or database URIs into the repository.
- If any secret has been committed, rotate/revoke it immediately and scrub the repository history using `git-filter-repo`.
- `.env` and `server/.env` are listed in `.gitignore`.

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
