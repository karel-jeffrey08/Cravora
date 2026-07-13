# Cravora

Campus lunch delivery for **Sri Manakula Vinayagar Engineering College (SMVEC)**.

Hotels around campus deliver to **Gate 1**, **Gate 2**, or **Gate 4** at fixed lunch times: **12:45 PM**, **1:15 PM**, **1:45 PM**.

## Quick start

```bash
# Start PostgreSQL (docker) OR use local postgres with credentials in .env
docker compose up -d

# Install & setup
npm install
npx prisma migrate dev
npm run db:seed

# Run dev server
npm run dev
```

Open http://localhost:3000

## Demo accounts

| Role | Email | Password |
|------|-------|----------|
| Student | student@demo.local | password |
| Restaurant | restaurant@demo.local | password |
| Restaurant 2 | restaurant2@demo.local | password |
| Admin | admin@demo.local | password |

## Scripts

- `npm run dev` — development server
- `npm run build` — production build
- `npm run lint` — ESLint
- `npm test` — Vitest unit tests
- `npm run db:seed` — seed SMVEC gates, slots, demo data

## Cron jobs (call with header `x-cron-secret: $CRON_SECRET`)

- `POST /api/cron/sla-check` — restaurant acceptance timeouts
- `POST /api/cron/slot-rollforward` — offer next slot when time passes
- `POST /api/cron/auto-complete` — auto-deliver after 24h at gate

## Architecture

Next.js App Router monolith with Prisma + PostgreSQL, Auth.js credentials auth, and an order state machine in `src/lib/order-engine/`.
