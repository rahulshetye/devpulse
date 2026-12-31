# DevPulse

A free, open-source **API Uptime Monitor & Public Status Page** generator built for developers, indie hackers, and small teams. Track HTTP endpoints in real time, monitor millisecond latency, get instant webhook alerts, and share a crisp public status page—no bloat, no paywalls.

![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-336791?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?logo=prisma)
![License](https://img.shields.io/badge/License-MIT-10b981)

- **Live App:** [devpulse-production-90c97a76.up.railway.app](https://devpulse-production-90c97a76.up.railway.app)
- **Live Demo Status Page (no login required):** [View Demo Status](https://devpulse-production-90c97a76.up.railway.app/status/demo-status)

---

## Features

- **Real-Time HTTP Monitoring:** Track `GET`, `POST`, and `HEAD` endpoints with configurable expected status codes, check intervals (`1m`, `5m`, `15m`), and timeouts.
- **Retry-Verified Incident Engine:** Automatically performs 1 immediate retry on failure before marking a service `DOWN` to prevent false-positive alerts.
- **Developer-First Dashboard:** Dark-mode UI with 24h / 7d / 30d uptime percentages, interactive Recharts latency graphs, 90-bar visual uptime strips, and raw check logs.
- **Instant Webhook Alerts:** Send JSON alerts on `DOWN` and `RECOVERED` transitions to **Discord**, **Slack**, or any **Generic Webhook**.
- **Public Status Pages:** Shareable, login-free route at `/status/[your-slug]` displaying live operational status and recent incident history.
- **Embeddable SVG Badges:** Drop live status badges right into your GitHub READMEs via `/api/badge/[monitorId]`.

## Security by Default

- **SSRF Protection:** Validates protocols, resolves DNS, and blocks requests to `localhost`, cloud metadata endpoints, and private RFC1918 / IPv6 ranges (`src/lib/ssrf.ts`).
- **Encrypted Custom Headers:** Sensitive headers (e.g., `Authorization: Bearer ...`) are encrypted at rest using **AES-256-GCM** (`src/lib/crypto.ts`).
- **Strict Ownership & Rate Limiting:** All CRUD endpoints verify session `userId` ownership, and public status/badge routes enforce per-IP sliding-window rate limits.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 15 (App Router, TypeScript) |
| **Styling & Charts** | Tailwind CSS, Lucide Icons, Recharts |
| **Database & ORM** | PostgreSQL (Neon / Docker) + Prisma ORM |
| **Auth** | Auth.js v5 (GitHub OAuth & optional Email Magic Link) |
| **Validation** | Zod |
| **Deployment** | Railway (always-on container with 1-minute scheduler) |

---

## Embed a Status Badge

Any monitor marked **Show on public status page** gets a live SVG badge you can paste into a GitHub `README.md`:

```markdown
![API Status](https://devpulse-production-90c97a76.up.railway.app/api/badge/YOUR_MONITOR_ID)
```

---

## Local Development

### Prerequisites
- Node.js 20+
- PostgreSQL (via [Neon](https://neon.tech) or local Docker)
- A [GitHub OAuth App](https://github.com/settings/developers)

### Setup

```bash
# 1. Clone the repository
git clone [https://github.com/rahulshetye/devpulse.git](https://github.com/rahulshetye/devpulse.git)
cd devpulse

# 2. Install dependencies
npm install

# 3. Create environment file
cp .env.example .env

# 4. Generate required secrets
openssl rand -base64 32   # -> AUTH_SECRET
openssl rand -hex 32      # -> ENCRYPTION_KEY (64 hex chars)
openssl rand -hex 24      # -> CRON_SECRET

# 5. (Optional) Start local PostgreSQL with Docker
docker compose up -d

# 6. Push schema & seed demo monitors
npm run db:push
npm run db:seed

# 7. Start the dev server
npm run dev
```

Open `http://localhost:3000` (landing page) or `http://localhost:3000/status/demo-status` (seeded demo status page).

### Triggering Checks Locally

```bash
curl -H "Authorization: Bearer YOUR_CRON_SECRET" \
  http://localhost:3000/api/cron/check
```

---

## Environment Variables

| Variable | Required | Description |
| :--- | :---: | :--- |
| `NEXT_PUBLIC_APP_URL` | Yes | Public URL of the app (`http://localhost:3000` or your Railway URL) |
| `DATABASE_URL` | Yes | PostgreSQL connection string (Neon, Supabase, Railway, or Docker) |
| `AUTH_SECRET` | Yes | Auth.js secret (`openssl rand -base64 32`) |
| `AUTH_TRUST_HOST` | Yes | Set to `true` behind reverse proxies (Railway, Vercel) |
| `AUTH_URL` | Prod | Explicit origin URL for OAuth callbacks on platforms like Railway |
| `AUTH_GITHUB_ID` | Yes | GitHub OAuth App Client ID |
| `AUTH_GITHUB_SECRET` | Yes | GitHub OAuth App Client Secret |
| `ENCRYPTION_KEY` | Yes | 64-character hex key for AES-256-GCM header encryption |
| `CRON_SECRET` | Yes | Bearer token securing `/api/cron/check` |
| `EMAIL_SERVER` | No | Optional SMTP URL to enable Email Magic Link login |
| `EMAIL_FROM` | No | Optional sender address for magic link emails |

### GitHub OAuth Callback URL
Under **GitHub → Settings → Developer settings → OAuth Apps**, add:
- Local: `http://localhost:3000/api/auth/callback/github`
- Production: `https://YOUR_DOMAIN/api/auth/callback/github`

---

## Contributing & Feedback

DevPulse is completely free and open source. Found a bug, have a feature idea, or want to improve something? Open an issue or submit a pull request.
