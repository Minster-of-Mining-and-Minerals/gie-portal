# GIE Portal

Public website and admin CMS of the **Geological Institute of Ethiopia (GIE)**: **PostgreSQL**, **Node.js/Express API**, and **Next.js** frontend, in English and Amharic.

The portal started from the Ministry of Mines (MoM) website codebase and borrows ideas from the MIDI portal; it has its own database (`gie_portal`), branding and content modules.

You can run everything with **Docker Compose** or run **backend** and **frontend** locally against a Postgres instance.

---

## What's in the site

### Public pages

| Section | URL (prefix `/en` or `/am`) | Content comes from |
|---|---|---|
| Home | `/` | Hero slides, latest news, banner card, partners (admin) |
| About GIE | `/about` | One page: who we are, history, leadership, mission, vision and values |
| Services | `/services/drilling`, `/laboratory`, `/geoscience-data`, `/consultancy` | Service pages (admin → Service pages) |
| Products | `/products/publications`, `/products/geological-maps`, `/products/reports` | Publications, maps and reports modules (admin) |
| Geological research | `/research/[department]` | Research department pages |
| News | `/news` | News (admin) |
| Contact | `/contact` | Contact form and map; tenders and vacancies are linked from the footer Quick Links |

Publications open in their own page with an online reader ("Read online"); geological maps open in a modal viewer.

### Admin (`/en/admin`)

Hero section (home slides), news, about (backgrounds, leadership, strategies), service pages, publications, maps, reports, contacts, footer, tenders, vacancies, users and system settings.

### Branding

| File | Use |
|---|---|
| `frontend/public/gie-logo.png`, `gie-logo-192.png` | GIE logo (navbar, social previews) |
| `frontend/src/app/favicon.ico`, `frontend/public/favicon.ico` | Browser-tab icon: the centre of the logo (map and "GIE") so it stays readable at 16–48px |
| `frontend/src/app/icon.png`, `apple-icon.png` | Larger icons with the full logo (home screens) |

Files in `frontend/src/app/` take priority over those in `public/` for the icons Next.js links in the page head.

Colours follow the logo palette (golden and earth tones), defined as Tailwind tokens (`golden-dark`, `golden-classic`, `golden-soft`, `earth-dark`, …). They are HSL CSS variables, so Tailwind's opacity modifier (`bg-golden-classic/40`) does not work on them; use an arbitrary colour such as `bg-[rgba(228,180,83,0.4)]`.

---

## Prerequisites

**Docker (recommended for full stack)**

