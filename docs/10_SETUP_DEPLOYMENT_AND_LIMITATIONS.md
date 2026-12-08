# 10. Setup, Deployment, Known Limitations & Future Roadmap

Verified against `start.py`, `start.bat`, `start.sh`, `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`, `backend/app/auth.py`, `backend/app/database.py`, and `backend/app/main.py`.

---

## 1. Prerequisites & Environment Variables

### Required Runtimes
- **Python 3.12** (strictly checked by `start.py` and required for pinned backend wheels).
- **Node.js 22 LTS (`>= 22.12.0`)** or **Node.js 24 LTS** with `npm`.

### Environment Variable Reference

| Variable | Scope | Default Value | Verified Code Behavior |
| :--- | :--- | :--- | :--- |
| `CAMPUSVOICE_DATA_DIR` | Backend (`database.py`) | `backend/app` | Absolute directory storing `campusvoice.db` and private `uploads/`. Automatically migrates a legacy `civictrack.db` when `campusvoice.db` is absent, and refuses to overwrite if both exist. |
| `CAMPUSVOICE_JWT_SECRET` | Backend (`auth.py`) | Unset → random `secrets.token_urlsafe(48)` per process | Optional HS256 signing key. **Must be `>= 32` UTF-8 bytes if set** (setting a shorter or empty string raises `RuntimeError` at startup). Required for sessions to survive API restarts. |
| `CAMPUSVOICE_SECURE_COOKIE` | Backend (`auth.py`) | Unset (`False`) | Set to `"1"` for HTTPS deployments to add the `Secure` attribute to `campusvoice_session`. |
| `CAMPUSVOICE_ORIGINS` | Backend (`main.py`) | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated explicit CORS origin allowlist; wildcard `"*"` entries are ignored. |
| `CAMPUSVOICE_API_TARGET` | Frontend (`vite.config.js`) | `http://127.0.0.1:8000` | Upstream API target for Vite's `/api` dev and preview proxy. |
| `VITE_API_URL` | Frontend build (`client.js`, `.env`) | `""` (empty, same-origin `/api`) | Optional cross-origin API base URL embedded at build time (requires matching CORS & cookie configuration). |
| `CAMPUSVOICE_PLAYWRIGHT` / `CAMPUSVOICE_BROWSER_CHANNEL` / `CAMPUSVOICE_UI_URL` / `CAMPUSVOICE_SCREEN_DIR` / `CAMPUSVOICE_SCREENSHOT` | Frontend E2E (`frontend/tests/*.mjs`) | `"playwright"` / `"chrome"` / `"http://127.0.0.1:5173"` / unset / unset | Optional overrides for Playwright module path, browser channel (`chrome` or `msedge`), UI URL, screenshot directory (`ui-redesign.mjs`, `governance-smoke.mjs`), and single mobile screenshot output (`browser-smoke.mjs`). |

> **Configuration Note:** The backend reads OS process environment variables directly via `os.environ.get(...)` and does **not** load a `backend/.env` file (`python-dotenv` and `pydantic-settings` are intentionally unused). Only `frontend/.env` exists in the repository (defining an empty `VITE_API_URL=` default for same-origin `/api` proxying).

---

## 2. Local Launcher, Manual Setup & Optional Docker

### Option A: Supervised One-Command Launcher (Recommended)
`start.py` (wrapped by `start.bat` on Windows and `start.sh` on Linux/macOS) checks Python `3.12` and Node `>= 22.12`, probes loopback ports `8000` and `5173` (`SO_EXCLUSIVEADDRUSE` on Windows), provisions `backend/.venv` and `frontend/node_modules` if pins/lockfile diverge, runs `pip check`, optionally seeds demo fixtures (`--demo`), launches Uvicorn (`--no-access-log`) and Vite (`--strictPort`), polls `/api/health` and UI readiness, and terminates both children cleanly on `Ctrl+C`.

```powershell
# Windows (PowerShell)
$env:CAMPUSVOICE_DATA_DIR = Join-Path $env:TEMP ("campusvoice-demo-" + [guid]::NewGuid())
.\start.bat --demo
```
```bash
# Linux / macOS (Bash)
export CAMPUSVOICE_DATA_DIR="$(mktemp -d /tmp/campusvoice-demo-XXXXXX)"
bash start.sh --demo
```
*(Run without `--demo` to initialize only the SWSC department/category catalog without creating synthetic accounts or cases.)*

- **Web App:** `http://127.0.0.1:5173`
- **Swagger UI:** `http://127.0.0.1:8000/docs` | **Offline OpenAPI JSON:** `http://127.0.0.1:8000/openapi.json` | **Health:** `http://127.0.0.1:8000/api/health`

