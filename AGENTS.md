# Cravora — Cursor Cloud instructions

## Services

| Service | Command | Port |
|---------|---------|------|
| PostgreSQL | `docker compose up -d` or `sudo pg_ctlcluster 16 main start` | 5432 |
| Next.js dev | `npm run dev` | 3000 |

## Non-obvious notes

- If Docker is unavailable, install/start local PostgreSQL and ensure `.env` `DATABASE_URL` matches.
- Run `npm run db:seed` after migrations to get SMVEC gates (1, 2, 4) and lunch times (12:45, 1:15, 1:45).
- Cron endpoints require header `x-cron-secret` matching `CRON_SECRET` in `.env`.
- Restaurant dashboard groups orders by **selected time slot** then **gate columns** — switch slot tabs at the top.
- Placement OTP is generated at checkout via `/api/orders/request-otp`; no delivery OTP at handoff.

## Verify

```bash
npm run lint
npm test
npm run build
```
