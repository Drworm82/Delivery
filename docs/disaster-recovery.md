# Disaster Recovery — Tiendita

## Full Restore from Backup

### 1. Restore Database

```bash
# List available backups
ls -lh /srv/tiendita/backups/

# Restore the most recent
gunzip -c /srv/tiendita/backups/tiendita_20260517_143000.sql.gz | docker exec -i tiendita_postgres psql -U tiendita tiendita
```

### 2. Restore Application Code

```bash
cd /srv/tiendita
git checkout <known-good-commit-or-tag>
```

### 3. Rebuild All Services

```bash
cd /srv/tiendita/backend && npm install && npm run build
cd /srv/tiendita/frontend/admin && npm run build
cd /srv/tiendita/frontend/driver && npm run build
cd /srv/tiendita/frontend/support && npm run build
```

### 4. Restart PM2

```bash
cd /srv/tiendita
export GIT_HASH=$(git rev-parse --short HEAD)
export BUILD_TIME=$(date -Iseconds)
pm2 restart ecosystem.config.js --update-env
pm2 save
```

### 5. Verify Health

```bash
scripts/health-check.sh
```

---

## Common Failure Modes

| Failure | Symptom | Root Cause | Fix |
|---------|---------|------------|-----|
| **Wrong PM2 entry path** | Backend starts then immediately crashes | PM2 configured to run `dist/main.js` but NestJS outputs to `dist/src/main.js` (because `sourceRoot: "src"` in nest-cli.json) | Update PM2 to point at `dist/src/main.js`. See comment in `ecosystem.config.js`. |
| **Stale heartbeat** | Support panel shows OFFLINE for all stores | Agent process not running, or network issue. | `pm2 restart agent`, check `POST /heartbeat` endpoint, verify agent logs with `pm2 logs agent` |
| **Backend online but dead port** | `curl localhost:3000` succeeds but all endpoints return 503/timeout | Process is up but not listening (e.g., port conflict, crashed event loop) | Check with `curl localhost:3000/version`. If that works but routes fail, restart backend: `pm2 restart backend` |
| **Auth mismatch** | Valid credentials return 401 | JWT_SECRET changed between deployments, or backend restart cycled token signing | Ensure same .env is loaded. If using .env.prod, verify JWT_SECRET matches. |
| **Frontend stale builds** | New features/code not visible in browser | Vite dev server still serving old in-memory bundle (frontends were running in dev mode, not from built dist) | `npm run build` (frontend) + `pm2 restart <service>`. Verify by checking `GET /version` hash matches git HEAD. |
| **Prisma client mismatch** | Backend crashes on startup with `@prisma/client` errors | Schema changed but `npx prisma generate` wasn't run after pull | `cd backend && npx prisma generate && pm2 restart backend` |
| **PM2 resurrects stale processes** | After reboot, old dev-mode processes start instead of ecosystem config | `pm2 save` wasn't run after switching to `ecosystem.config.js` | Run `pm2 save` after every topology change. See release-checklist.md. |
| **Wrong environment file loaded** | Backend connects to wrong DB or uses wrong secrets | PM2 `env_file` setting points at wrong `.env` variant | Verify `pm2 show backend` → `env_file` path. Should be `backend/.env` (which symlinks to .env.dev/.stage/.prod). |
| **DB connection refused** | Backend starts but all DB queries fail | PostgreSQL not running, or max connections exceeded | `systemctl status postgresql`, check `pg_isready`, verify `DATABASE_URL` in .env |
| **Stale frontend cache** | Browser shows old UI after deploy | Service worker or aggressive browser cache | Hard refresh (Ctrl+Shift+R), or clear site data. Vite builds use content hashes — not usually a cache issue. |

---

## Restore Notes

- Backups are local-only (`/srv/tiendita/backups/`). No cloud backup configured yet.
- `pm2 save` must be run after changes to PM2 topology. Otherwise `pm2 resurrect` (on reboot) starts stale processes.
- The agent (`agent/agent.js`) has auto-heal logic that restarts any PM2 service whose status is not "online". This is documented existing behavior.

---

## Quick Recovery Reference

```bash
# Backend down
pm2 restart backend && pm2 save

# DB down
systemctl restart postgresql
pm2 restart backend

# Full system recovery
scripts/backup-db.sh
git reset --hard HEAD
npm install --prefix backend
npm run build --prefix backend
npm run build --prefix frontend/admin
npm run build --prefix frontend/driver
npm run build --prefix frontend/support
export GIT_HASH=$(git rev-parse --short HEAD)
export BUILD_TIME=$(date -Iseconds)
pm2 restart ecosystem.config.js --update-env
pm2 save
scripts/health-check.sh
```
