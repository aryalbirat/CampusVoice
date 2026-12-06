# Setup and execution

Use a fresh local copy and synthetic accounts/data. The application's SQLite database path is tied to the location of `backend/app`, so a separate disposable copy isolates all writes. These commands describe the inspected project. The [audit run](TESTING_AND_VERIFICATION.md) records why a full install and smoke test could not complete.

## Prerequisites

| Requirement | Version or reason |
| --- | --- |
| Git | Obtain a checkout and review baseline. |
| Python | Use **3.12** to match the backend Docker image and pinned dependencies. Python 3.10+ syntax is used, and broader interpreter compatibility was not verified. |
| Node and npm | Use Node **22 LTS at least 22.12**, or Node 24 LTS, with the bundled npm. Vite and its React plugin advertise `^20.19.0 || >=22.12.0`. Node 18 from the parent README is below that floor. |
| Package access | PyPI or an approved wheel cache, npm registry or a trusted local npm mirror. |
| Ports | Local 8000 for API and 5173 for the dev SPA. |

Run backend and frontend commands in different terminals. Below uses Windows PowerShell. On Linux/macOS substitute `python3.12`, `.venv/bin/python` and `export VITE_API_URL=http://127.0.0.1:8000`.

## Backend install and initialization

From the repository root of the disposable copy:

```powershell
Set-Location backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Use `python -m venv .venv` if `python --version` already shows 3.12 and `py` is unavailable. Calling the environment interpreter directly avoids activation-policy issues. Import of `app.main` creates missing tables at `backend/app/civictrack.db`. On a clean start the category list is empty. There are no schema migrations to run. Existing databases require an explicit schema migration strategy before adopting future model changes.

**Seed behavior.** `python -m app.seed` invokes `drop_all` and recreates the complaint database and demo records. Both launch scripts invoke it and overwrite frontend `.env`. The backend Docker command invokes it every startup. Keep these reset paths away from any stored project data. This audit did not run them. [Seed](../backend/app/seed.py#L12), [Dockerfile](../backend/Dockerfile), [launchers](../start.bat)

## Frontend install and environment

From the repository root in a second terminal:

```powershell
Set-Location frontend
npm ci
$env:VITE_API_URL = 'http://127.0.0.1:8000'
npm run dev -- --host 127.0.0.1 --port 5173
```

| Setting | Location and behavior |
| --- | --- |
| `VITE_API_URL` | Only app environment variable found. Set it before startup/build or in ignored `frontend/.env.local`. It is exposed to the browser as the Axios base. The tracked `frontend/.env` sets a local URL and the code fallback is `http://localhost:8000`. |
| SQLite path | `backend/app/database.py` derives a local path and has no env override. |
| Signing key | `backend/app/auth.py` uses a source literal. There is no supported environment setting for it in this revision. |
| CORS | Configured in `backend/app/main.py`. No env-based origin list exists. |

Use `http://127.0.0.1:5173/` for the SPA, `http://127.0.0.1:8000/api/health` for the service marker, `http://127.0.0.1:8000/docs` for Swagger and `http://127.0.0.1:8000/openapi.json` for the JSON contract. Launch from the `frontend` folder with its own lockfile. The root lock is an empty scaffold. Changing `VITE_API_URL` for an existing build requires rebuilding.

## Add demo data without a reset

1. Run initial startup on the disposable database and stop Uvicorn with Ctrl+C. Open `.\.venv\Scripts\python.exe` interactively from `backend`.
2. Enter the example below once on the fresh database. Supply new synthetic passwords when prompted. It uses the current ORM to add a test category and two elevated accounts because the public registration endpoint always sets `citizen`.
3. Restart the backend. Register the student through the SPA, using a new synthetic address under `example.com` and unique name. Use the staff and admin accounts on the same login page.

```python
from getpass import getpass
from app import auth, models
from app.database import SessionLocal

db = SessionLocal()
db.add_all([
    models.Category(name="Facilities Demo", base_weight=48, department="Facilities Demo"),
    models.Category(name="Grounds Demo", base_weight=16, department="Grounds Demo"),
    models.User(
        name="Demo Staff", email="staff@example.com", role=models.RoleEnum.staff,
        department="Facilities Demo", hashed_password=auth.hash_password(getpass("Synthetic staff password: ")),
    ),
    models.User(
        name="Demo Admin", email="admin@example.com", role=models.RoleEnum.admin,
        hashed_password=auth.hash_password(getpass("Synthetic admin password: ")),
    ),
])
db.commit()
db.close()
```

This example is a local fixture recipe. It does not describe a user-management feature. The bundled CivicTrack seed inserts municipal categories and demo accounts, so mixing both methods changes the intended demo baseline.

## Build, lint and test commands

From `frontend` run `npm run build` for `dist/`, `npm run preview -- --host 127.0.0.1` to serve the build locally and `npm run lint` for Oxlint. No `npm test` or TypeScript command is defined. Frontend locking is via npm. The repository has no Python test command or automated test files. `python -m compileall -q app` from `backend` checks syntax only and writes bytecode. Follow the [demonstration script](PROJECT_DEMONSTRATION.md) for an end-to-end smoke test.

Docker Compose describes backend `8000` and frontend `5173` with an Nginx SPA fallback. The configured backend volume spans `/app/app` and can retain source alongside data. The default backend image invokes the destructive seed at startup, so the manual workflow above is the safer local demo path. The Vercel rewrite applies to SPA routing and does not deploy the backend.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Node engine error | Compare `node --version` with the Vite engine above. Run npm from `frontend`. |
| Missing `uvicorn`, `vite` or `oxlint` | Confirm dependency installation succeeded and use the correct venv/project folder. A registry refusal requires an approved dependency cache or network. |
| Standalone front page, no data | Open API health locally, check `VITE_API_URL` and restart Vite. Check the browser's Network tab and API logs. |
| Category list empty / 404 Category not found | Insert fixtures in the same disposable backend copy that is currently serving the API. |
| Cannot log in as staff or admin | Create those synthetic role records in the same database. Registration creates citizens only. |
| Swagger authentication form fails | Login expects JSON. Obtain a token with the JSON login call and attach it in the HTTP client. |
| My Reports empty after successful intake | The current UI name filter does not match the server's signed-in reporter values. Use the reference search and detail link in the demo. |
| Port already in use | Identify the existing local process or choose free ports. Keep frontend API URL consistent with the backend port. |
| Fresh code but stale/mismatched schema | Confirm which backend folder and database are in use. Use a new isolated copy for demo initialization. Preserve any existing database. |
