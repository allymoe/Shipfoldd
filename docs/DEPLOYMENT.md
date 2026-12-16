# Deployment

Shipfold is a standard Next.js server (`output: "standalone"`) plus PostgreSQL and an S3-compatible bucket. It needs a **long-running Node server** — product ZIPs (up to 500 MB) and videos are uploaded through the app, which serverless platforms with small request-body limits (e.g. Vercel's 4.5 MB) can't accept. Recommended hosts: a VPS with Docker (Hetzner, DigitalOcean, AWS Lightsail), Render, Railway or Fly.io.

## 1. Provision
- **PostgreSQL 14+** (managed: Neon, Supabase, RDS, Render; or the `db` service in `docker-compose.yml`). Enable automated backups.
- **Bucket**: Cloudflare R2 (no egress fees — good for downloads), AWS S3, Backblaze B2 or MinIO. Keep it **private**. Optionally put a CDN/public domain in front of the `public/` prefix only and set `S3_PUBLIC_URL`; never expose `private/`.
- **E-mail**: Resend (set `RESEND_API_KEY`) or any SMTP. Add SPF and DKIM records for your sending domain.

## 2. Configure
`cp .env.example .env` and fill everything in. Generate secrets with `openssl rand -base64 48`. Set `TRUST_PROXY=true` behind a reverse proxy or platform load balancer.

## 3a. Docker on a server
```bash
docker compose up -d db minio            # or point DATABASE_URL / S3_* at managed services
docker compose run --rm migrate          # applies drizzle/*.sql
docker compose run --rm tools npm run admin:create -- --email you@yourstore.com --name "Your Name"
docker compose up -d app                 # listens on :3000
```
Put Caddy or Nginx in front for HTTPS, e.g. Caddy: `yourstore.com { reverse_proxy localhost:3000 }`. Raise the proxy's body limit for uploads (`client_max_body_size 600m;` in Nginx).

## 3b. Without Docker (Render / Railway / VPS with Node 22)
```bash
npm ci
npm run build
npm run db:migrate
npm run admin:create -- --email you@yourstore.com
node .next/standalone/server.js           # after copying .next/static into .next/standalone/.next/static
```
On Render: Build `npm ci && npm run build && npm run db:migrate`, Start `npm start` (or the standalone server), add env vars, attach a managed Postgres.

## 4. After the first deploy
1. Sign in at `/login` with the admin account → **Admin → Settings**: store name, support e-mail, KES rate, payment toggles, Google Analytics ID.
2. Register the webhook URLs shown on that page with each gateway (docs/PAYMENTS.md).
3. **Admin → Content**: home page text, FAQ, licence/terms/privacy/refund pages.
4. Replace the sample catalogue: archive or delete the seeded products and add your own (or never run `npm run db:seed` in production).
5. Submit `https://yourstore.com/sitemap.xml` in Google Search Console.

## 5. Backups
- Database: `scripts/backup.sh` writes a gzipped `pg_dump`, keeps 14 days, and copies to `BACKUP_S3_URI` if set. Cron: `15 2 * * * cd /srv/shipfold && DATABASE_URL=… ./scripts/backup.sh`.
- Files: enable **versioning** (and lifecycle rules) on the bucket.
- Test a restore every quarter: `gunzip -c backups/<file>.sql.gz | psql "$DATABASE_URL"`.
- **Restore point on every release** (works without `pg_dump`, e.g. on Railway where volume backups need a Pro plan):
  `scripts/release.sh` first runs `scripts/db/snapshot.ts`, which writes every table as gzipped JSON to
  `private/backups/<time>-release.json.gz` in the storage bucket. If the snapshot fails, the release stops and the live version keeps running.
  Set `SNAPSHOT_BEFORE_RELEASE=false` to skip it. Restore (replaces all data, in one transaction):
  `CONFIRM_RESTORE=yes npx tsx --conditions=react-server scripts/db/restore.ts private/backups/<file>.json.gz`
- **Code rollback:** the version before each big release is kept as a branch (e.g. `rollback/pre-redesign`); redeploy an earlier deployment from the
  Railway dashboard, or `git revert` the merge on `main` and push.

## 6. Updating
`git pull && docker compose build && docker compose run --rm migrate && docker compose up -d app`. After schema changes in `src/db/schema.ts`, run `npm run db:generate` locally and commit the new SQL file in `drizzle/`.

## Admin login setup
- `npm run admin:create -- --email you@example.com [--name "Name"]` creates an admin or promotes an existing account. The password is prompted (or read from `ADMIN_PASSWORD`), minimum 12 characters.
- Admins can promote or demote other users in **Admin → Customers → (customer) → Make admin**. You can't remove your own admin role or disable yourself.
- Role changes and disabling sign the user out everywhere immediately.

## Railway

The repository deploys to Railway as one web service plus Railway's managed PostgreSQL and an S3-compatible Railway Bucket.

| Setting | Value |
|---|---|
| Builder | Dockerfile, path `railway.Dockerfile` |
| Pre-deploy command | `sh scripts/release.sh` (migrations, seed, catalogue import; safe to repeat. Set `IMPORT_CATALOGUE=false` to skip the 356-product import) |
| Start | the image's default (`node .next/standalone/server.js`, listens on `$PORT`) |
| Healthcheck | `/robots.txt` |

Service variables (references are resolved by Railway):

```
APP_URL=https://${{RAILWAY_PUBLIC_DOMAIN}}
APP_SECRET=<48+ random characters>
DATABASE_URL=${{Postgres.DATABASE_URL}}
DATABASE_SSL=false
TRUST_PROXY=true
STORAGE_DRIVER=s3
S3_BUCKET=${{<bucket>.BUCKET}}
S3_ENDPOINT=${{<bucket>.ENDPOINT}}
S3_REGION=${{<bucket>.REGION}}
S3_ACCESS_KEY_ID=${{<bucket>.ACCESS_KEY_ID}}
S3_SECRET_ACCESS_KEY=${{<bucket>.SECRET_ACCESS_KEY}}
EMAIL_DRIVER=log            # or smtp + SMTP_* to send real e-mail
SEED_ADMIN_EMAIL=<you>
SEED_ADMIN_PASSWORD=<strong password>
```

Payment gateways stay off until you add their keys (see `docs/PAYMENTS.md`).