### Option B: Manual Setup & Interactive Admin Provisioning
```powershell
# Terminal 1 — Backend
$env:CAMPUSVOICE_DATA_DIR = Join-Path $env:TEMP ("campusvoice-demo-" + [guid]::NewGuid())
Set-Location backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe -m app.seed --demo   # OR: .\.venv\Scripts\python.exe -m app.seed --admin admin@swsc.edu.np
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-access-log

# Terminal 2 — Frontend
Set-Location frontend
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

### Option C: Optional Docker Compose (Unverified Runtime)
`docker-compose.yml` defines a `backend` service (`python:3.12-slim`, named volume `backend_data:/app/app`, `127.0.0.1:8000:8000`) and a `frontend` service (`node:22-alpine` build → `nginx:alpine`, `127.0.0.1:5173:80`, proxying `/api/` to `http://backend:8000` with `client_max_body_size 6m`).
```bash
docker compose up --build -d
docker compose exec backend python -m app.seed --demo
```
> **Verification Notice:** Docker runtime was unavailable in the Windows build environment; Docker Compose files were inspected for configuration syntax only and **remain unverified end-to-end**.

---

## 3. Known Prototype Limitations & Open Security Advisories

1. **No Institutional Identity Lifecycle:** Self-registration performs no SWSC enrollment verification, institutional email domain enforcement, SSO/OIDC login, email verification, password reset, MFA, or anti-mass-registration protection.
2. **Traffic & Token Limitations:** No refresh tokens, no distributed rate limiting or brute-force throttling on `/api/auth/login`, and no revocation list for ordinary logout (copied bearer tokens remain usable until the 2-hour expiry unless an administrator toggles the student's access via `session_version`).
3. **Storage & File Risks:** Local SQLite and `uploads/` rely on host OS file permissions without application-level encryption at rest, scheduled backups, data retention/purge jobs, EXIF metadata removal, or antivirus/malware scanning. SQLite's `BEGIN IMMEDIATE` writer lock limits horizontal multi-instance scaling.
4. **Published Dependency Security Advisories (Open):**
   - `starlette 0.38.6` (via `fastapi 0.115.0`): Multipart DoS advisory ([`GHSA-f96h-pmfr-66vw`](https://github.com/advisories/GHSA-f96h-pmfr-66vw)).
   - `python-multipart 0.0.9`: Multipart DoS advisory ([`GHSA-pp6c-gr5w-3c5g`](https://github.com/advisories/GHSA-pp6c-gr5w-3c5g)). *(Mitigated partially by the `5 MiB + 64 KiB` middleware ceiling, not resolved without upgrading.)*
   - `python-jose 3.3.0`: Published advisories ([`GHSA-cjwg-qfpm-7377`](https://github.com/advisories/GHSA-cjwg-qfpm-7377), [`GHSA-6c5p-j8vq-pqhj`](https://github.com/advisories/GHSA-6c5p-j8vq-pqhj)); CampusVoice restricts JWTs to symmetric `HS256` (avoiding JWE/OpenSSH paths), but migrating to a maintained library such as `PyJWT` is recommended.
   - Clean registry installation (`pip install` / `npm ci` against live registries) and vulnerability audits (`pip-audit` / `npm audit`) remain blocked/unexecuted in the offline build environment (`WinError 10013` / `ConnectionRefused`).
5. **Browser & Accessibility Gaps:** Automated UI verification ran on Chromium engines (Chrome and Edge) only; Firefox, Safari/WebKit, physical mobile hardware, screen readers (NVDA/JAWS/VoiceOver), and formal WCAG 2.2 AA certification remain outside tested scope.

---

## 4. Prioritized Production Readiness Roadmap

| Priority | Area | Concrete Engineering Action |
| :---: | :--- | :--- |
| **P0** | **Dependency & Advisory Remediation** | Upgrade `fastapi`/`starlette` and `python-multipart`, migrate `python-jose` to `PyJWT`, remove unused `framer-motion`/`date-fns`/`clsx` frontend dependencies, and run `pip-audit` + `npm audit` in CI. |
| **P0** | **Institutional Identity & Rate Limiting** | Integrate SWSC SSO (OIDC / Microsoft Entra ID / Google Workspace) or verified student IDs, enforce MFA for `staff`/`admin`, add login/registration rate limiting, and implement password recovery. |
| **P1** | **Production Database & Encrypted Storage** | Migrate SQLite to PostgreSQL (implementing `wilson_score` as an immutable SQL/PLpgSQL function and row-level locking), move attachments to encrypted object storage with ClamAV scanning and EXIF stripping, and enable HTTPS (`CAMPUSVOICE_SECURE_COOKIE=1`). |
| **P1** | **Operational Audit & Active Escalation** | Add an append-only `audit_logs` table for privileged admin/staff reads and mutations, plus scheduled email/SMTP notifications and automated SLA escalation alerts. |
| **P2** | **Semantic Intelligence & Multilingual Support** | Evaluate TF-IDF / sentence embeddings + room-entity matching for duplicate detection and support Nepali / Romanized Nepali grievance text on a real anonymized SWSC corpus. |
| **P2** | **Cross-Browser & Accessibility Certification** | Run formal WCAG 2.2 AA + screen-reader testing, add Firefox/WebKit Playwright runs, and optionally add CSV/PDF administrative report exports and controlled duplicate case merging. |
