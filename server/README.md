# Portfolio API

This is a standalone Node.js/Express backend using ES modules. Backend dependencies and scripts are separate from the Vite frontend.

## Architecture

- src/app.js configures Express, security headers, CORS, parsing, routes, and error handling.
- src/server.js validates configuration, connects MongoDB, starts the API, and handles shutdown.
- src/models/ contains PortfolioSnapshot, AdminUser, AdminSession, and singleton PublishingState.
- Controllers, services, routes, validators, and middleware are split by responsibility.
- scripts/create-admin.js is the interactive, one-time administrator provisioning command.
- tests/ contains API and configuration tests using in-memory model fakes.

Portfolio content is centralized in snapshot documents. The content keeps the existing export names where practical: personalInfo, navLinks, techStackHighlights, keyTraits, projectsData, skillsData, experienceData, educationData, and certificationsData. It also supports about paragraphs, hero technology cards, contact, footer, availability, assets, and extensible otherContent. Snapshot assets support local files and future Cloudinary records. This phase does not import or migrate src/data/portfolioData.js.

## Install and start

From this directory run 'npm install'. Copy .env.example to .env, configure it as described below, then run 'npm run dev' for development or 'npm start' to start the API. The default port is 4000.

The frontend remains in the repository root and keeps its existing package configuration. Start it separately from the root with 'npm run dev'.

## Environment

Set MONGODB_URI to the Atlas connection string, SESSION_SECRET to a random value of at least 32 characters, ADMIN_EMAIL to the login identifier, and FRONTEND_ORIGIN to exact allowed frontend origin(s). FRONTEND_ORIGIN accepts comma-separated origins. Session tokens are random and stored as keyed hashes using SESSION_SECRET. Backend secrets belong in server/.env, never in frontend VITE_ variables. The server .env is ignored by Git.

MongoDB Atlas setup:

1. Create/select an Atlas database and database user.
2. Allow the backend host in Atlas Network Access; use a narrow IP allowlist for development.
3. Put the driver URI in server/.env and replace the database name. URL-encode special characters in credentials.
4. Start the API. It connects before listening and fails with a concise startup error if config or connection is unavailable.

No live Atlas connection has been configured or verified in this phase. Mongoose creates collections and indexes as models are used. No admin credentials or portfolio content are seeded.

## Administrator provisioning

After configuring MongoDB and ADMIN_EMAIL, run 'npm run create-admin' from server/ in an interactive terminal. It refuses to proceed if any administrator already exists, prompts for the password without echo, requires 12 characters, and stores a bcrypt hash. There is no public registration or admin creation endpoint. Do not store the password in source or environment files.

## API

Routes use /api/v1. Success responses use { success: true, data: ... }; errors use { success: false, error: { code, message } }.

| Method | Endpoint | Access | Behavior |
|---|---|---|---|
| POST | /api/v1/auth/login | Public, rate-limited | Validates credentials and issues HTTP-only session and CSRF cookies. |
| POST | /api/v1/auth/logout | CSRF protected | Revokes the current session and clears cookies. |
| GET | /api/v1/auth/me | Authenticated | Returns administrator identity and CSRF token. |
| GET | /api/v1/admin/portfolio/draft | Authenticated | Returns the active draft or initializes an empty draft. |
| PUT | /api/v1/admin/portfolio/draft | Authenticated + CSRF | Validates and saves draft content and optional asset metadata. |
| GET | /api/v1/public/portfolio | Public | Reads only the published pointer; returns 404 before a first publish. |

Browser mutations must use an allowed Origin and send the portfolio_csrf cookie value in X-CSRF-Token. Session cookie is HTTP-only, SameSite Strict, scoped to /api/v1, and Secure in production. Publish, history, and rollback routes are not implemented until Phase 4.

## Tests

Run 'npm test' from server/. Tests use in-memory fakes and do not connect to Atlas. They cover health/startup behavior, missing database configuration, login success/failure, logout, protected access, CSRF, draft validation, published-only reads, draft/published isolation, and error responses.

## Security and deployment

- Deploy behind HTTPS in production; production cookies are Secure.
- Configure exact frontend origins; credentialed CORS must not use a wildcard.
- Keep SESSION_SECRET private and long. Rotate it through deployment configuration.
- Use least-privilege Atlas credentials and network rules.
- Login is rate-limited by IP. Use a shared limiter store for multi-instance production deployments.
- Cookie-authenticated writes require allowed Origin and CSRF validation.
- Drafts cannot modify the published snapshot. Publishing is intentionally not available in this phase.
- /health reports process health after MongoDB has connected successfully at startup.
