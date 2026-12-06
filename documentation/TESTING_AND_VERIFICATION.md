# Testing and verification

Verification on December 4, 2026 used Windows, Python 3.12.14 in the existing backend venv, Node 24.22.1, and the installed frontend dependency tree. The API suite created disposable SQLite databases and restarted Uvicorn. The browser suite used a separate seeded database, isolated Chrome contexts, and fixture identities. Existing case data was outside all test data directories.

## Executed commands and results

| Command or check | Result |
| --- | --- |
| `backend/.venv/Scripts/python.exe -m pip check` | Exit 0. `No broken requirements found.` This checks installed compatibility. |
| From `backend`, `.venv/Scripts/python.exe -m compileall -q app tests evaluate_algorithms.py ../start.py` | Exit 0. Source compiles. |
| From `backend`, `.venv/Scripts/python.exe -m unittest discover -s tests -v` | Exit 0. `Ran 12 tests in 26.528s`, `OK`. Ten live-HTTP tests and two migration tests. |
| From `backend`, `.venv/Scripts/python.exe evaluate_algorithms.py` | Exit 0. Priority 18/18, Wilson 10/10 within 0.00001, duplicate 0.714 precision / 0.625 recall / 0.667 F1 at 0.68. |
| From `frontend`, `node node_modules/oxlint/bin/oxlint --format=default` | Exit 0. `Found 0 warnings and 0 errors.` 23 files. |
| From `frontend`, `node node_modules/vite/bin/vite.js build` | Exit 0. Vite 8.2.2 transformed 2,874 modules. Initial JS 456.80 kB and lazy dashboard JS 413.82 kB before compression. |
| Root `start.bat --demo` with an isolated data path | Started API and Vite, reported both URLs, and responded to health requests through the Vite proxy. Seed created seven accounts and six cases. |
| From `frontend`, `node tests/browser-smoke.mjs` with bundled Playwright path | Exit 0. Chrome A–F UI flow passed. Mobile check at 390 px found no horizontal overflow on My Complaints. No uncaught page errors. |
| From `frontend`, `node tests/ui-redesign.mjs` | 112 page/viewport combinations checked per browser in Chrome and Edge, with keyboard and chart checks. |
| From `frontend`, `node tests/governance-smoke.mjs` | Chrome and Edge verified profile persistence, public discussion, hide/restore, student suspension, and stale session invalidation. |
| `bash -n start.sh` using Git Bash | Exit 0. Shell syntax check. |
| `git -c core.safecrlf=false diff --check` | Exit 0. No tracked diff whitespace errors. |

## Scenario evidence

| Scenario | What ran |
| --- | --- |
| A | Real HTTP registration, login, college submission, generated reference, automatic assignment and same-name isolation. My Complaints survived refresh in Chrome. The HTTP suite restarted Uvicorn and recovered the case and timeline. |
| B | Student vote, switch, repeated and concurrent PUT, refresh and Uvicorn restart persistence, removal, SQL uniqueness, Wilson pagination and identical-score/time tie-breaking. Chrome exercised vote controls, sorting and navigation to page 2. |
| C | Staff queue, unrelated staff and student denials, lifecycle, official response, transition errors, owner timeline and owner-only read marking. Chrome repeated the valid path. |
| D | Admin-scoped statistics, office creation and rename, staff provision and assignment, reassignment, blocked incompatible routing and updated analytics. Chrome exercised management and the updated department count. |
| E | Search exclusion, role/direct-request denials, invisible votes, controlled owner/support/admin file access, invalid/oversized uploads, no private analytics or duplicate comparison, forced Student Welfare privacy. Chrome exercised private links and support processing. |
| F | Low and live-wire classifications, vote isolation, public duplicate suggestion, Wilson evaluation and live sorting. Chrome verified the score stayed at 84 while downvoted. |

Additional API checks cover JWT expiration, cookie flags, mutation header, CORS preflight, invalid passwords, bcrypt hash format, non-leaking validation messages, case edit/withdraw, FK and vote CHECK enforcement. The migration test uses the upstream schema and checks historic row/relationship preservation and idempotence.

## Registry and runtime limits

- With pip's verbose index check against `https://pypi.org/simple`, the network call failed with `[WinError 10013] An attempt was made to access a socket in a way forbidden by its access permissions`. The follow-on “No matching distribution” reflects a connection failure.
- `npm.cmd` was unavailable on PATH. In scratch, `bun install --ignore-scripts --no-progress` migrated a copy of the frontend lock and exited 1 with `ConnectionRefused downloading tarball`. The repo’s npm lock remained authoritative. `bun audit --audit-level high` exited 1 with `ConnectionRefused: audit request failed`.
- Docker execution, clean network installation, a native npm registry audit, an environment-wide Python advisory audit, and Bash runtime were unverified. There is no TypeScript check configured for the JSX application. Known dependency advisories remain open. [Security review](SECURITY_AND_PRIVACY.md)

## Reproduce

Use [setup](SETUP_AND_EXECUTION.md) to install dependencies in a network-enabled terminal. Backend tests require only the listed project dependencies and the Python standard library. Chrome smoke requires Chrome and Playwright supplied by the test environment. Set `CAMPUSVOICE_PLAYWRIGHT` to an absolute Playwright module path when using an existing local installation outside the frontend project. Start with `start.bat --demo` on a fresh test directory before the Chrome run. The test script can optionally capture a local mobile screenshot via `CAMPUSVOICE_SCREENSHOT`.

```powershell
Push-Location backend
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
.\.venv\Scripts\python.exe evaluate_algorithms.py
Pop-Location
Push-Location frontend
npm.cmd run lint
npm.cmd run build
node tests/browser-smoke.mjs
node tests/ui-redesign.mjs
node tests/governance-smoke.mjs
Pop-Location
```
