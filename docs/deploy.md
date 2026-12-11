# Deployment Guide (Render Backend)

This repository includes a `render.yaml` Blueprint at the root that provisions one free PostgreSQL database (`tickets-db`) and one free Python web service (`tickets-api`).

## Owner Steps

1. Push the repository to a public GitHub repository (`git push origin main`).
2. Open the Render Dashboard, choose **New** -> **Blueprint**, select your GitHub repository, and confirm Render detects `render.yaml`.
3. When prompted for `sync: false` environment variables, enter demo-only credentials:
   - `ADMIN_EMAIL`
   - `ADMIN_PASSWORD`
   - `ADMIN_NAME`
   These values become the seeded demo admin account listed in `README.md`.
4. Click **Apply** and monitor the build log (`bash build.sh` installs packages, runs `collectstatic`, runs migrations, runs `seed_admin`, and runs `seed_demo_events` when `SEED_DEMO_DATA=true`).
5. Copy the deployed web service URL (for example `https://tickets-api.onrender.com`).
6. Open `<url>/api/events` in a browser and confirm it returns JSON (first cold-start request on the free tier can take up to a minute).
7. Run the end-to-end API smoke test against the live URL from `backend/`:
   ```bash
   python scripts/smoke_test.py --base-url <url> --admin-email <email> --admin-password <password>
   ```
8. Record the deployed backend URL and the Render database creation date in `docs/memory.md` under **Status** (Render free PostgreSQL databases expire roughly 30 days after creation).
9. After deploying the frontend on Vercel (Phase 14), update `CORS_ALLOWED_ORIGINS` in the Render service environment to the exact Vercel origin (no trailing slash) and redeploy.

## Troubleshooting

| Symptom | Likely cause / Fix |
|---|---|
| `DisallowedHost` | Check that `RENDER_EXTERNAL_HOSTNAME` is present (injected by Render) or add the host to `ALLOWED_HOSTS`. |
| Database SSL connection error | Set `DB_SSL_REQUIRE=False` in Render env vars, redeploy, and record the change in `docs/memory.md`. |
| Build fails during `seed_admin` | `ADMIN_EMAIL` or `ADMIN_PASSWORD` is empty or missing; set both in Render and re-run deploy. |
| `502 Bad Gateway` or request timeout | Check that `rootDir` is `backend` and the start command binds `0.0.0.0:$PORT` via Gunicorn (`render.yaml`). |
| Browser CORS errors | Verify `CORS_ALLOWED_ORIGINS` lists the exact frontend origin (`https://...`) with no trailing slash. |
| 30–60s delay on first request | Expected cold-start spin-up on the Render free web tier after idle periods. |