- [Docker](https://docs.docker.com/get-docker/)
- [Docker Compose](https://docs.docker.com/compose/install/)

**Local development (without Docker)**

- Node.js 20+
- PostgreSQL 16+
- npm

---

## Project structure

```
gie-portal/
├── backend/          # Express API, uploads, Sequelize
│   └── seeders-sample/   # dev/demo sample content (never in production)
├── frontend/         # Next.js app (public site + admin)
├── docker-compose.yml
├── .env.example      # Docker Compose overrides (root)
├── backend/example.env
└── frontend/example.env
```

---

## Environment variables

Copy the example files and adjust for your machine. **Do not commit real `.env` files** (they are gitignored).

### Root `.env` (Docker Compose)

Used by `docker-compose.yml` for shared secrets:

```bash
cp .env.example .env
```

| Variable | Purpose |
|---|---|
| `AUTH_SECRET` | NextAuth session signing (frontend container) |
| `JWT_SECRET` | API JWT signing (backend container) |
| `DB_USER` / `DB_PASSWORD` / `DB_NAME` | Postgres credentials |

Generate strong secrets:

```bash
openssl rand -base64 48
```

Use the **same value** for `AUTH_SECRET` and `NEXTAUTH_SECRET` in the frontend env (see below).

### Backend `backend/.env`

```bash
cp backend/example.env backend/.env
```

Key variables:

| Variable | Purpose |
|---|---|
| `JWT_SECRET` | Signs login API tokens |
| `DB_*` | Database connection |
| `EMAIL_*` | Password reset / notifications |
| `FRONTEND_URL` | CORS and email links |
| `PORT` | API port (default `4000`) |
| `AUDIT_RETENTION_DAYS` | Days audit log entries are kept before nightly removal (default `730`, at least `30`) |

### Frontend `frontend/.env`

```bash
cp frontend/example.env frontend/.env
```

| Variable | Purpose |
|---|---|
| `AUTH_SECRET` | NextAuth (must match `NEXTAUTH_SECRET`) |
| `NEXTAUTH_SECRET` | NextAuth fallback secret |
| `NEXT_PUBLIC_BASE_URL` | API base URL (e.g. `http://localhost:4000/api`) |
| `NEXT_PUBLIC_FILE_URL` / `NEXT_PUBLIC_BASE` | Static files & uploads base |
| `NEXT_PUBLIC_FRONTEND_URL` | Public site URL |

**Local example**

```env
NEXT_PUBLIC_BASE_URL=http://localhost:4000/api
NEXT_PUBLIC_FILE_URL=http://localhost:4000
NEXT_PUBLIC_BASE=http://localhost:4000
NEXT_PUBLIC_FRONTEND_URL=http://localhost:3000
AUTH_SECRET=<generate-with-openssl>
NEXTAUTH_SECRET=<same-as-AUTH_SECRET>
```

---

## Authentication routes

Admin login and password flows use the **identity gateway** (not `/login`):

| Page | URL |
|---|---|
| Login | `/en/access/identity/gateway` |
| Forgot password | `/en/access/identity/gateway/forgot-password` |
| Change password | `/en/access/identity/gateway/change-password` |

Legacy `/login` redirects to the public homepage. Unauthenticated access to `/admin/*` redirects to the gateway login.

---

## Run with Docker Compose

From the repository root:

```bash
docker compose up -d --build
```

**URLs (default local mapping via nginx in production; direct container ports in dev)**

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:4000 |
| Uploads | http://localhost:4000/uploads/... |

### Database setup (Docker)

Migrations run automatically when the backend container starts. To run manually:

```bash
docker exec -it gie_backend npm run migrate
docker exec -it gie_backend npm run seed
```

For sample content, see [Sample data](#sample-data-devdemo-only).

### Image reprocessing (Docker)

After migrations, generate WebP variants for **existing** uploads:

```bash
docker exec -it gie_backend npm run reprocess-attachments
```

---

## Run locally (without Docker)

### 1. Database

Create a Postgres database matching `DB_NAME` in `backend/.env` (default `gie_portal`).

### 2. Backend

```bash
cd backend
npm install
npm run migrate
npm run seed          # optional initial data
npm run dev           # http://localhost:4000
```

For sample content, see [Sample data](#sample-data-devdemo-only).

### 3. Frontend

```bash
cd frontend
npm install
npm run dev           # http://localhost:3000
```

### 4. Image reprocessing (local)

With Postgres running and migrations applied:

```bash
cd backend
npm run reprocess-attachments
```

---

## Sample data (dev/demo only)

Sample seeders live in `backend/seeders-sample/` and are **never** run in production.

| Command | What it does |
|---|---|
| `npm run seed:sample:library` | Adds sample publications and reports (with small sample PDFs) so the Products pages can be seen working. Re-running replaces only these rows. |
| `npm run seed:sample:library:undo` | Removes exactly those sample rows and PDFs. |
| `npm run seed:sample` | Runs **every** sample seeder, including the home page sample content. |
| `npm run seed:sample:undo` | Undoes every sample seeder. |

> **Warning:** `npm run seed:sample` replaces home page content (sliders, cards and similar rows). If anyone has edited that content in the admin, those edits are lost. To add only publications and reports, use `seed:sample:library`.

Sample entries are invented: their reference and report numbers start with `SAMPLE-`, no authors are named, and every PDF says "Sample document". **Run `npm run seed:sample:library:undo` before going live.**

---

## Image uploads & performance

Uploaded **images** (JPEG, PNG, WebP) are processed on the server with **Sharp** and stored as WebP variants:

| Variant | Max width | Typical use |
|---|---|---|
| `thumb` | 400px | Cards, lists, admin thumbnails |
| `medium` | 1200px | Detail sections, previews |
| `large` | 2400px | Hero banners, full-width |

Files are stored under:

```
uploads/attachments/{attachment_id}/
  thumb.webp
  medium.webp
  large.webp
  original_<name>.jpg   # kept for reference / download
```

**PDFs, documents, audio, and video** are stored as a single file (no resizing).

### Frontend usage

Use `getImageUrl(attachment, size)` from `frontend/src/utils/fileUrl.ts`:

```ts
getImageUrl(gem.attachment, "large")   // public display (default)
getImageUrl(attachment, "large")       // admin preview
```

If variants are missing (old uploads), the helper falls back to `file_path`.

### When to run reprocess

Run `npm run reprocess-attachments` when:

- Setting up a fresh environment with existing upload data
- Deploying the image pipeline for the first time on production
- Restoring uploads from a backup that predates variants

**New uploads** are processed automatically; reprocess is only needed for older files.

---

## Useful commands

### Docker

```bash
docker compose stop          # stop containers
docker compose down          # stop and remove containers
docker compose down -v       # also remove DB volume (wipes data)
docker compose logs -f       # all logs
docker compose logs -f backend
```

### Backend

```bash
npm run dev                  # development server
npm run migrate              # apply Sequelize migrations
npm run migrate:undo         # undo last migration
npm run seed                 # run seeders
npm run seed:production      # production permissions seeder only
npm run admin                # create the admin user (admin-seeder.js)
npm run seed:sample:library  # sample publications and reports (see Sample data)
npm run seed:sample:library:undo
npm run reprocess-attachments  # build WebP variants for existing images
npm run db:export            # export the database (scripts/db-export.js)
npm run db:import            # import a database dump (scripts/db-import.js)
```

### Frontend

```bash
npm run dev                  # development server
npm run build                # production build
npm run start                # production server (after build)
npm run lint                 # ESLint
```

---

## Production deploy

See **[DEPLOY.md](./DEPLOY.md)** for the full server rollout.

> **Note:** DEPLOY.md and the summary below were written for the Ministry of Mines server (`www.mom.gov.et`, branch `website-update`). Update the domain, branch and snapshot steps for the GIE server before deploying.

**Quick summary (MoM rollout)**

1. **Git:** push/pull `website-update` — includes upgraded `backend/db-snapshot.sql`.
2. **SCP:** copy `backend/deploy-uploads.tar.gz` (~1.8 GB) to the server separately (too large for GitHub).
3. **Server:** `chmod +x scripts/deploy-production.sh && ./scripts/deploy-production.sh`

Uploads persist via `./backend/uploads` volume mount in `docker-compose.yml`.

---

## Production notes

- Set strong `JWT_SECRET`, `AUTH_SECRET`, and `DB_PASSWORD` via server env or secrets manager — never use placeholder values.
- Ensure `NEXT_PUBLIC_*` URLs match the GIE public domain.
- Remove the sample library first: `npm run seed:sample:library:undo`.
- After deploy, run migrations and `reprocess-attachments` once if upgrading from a version without image variants.
- Uploads are served from `/uploads` with long-lived cache headers for images.

---

## Troubleshooting

| Issue | Check |
|---|---|
| Login redirect loop | `AUTH_SECRET` / `NEXTAUTH_SECRET` match and backend is reachable |
| Images still slow | Run `reprocess-attachments`; confirm network loads `.webp` not huge `.jpg` |
| Migration fails | Postgres running; `DB_*` in `backend/.env` correct |
| Sharp error in Docker | Rebuild backend image after dependency changes |
| Images from the API don't show (400 from `/_next/image`) | Next.js 16 won't optimise images from `localhost:4000`; use `unoptimized` on `next/image` (the backend already serves resized WebP) |
| Old tab icon still showing | Browsers cache favicons; hard refresh (Ctrl+F5) |
| API crashes with `EADDRINUSE` after a nodemon restart | The old process still holds port 4000; save any backend file (e.g. touch `app.js`) to restart again, or stop the old process |

For full env templates, see `backend/example.env`, `frontend/example.env`, and `.env.example`.
