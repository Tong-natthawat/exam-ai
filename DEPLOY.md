# Deploy to Vercel (Vercel-only, no third-party services)

This branch (`production`) uses **only Vercel Blob** — no external database, no Upstash, no Neon. The whole registration "database" lives as a single `db.json` blob, and uploaded documents are separate blobs in the same store.

`main` keeps the local JSON-file + filesystem-uploads version for offline dev or running behind a Cloudflare Tunnel.

---

## 1. One-time setup in Vercel

### a. Import the repo
1. <https://vercel.com/new> → Import the GitHub repo.
2. In the project's **Git settings**, set the production branch to `production`.

### b. Create the Blob store
1. Project → **Storage** → **Create** → **Blob** → name it anything (e.g. `event-registration`) → **Connect to project**.
2. Vercel auto-injects `BLOB_READ_WRITE_TOKEN` into all three environments (Production, Preview, Development).

### c. Add the secrets
**Settings → Environment Variables** → add for all three environments:

| Name | Example | How to get |
|---|---|---|
| `ADMIN_USER` | `admin` | choose |
| `ADMIN_PASS` | `admin123` | choose — use a real password if this isn't a demo |
| `JWT_SECRET` | `<64 hex chars>` | `openssl rand -hex 32` |

Redeploy after adding env vars (Deployments → ⋯ → Redeploy).

That's it — no other accounts, no extra dashboards.

---

## 2. Local development on this branch

Local dev reads/writes the same Vercel Blob store as production — needs internet.

```bash
# pull all envs from Vercel into .env.local
vercel link
vercel env pull .env.local

yarn install
yarn dev
```

If you don't have the Vercel CLI: `npm i -g vercel`. The first `vercel link` asks which project this folder maps to.

---

## 3. Verify a deployment

Once the deploy is green:

1. `https://<project>.vercel.app/register` → submit, get a refCode
2. `/my` → enter refCode + password → see the data
3. Edit any field → save → reload → persists
4. Delete a file → reload → fewer files
5. Add a file → reload → more files
6. `/admin/login` → use the env credentials → see the list
7. Open detail → **Download Name Tag PDF** → valid PDF

---

## 4. How the "DB" works

- `db.json` blob holds `{ registrations: [...] }` — the whole table as one JSON document.
- On every write, we read the current blob, modify in memory, then `put('db.json', ..., { allowOverwrite: true, addRandomSuffix: false, cacheControlMaxAge: 0 })` to overwrite.
- Reads use `fetch(url, { cache: 'no-store' })` to bypass the CDN cache so every request sees the latest state.
- The URL of the `db.json` blob is resolved once via `list({ prefix: 'db.json' })` and cached in the running serverless instance.
- Uploaded files are separate blobs at `<refCode>/<rand>-<filename>` — public URLs stored on the `Document` record.

---

## 5. Trade-offs to know

This setup is great for a demo and acceptable for small events. It is **not** suitable for production at scale:

1. **No transactions / concurrent-write safety.** Two requests writing at the same time can clobber each other (one set of changes is lost). Single-tester demos are fine; real registration spikes are not. Fix: move to Vercel Postgres / Neon / Upstash KV.
2. **Public blobs.** `@vercel/blob` only supports `access: 'public'`. The `db.json` blob URL contains every registration's `passwordHash`, email, and phone. The URL is *not* enumerable from outside (the store host hash is random), but anyone who learns the URL can read the data. For demo use it is OK; for real PII it is not.
3. **Read = network call.** Every page load fetches the blob over HTTPS (~50-200 ms). Fine at low traffic.

If any of those are a problem, plug in a real database — only `lib/db.ts` needs to change; the rest of the app stays as is.

---

## 6. Differences vs. the `main` branch

| Concern | `main` | `production` |
|---|---|---|
| Database | `data/db.json` on local disk | single `db.json` in Vercel Blob |
| Uploads | `./uploads/<refCode>/<name>` on local disk | one blob per file in Vercel Blob |
| File serving | `/api/files/...` and `/api/admin/files/...` route handlers | direct public Blob URLs |
| `Document.storedName` | filename on disk | removed |
| `Document.url`, `Document.pathname` | — | added (Blob URL + pathname) |
| Tests requiring DB | `tests/db.test.ts` runs against JSON file | removed (would need live Blob) |
| External services | none | none — only Vercel |

Auth, refCode generator, admin middleware, PDF builder, and UI are identical.
