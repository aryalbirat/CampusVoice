# 09. Testing, Verification & Experimental Results

Every backend unit test, dependency check, algorithm benchmark, frontend linter run, and production build marked **Live-verified** below was executed directly against the current repository state (Python `3.12.14`, Node.js `v22.23.1`). Browser end-to-end runs (`browser-smoke.mjs`, `ui-redesign.mjs`, `governance-smoke.mjs`) and launcher/Bash syntax checks marked **Recorded (Dec 4, 2026)** are preserved from the verified project execution ledger and were not re-launched against a live browser during the documentation consolidation pass.

---

## 1. Master Verification Ledger

| Suite / Command | Scope Covered | Measured Output & Metrics | Verification Basis |
| :--- | :--- | :--- | :--- |
| **`python -m unittest discover -s tests -v`** (from `backend/`) | **13 tests:** 10 live-HTTP + SQLite tests against real Uvicorn subprocess + 3 SQLite additive & legacy DB file migration tests. | **13 / 13 PASS (`OK`)** in `25.062 s`. Exit `0`. | **Live-verified** |
| **`python evaluate_algorithms.py`** (from `backend/`) | 18 priority cases, 16 labeled duplicate pairs (`0.55`, `0.68`, `0.78`), 10 Wilson distributions. | Priority **18/18**; Wilson **10/10** (`≤ 0.00001`); Duplicate at `0.68`: **P=0.714, R=0.625, F1=0.667**. Exit `0`. | **Live-verified** |
| **`python -m pip check` & `compileall`** (from `backend/`) | Installed `.venv` dependency compatibility & Python bytecode compilation (`app`, `tests`, `evaluate_algorithms.py`, `start.py`). | `No broken requirements found.` Bytecode compile exit `0`. | **Live-verified** |
| **`npm run lint`** (`oxlint 1.81.0`, from `frontend/`) | 104 lint rules (`react`, `oxc`, `react/rules-of-hooks`, `react/only-export-components`) across **34 files**. | **0 warnings, 0 errors** in `92 ms`. Exit `0`. | **Live-verified** |
| **`npm run build`** (`vite 8.2.2`, from `frontend/`) | Full client production bundle & lazy route chunking verification. | **2,482 modules** transformed in `14.12 s`. Initial JS `376.75 kB` (`115.60 kB` gzip), lazy `Dashboard` JS `400.92 kB` (`114.28 kB` gzip), CSS `37.00 kB` (`8.73 kB` gzip), WebP `180.66 kB`. Exit `0`. | **Live-verified** |
| **`node tests/browser-smoke.mjs`** (Chrome headless) | Scenarios **A–F** end-to-end UI + `390 px` mobile overflow & drawer check. | **PASS** (Scenarios A–F + `390 px` mobile check, `0` uncaught `pageerror`). Exit `0`. | Recorded (Dec 4, 2026) |
| **`node tests/ui-redesign.mjs`** (Chrome & Edge) | **16 page/role routes × 7 widths** (`1920`, `1440`, `1280`, `1024`, `768`, `390`, `360 px`) = **112 checks/browser**, skip-link & dialog Escape focus restoration, nonzero Recharts widths, inline voting, filters, password toggle, `503` loading/error states, **9 WCAG contrast pairs**. | **112/112 checks PASS** per browser (Chrome & Edge), 9/9 contrast pairs PASS, `0` `pageerror`. Exit `0`. | Recorded (Dec 4, 2026) |
| **`node tests/governance-smoke.mjs`** (Chrome & Edge) | Study profile persistence across contexts, anonymous owner discussion protection, live comment counts, hide/restore moderation, student suspension invalidating 2 active sessions (`401`), reinstatement requiring fresh login, `360 px` overflow check. | **PASS** in Chrome & Edge (`0` `pageerror`). Exit `0`. | Recorded (Dec 4, 2026) |
| **Launcher & Shell (`start.bat --demo`, `bash -n start.sh`)** | Windows launcher startup, demo seeding (7 accounts, 6 cases), `/api/health` via Vite proxy, Bash syntax. | **PASS** (`start.bat --demo` with installed local deps; `bash -n start.sh` exit `0`). | Recorded (Dec 4, 2026) |
| **Docker Compose & Clean Registry Audit** | `docker compose up --build`, clean PyPI/npm downloads, `pip-audit` / `npm audit`. | **Not verified** (Docker unavailable locally; PyPI/registry network blocked during build). | Open / Unverified |

---

## 2. Detailed Backend Automated Test Coverage (`13 / 13` Live-Verified)

