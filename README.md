# Aperture & Co. — website

The public site (Home, Packages, Gallery, About, Contact) and its editor at `/admin`,
on one Cloudflare Worker. Design: Doop canvas `AtzBDn_l_c`.

- **Content** — every heading, paragraph and photo placement, plus packages, add-ons,
  questions and enquiries — lives in Cloudflare D1 (`aperture-co`).
- **Photos** live in Cloudflare R2 (`aperture-co-media`). The editor resizes uploads in
  the browser to three sizes (2400 / 1200 / 480 px) before sending them.
- Anything left empty in the editor is hidden on the site, so the site never shows a
  placeholder.

## Editing the site

Sign in at `/admin` with the owner account.

| Section | What it edits |
|---|---|
| Enquiries | Contact-form requests. Mark them replied or archived; reply by email. |
| Page text | Every page's copy and which photo goes where, plus business details. |
| Photos | Upload, describe, categorise, set the crop focus, reorder, hide from the Gallery. |
| Packages / Add-ons / Questions | Prices and what's included. Questions without an answer stay hidden. |
| Account | Change the password (signs out other devices). |

## First-time setup

1. In the Cloudflare dashboard, enable **R2**, then create the bucket:
   `npx wrangler r2 bucket create aperture-co-media`
2. Add a one-time setup secret: `npx wrangler secret put SETUP_TOKEN` (24+ random characters).
3. Deploy (below), then open `/admin/setup?token=<SETUP_TOKEN>` and create the owner
   account. The link stops working once an account exists.
4. Seed the design's content and photos once: `node scripts/seed.mjs && scripts/seed-upload.sh --remote`

## Deploying

Merging to `main` runs `.github/workflows/deploy.yml`: typecheck, tests, D1 migrations,
then `wrangler deploy`. It needs two repository secrets: `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ACCOUNT_ID`.

## Local development

```sh
npm install
npx wrangler d1 migrations apply aperture-co --local
node scripts/seed.mjs && scripts/seed-upload.sh --local
echo "SETUP_TOKEN=$(openssl rand -hex 24)" > .dev.vars
npm run dev   # http://localhost:8787, then /admin/setup?token=… from .dev.vars
npm test && npm run typecheck
```

## Security notes

- Passwords: PBKDF2-SHA256 (100,000 rounds, random salt). Sessions are random tokens stored
  only as SHA-256 hashes; cookies are HttpOnly, Secure, SameSite=Strict.
- Admin writes must come from the site's own origin. Failed sign-ins are limited per IP.
- The contact form has a honeypot and a per-IP hourly limit. IPs are stored only as hashes.
- Strict Content-Security-Policy; the admin is `noindex`.
