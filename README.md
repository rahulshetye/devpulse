# DevPulse

Lightweight, open-source API Uptime Monitor & Public Status Page generator built for developers, indie hackers, and small teams.

## Quick Start

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and fill in your secrets (see instructions below).
3. Start PostgreSQL: `docker compose up -d`
4. Push schema & seed: `npm run db:push && npm run db:seed`
5. Run dev server: `npm run dev`
6. Test cron check locally: `curl -H "Authorization: Bearer YOUR_CRON_SECRET" http://localhost:3000/api/cron/check`

Open `http://localhost:3000` (landing page) or `http://localhost:3000/status/demo-status` (seeded public status page).
