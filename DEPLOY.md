# Deploying the GIE portal

The portal runs in Docker on the shared server, next to MIDI and the other projects.
One script, `./deploy.sh`, installs it the first time and updates it afterwards.

## Ports

Only **one port** is opened on the server. Everything else stays inside Docker.

| Part | Port on the server | Inside Docker |
|---|---|---|
| Website and admin (nginx) | **3003** (`GIE_PORT`) | 80 |
| Website (Next.js) | not opened | 3000 |
| API (Express) | not opened, reached through nginx at `/api` and `/uploads` | 4000 |
| Database (PostgreSQL 16) | not opened | 5432 |

Other projects on the server use 80, 443, 3001, 3002, 3004–3007, 4004–4007, 5004, 5005,
8082, 8084–8086 and 9007. GIE takes the free "3" set.

- Website: `http://<server-ip>:3003`
- Admin: `http://<server-ip>:3003/en/access/identity/gateway`

## First install

**1. On your computer: pack the content** (database, images and PDFs):

```bash
./scripts/export-local-data.sh        # creates deploy-data/gie_portal.sql.gz and files.tar.gz
```

**2. Put the project on the server**, in `~/gie-portal`. Either clone it from GitHub
(`git clone https://github.com/Minster-of-Mining-and-Minerals/gie-portal.git`), or copy the
folder without `node_modules` and `.next`.

**3. Copy the packed content** into the project folder on the server:

```bash
scp -r deploy-data server-mom@<server-ip>:~/gie-portal/
```

**4. On the server: run the script**

```bash
cd ~/gie-portal
chmod +x deploy.sh scripts/*.sh
./deploy.sh
```

On the first run it asks for the server address (it suggests one) and the port (3003). It then
writes `.env` with new random passwords. It loads `deploy-data/` into the empty database,
builds the website and API, and starts everything. The first build takes about 5–10 minutes.

Without `deploy-data/` the site starts empty. Then create the first admin:

```bash
./deploy.sh create-admin you@example.com "Your Name"
```

## Updating

Get the new code (`git pull`, or copy the changed files), then run:

```bash
./deploy.sh
```

It backs up the database first, rebuilds, and restarts. Content, uploads and settings are kept.
New database changes (migrations) are applied automatically when the API starts.

## Everyday commands

| Command | What it does |
|---|---|
| `./deploy.sh status` | What's running, and the site's address |
| `./deploy.sh logs backend` | Follow the API's log (also `frontend`, `nginx`, `db`, `backup`) |
| `./deploy.sh backup` | Back up the database and files now |
| `./deploy.sh restore backups/db/<file>.sql.gz` | Put a database backup back (asks first) |
| `./deploy.sh create-admin <email> "Name"` | Create an admin, or reset a forgotten admin password |
| `./deploy.sh stop` | Stop GIE; data is kept |

## Where the data lives

| What | Where | Backed up |
|---|---|---|
| Database | Docker volume `gie_postgres_data` | Daily at 02:00 into `backups/db/`, kept 14 days |
| Uploaded images and files | `backend/uploads/` | Weekly (Sunday) into `backups/files/`, last 4 kept |
| Publication, map and report files | `backend/storage/` | Same, weekly |
| Settings and secrets | `.env` (keep it private) | Not backed up: keep a copy somewhere safe |

Copy `backups/` to another machine now and then. A backup on the same disk doesn't help if the disk fails.

**Never run** `docker compose down -v` or `docker volume prune`: they delete the database.

## Settings (`.env`)

| Setting | Meaning |
|---|---|
| `GIE_PORT` | The port opened on the server (3003) |
| `GIE_PUBLIC_URL` | The address people type, e.g. `http://10.100.14.6:3003`. It's built into the website, so run `./deploy.sh` again after changing it |
| `DB_PASSWORD`, `JWT_SECRET`, `AUTH_SECRET` | Created randomly on the first run. Don't change them later: changing `DB_PASSWORD` locks the API out of the database, and the secrets sign everyone out |
| `EMAIL_*` | Mail server for password reset codes. Empty means no email |
| `BACKUP_KEEP_DAYS`, `AUDIT_RETENTION_DAYS` | How long database backups (14) and audit log entries (730) are kept |

## If something goes wrong

- **"Port 3003 is already used"**: set another free port in `.env` (`GIE_PORT`, and the same port in `GIE_PUBLIC_URL`), then run `./deploy.sh`.
- **The site doesn't answer after the build**: the script prints the last log lines. See more with `./deploy.sh logs backend`.
- **`bash\r: No such file or directory`**: the scripts were copied with Windows line endings. Fix them with `sed -i 's/\r$//' deploy.sh scripts/*.sh`.
- **Images missing, or sign-in fails after changing the address**: `GIE_PUBLIC_URL` must match the address in the browser exactly, port included. Fix it and run `./deploy.sh`.