| Test Module & Method | Scenarios & Security/Integrity Invariants Verified |
| :--- | :--- |
| `test_migration.py :: test_additive_upgrade_preserves_archive_and_relations` | Loads legacy v0 `legacy_schema.sql` into `civictrack.db`, seeds legacy user/officer/category/complaint/update/IP-upvote rows, runs `initialize_database()` twice (idempotence), verifies automatic file migration to `campusvoice.db`, `PRAGMA user_version == 2`, `PRAGMA foreign_key_check == []`, backfilled department FKs, anonymous redaction, preserved `upvotes`, and 7 categories (`1` legacy + `6` SWSC). |
| `test_migration.py :: test_version_one_upgrade_preserves_demo_votes_and_departments` | Downgrades a seeded `campusvoice.db` to simulated `v1` (drops v2 tables/columns, renames `Facilities` → `Legacy Facilities`, sets `user_version = 1`), runs `initialize_database()` twice, confirms `user_version == 2`, `foreign_key_check == []`, preserved accounts/votes/renamed office, and `is_active = 1, session_version = 0` defaults. |
| `test_migration.py :: test_conflicting_legacy_and_current_databases_are_not_overwritten` | Places both `campusvoice.db` and `civictrack.db` in the same `CAMPUSVOICE_DATA_DIR`, runs `initialize_database()`, and confirms it exits non-zero with an actionable conflict error while leaving both files completely untouched. |
| `test_workflows.py :: test_a_registration_login_ownership_and_restart` | Rejects `role="admin"` escalation (`422`), registers student (`201`), rejects case-insensitive duplicate email (`409`), rejects bad password (`401`), files anonymous complaint (`SWSC-YYMM-...`, auto-routed to `Facilities`), proves same-name account isolation on `/mine`, restarts Uvicorn + confirms `--demo` skips populated DB + verifies SQLite persistence. |
| `test_workflows.py :: test_b_vote_switch_remove_duplicate_prevention_and_ranking` | Blocks guest (`401`), self-vote (`403`), and boolean `True` (`422`); tests upvote, **3 concurrent threaded `PUT` requests** enforcing 1 row, switch (`+1 → -1`), survival across Uvicorn restart, idempotent `DELETE`, SQLite single-row count, cross-page SQL Wilson pagination, and identical-timestamp/score `id DESC` tie-breaking. |
| `test_workflows.py :: test_c_department_resolution_timeline_and_notifications` | Confirms staff queue listing, denies unrelated IT officer & owner (`403`), blocks skipping transitions `pending → resolved` (`409`) and reopening resolved (`409`), completes `acknowledged → in_progress → official comment → resolved`, verifies `resolved_at`, ensures guest sees `updates=[]`, checks 4 owner notifications and `404` on cross-student mark-read. |
| `test_workflows.py :: test_d_admin_departments_staff_and_analytics` | Blocks student admin/analytics access (`403`), creates & renames office (`Learning Access` → `Learning Services`), rejects `NOCASE` duplicate (`409`), creates staff (confirming no `hashed_password` leak) and reassigns staff, blocks non-admin reassignment (`403`) and public→restricted reassignment (`409`), reassigns case preserving `priority_score`, confirms updated analytics & queue search. |
| `test_workflows.py :: test_e_restricted_visibility_attachment_and_no_indirect_leaks` | Files anonymous restricted case with 1×1 PNG, verifies routing to `Student Support`, confirms `0` search hits, checks `404` (`401` guest attachment) for outsiders & ordinary staff, confirms owner/support/admin PNG download, blocks restricted→public reassignment (`409`), verifies zero analytics/duplicate leaks, tests `/vote-state`, checks forced restriction on `Student Welfare`, rejects invalid PNG (`415`) and `> 5 MiB` upload (`413`). |
| `test_workflows.py :: test_f_priority_duplicate_and_vote_isolation` | Verifies Library missing chair scores `18 (low)` and Campus Safety live wire scores `84 (critical)`, confirms upvoting low and downvoting live wire leave `priority_score` unchanged, and verifies identical follow-up yields `possible_duplicate_of` at `100.0%` similarity. |
| `test_workflows.py :: test_input_validation_cookie_cors_and_database_constraints` | Verifies `HttpOnly` & `SameSite=strict` cookie flags, cookie `/me` auth, missing-header logout `403` vs. `X-CampusVoice-Request: 1` `204`, expired (`-3h`) and invalid JWT `401`, CORS preflight allow (`200`) vs. deny (`400`), 40-char UTF-8 (`80`-byte) password `422` without echoing secret, SQLite `foreign_key_check`, `CHECK (value IN (-1, 1))`, FK violation `IntegrityError`, and `$2b$12$` hash prefix. |
| `test_workflows.py :: test_pending_owner_edit_and_withdraw` | Blocks non-owner edit/withdraw (`404`), edits pending 0-vote case preserving reference code, blocks edit (`409`) once voted on, withdraws pending case (`204`), verifies owner sees `withdrawn` while public detail (`404`) and search (`total == 0`) hide it. |
| `test_workflows.py :: test_public_discussion_and_moderation` | Blocks guest (`401`), staff (`403`), blank (`422`), and extra `author_id` (`422`); forces `"Anonymous student"` for anonymous case owner; checks `comment_count` & isolation from staff `updates[]`; hides comment as admin (survives restart), restores comment, confirms `404` discussion on restricted case, and `409` read-only discussion after resolution. |
| `test_workflows.py :: test_study_profile_and_student_access_lifecycle` | Rejects boolean `semester: True` (`422`), registers with study profile, updates via `PUT /api/auth/study-profile` (blocking extra `user_id` & staff `403`), verifies admin student directory omits `study_profile` & `session_version`, blocks suspending staff (`404`), suspends student revoking token (`401` on `/me`, `/login`, `/discussion`, survives restart), reinstates student keeping old token invalid (`401`), logs in freshly keeping study profile & case history, and clears profile via `{}`. |

---

## 3. Exact Reproduction Commands

### Backend Unit Tests, Bytecode Check & Algorithm Benchmark
```powershell
Push-Location backend
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe -m compileall -q app tests evaluate_algorithms.py ..\start.py
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
.\.venv\Scripts\python.exe evaluate_algorithms.py
Pop-Location
```

### Frontend Lint, Production Build & Playwright E2E Suites
```powershell
Push-Location frontend
npm run lint
npm run build

# Start an isolated demo server first in another terminal:
#   $env:CAMPUSVOICE_DATA_DIR = Join-Path $env:TEMP ("campusvoice-demo-" + [guid]::NewGuid())
#   .\start.bat --demo
# Optional overrides:
#   $env:CAMPUSVOICE_PLAYWRIGHT = "C:\path\to\playwright\index.mjs"
#   $env:CAMPUSVOICE_BROWSER_CHANNEL = "msedge"
node tests/browser-smoke.mjs
node tests/ui-redesign.mjs
node tests/governance-smoke.mjs
Pop-Location
```
