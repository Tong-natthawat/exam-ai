# Deploy to Vercel

This branch (`production`) is wired for Vercel:

- **Database:** Upstash Redis (JSON-as-value, similar to the JSON-file approach on `main`)
- **File storage:** Vercel Blob (public URLs)
- **Auth:** unchanged — admin login via env vars + JWT cookie, user login via refCode + password

The `main` branch keeps the local JSON-file + filesystem-uploads version for offline dev or running behind a Cloudflare Tunnel.

---

## 1. One-time setup in Vercel

### a. Import the repo

1. Push this branch to GitHub (already done if you're reading this on a deploy).
2. <https://vercel.com/new> → Import the repo → **set Production branch to `production`** in the Git settings.

### b. Create the storage

In the Vercel dashboard for the project:

1. **Storage → Create → Upstash (Redis)** → Connect to the project.
   Vercel injects `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
2. **Storage → Create → Blob** → Connect to the project.
   Vercel injects `BLOB_READ_WRITE_TOKEN`.

### c. Add the secrets

In **Settings → Environment Variables**, add (all three environments — Production, Preview, Development):

| Name | Example | How to get |
|---|---|---|
| `ADMIN_USER` | `admin` | choose |
| `ADMIN_PASS` | `admin123` | choose — use a real password for real use |
| `JWT_SECRET` | `<64 hex chars>` | `openssl rand -hex 32` |

Redeploy after adding env vars (Deployments → ⋯ → Redeploy).

---

## 2. Local development on this branch

Local dev hits the same Upstash + Blob you set up on Vercel — needs internet.

```bash
cp .env.example .env.local
# fill in the 5 variables above (pull the Upstash + Blob values from
# Vercel CLI: `vercel env pull .env.local`)
yarn install
yarn dev
```

`vercel env pull` is the fastest path: it copies all envs from the Vercel project into `.env.local`.

---

## 3. Verify a deployment

Once the deploy is green:

1. `https://<project>.vercel.app/register` → submit, get a refCode
2. `/my` → enter refCode + password → see the data
3. Edit any field → save → reload → persists
4. Delete a file → reload → fewer files
5. Add a file → reload → more files
6. `/admin/login` → use the env credentials → see the list
7. Open detail → click **Download Name Tag PDF** → valid PDF

---

## 4. Differences vs. the `main` branch

| Concern | `main` | `production` |
|---|---|---|
| Database | `data/db.json` on local disk | Upstash Redis (hash `regs` + hash `refcodes`) |
| Uploads | `./uploads/<refCode>/<name>` | Vercel Blob (`<refCode>/<rand>-<name>`) |
| File serving | `/api/files/...` and `/api/admin/files/...` route handlers | direct public Blob URLs |
| `Document.storedName` | filename on disk | removed |
| `Document.url`, `Document.pathname` | — | added (Blob URL + path) |
| Tests requiring DB | `tests/db.test.ts` runs against JSON file | removed (would need a real Upstash) |

Both branches share the same types, auth, refCode generator, PDF builder, admin middleware, and UI.

---

## 5. Public-URL caveat

`@vercel/blob` only supports `access: 'public'`. Uploaded documents are reachable by anyone with the URL. The URLs include a random component, but they are not gated. If sensitive documents are a real concern, proxy reads through an API route that checks the user/admin session before issuing a signed Blob URL — out of scope for this demo.
