# Release Checklist — Tiendita

## Before Deploy

- [ ] `git pull` — latest from target branch
- [ ] `cd backend && npx prisma validate` — schema integrity
- [ ] `npx prisma generate` — client up to date
- [ ] `npm run build` — backend compiles clean
- [ ] `cd ../frontend/admin && npm run build` — admin frontend
- [ ] `cd ../driver && npm run build` — driver frontend
- [ ] `cd ../support && npm run build` — support frontend
- [ ] `pm2 status` — all services online before restart
- [ ] `cd /srv/tiendita && scripts/backup-db.sh` — database backed up
- [ ] `scripts/health-check.sh` — all endpoints pass pre-deploy

## Deploy

```bash
cd /srv/tiendita

# Set version info for /version endpoint
export GIT_HASH=$(git rev-parse --short HEAD)
export BUILD_TIME=$(date -Iseconds)

# Restart all services from ecosystem config
pm2 restart ecosystem.config.js --update-env

# Save PM2 process list (critical — prevents stale resurrect after reboot)
pm2 save
```

## After Deploy

- [ ] `scripts/health-check.sh` — validate all services
- [ ] Login to admin panel (`http://192.168.1.86:5173`)
- [ ] Login to driver panel (`http://192.168.1.86:5174`)
- [ ] Login to support panel (`http://192.168.1.86:5175`)
- [ ] Verify support panel shows correct build hash (Monitoring tab → build info)
- [ ] `curl http://192.168.1.86:3000/version` — returns git hash + timestamp
- [ ] Driver: claim an order works
- [ ] Driver: confirm delivery works
- [ ] Support: Monitoring tab shows stores
- [ ] Support: Stale Orders tab returns data
- [ ] Support: Audit Logs tab shows recent activity
- [ ] Admin: Metrics view loads correctly
- [ ] Heartbeat: `StoreStatus` timestamp updates within 120s

## Rollback

- [ ] Restore from last backup: `gunzip -c backups/*.sql.gz | docker exec -i tiendita_postgres psql -U tiendita tiendita`
- [ ] `git checkout <previous-deploy-tag>` or revert to previous commit
- [ ] Rebuild all services (`npm run build` × 4)
- [ ] `pm2 restart ecosystem.config.js --update-env && pm2 save`
- [ ] `scripts/health-check.sh`
- [ ] Verify login on all panels

## PM2 Operational Notes

- **After any PM2 topology change** (new apps, removed apps, name changes):
  Run `pm2 save` to update the resurrect dump.
- **System reboot recovers PM2** only if `pm2 save` was run after last change.
- **View logs:** `pm2 logs backend --lines 50`, `pm2 logs support --lines 50`
- **Monitor:** `pm2 monit`

## Environment Discipline

| Environment | Breaks allowed? | Mirrors prod? | Who uses it |
|-------------|-----------------|---------------|-------------|
| DEV         | Yes             | No            | Developers  |
| STAGE       | Minimal         | Yes           | QA, pre-release validation |
| PROD        | Never           | —             | Real users  |

- DEV can break. STAGE should be stable. PROD is protected.
- No full infrastructure duplication — operational separation, not multi-cluster.
- Environment files are in `backend/.env.dev`, `backend/.env.stage`, `backend/.env.prod`.

## Known Limitation

Frontend `API_URL` is hardcoded (`http://192.168.1.86:3000`) in all 3 frontends.
Changing environments requires editing these files (or using Vite `import.meta.env` in a future refactor).
For now, the single-server deployment means this is stable.
