# Setup and execution

## Windows

Use Python 3.12 and Node.js 22 LTS (22.12+) or Node.js 24 LTS with npm. Prefer an existing compatible `backend/.venv`. From the root in PowerShell:

```powershell
$env:CAMPUSVOICE_DATA_DIR = Join-Path $env:TEMP ("campusvoice-demo-" + [guid]::NewGuid())
.\start.bat --demo
```

Use the same environment value for a restart. Use plain `.\start.bat` to start without demo fixtures. The launcher operates from project-relative paths, checks Python and Node, installs missing dependencies, waits for FastAPI and Vite, and prints both URLs. Ctrl+C stops both processes. Linux and macOS can use `bash start.sh --demo` with an isolated data directory.

Visit [CampusVoice](http://127.0.0.1:5173), [API health](http://127.0.0.1:8000/api/health), [Swagger UI](http://127.0.0.1:8000/docs) or [OpenAPI JSON](http://127.0.0.1:8000/openapi.json). Swagger UI assets may require internet. Use the raw schema offline.

## Manual install in a normal network-enabled PowerShell

In the backend terminal, start at the repository root:

```powershell
$env:CAMPUSVOICE_DATA_DIR = Join-Path $env:TEMP ("campusvoice-demo-" + [guid]::NewGuid())
Set-Location backend
if (-not (Test-Path .venv\Scripts\python.exe)) { py -3.12 -m venv .venv }
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe -m app.seed --demo
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-access-log
```

In a second terminal, start at the repository root:

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

A stale or incompatible venv should be moved aside before creating a new Python 3.12 one. Use `python -m venv .venv` if the Python launcher is absent and `python --version` confirms 3.12. A normal database uses `python -m app.seed --admin admin@example.com` from `backend` with the venv interpreter. That command prompts for a new password. Account seeding and administrator provisioning are separate commands.

| Variable | Default and use |
| --- | --- |
| `CAMPUSVOICE_DATA_DIR` | Persistent database and upload folder. Precedence over legacy `CIVICTRACK_DATA_DIR`. Without either, backend files use `backend/app`. |
| `CAMPUSVOICE_JWT_SECRET` | Optional secret of at least 32 UTF-8 bytes supplied via environment. Default is a random process-local signing key. Default sessions must sign in again after API restart. |
| `CAMPUSVOICE_SECURE_COOKIE` | Set to `1` for HTTPS. Local HTTP uses the default. |
| `CAMPUSVOICE_ORIGINS` | Comma-separated origins. Default localhost and 127.0.0.1 on port 5173. |
| `CAMPUSVOICE_API_TARGET` | Vite proxy target, defaults to `http://127.0.0.1:8000`. |
| `VITE_API_URL` | Empty by default for the same-origin proxy. Nonempty builds require a compatible cookie and origin configuration. |

## Optional Docker Compose

```sh
docker compose up --build -d
docker compose exec backend python -m app.seed --demo
```

The `backend_data` volume is retained. Demo seeding works only if it contains no user or complaint records. Nginx serves the frontend on port 5173 and forwards API calls to the backend container. Docker was unavailable for runtime verification in the work environment.

## Verification and installation blockers

The compatible local venv and installed frontend tree worked. PyPI was blocked by `[WinError 10013]` while opening the registry socket. The npm CLI was missing in the work environment. A scratch Bun install against the npm lock returned `ConnectionRefused downloading tarball` and its advisory check returned `ConnectionRefused: audit request failed`. A clean registry install and a full advisory run need a normal PowerShell terminal with network access. The commands above use the pinned requirements and frontend npm lock. [Verification ledger](TESTING_AND_VERIFICATION.md)
