# Testing and verification

**2026-12-03.** Audit baseline `main` at `08805b98458c880bcec1f19fa17db9d15ec2b19b`. Git showed no prior working-tree changes. Dependency and startup attempts used a disposable filesystem copy. No repository database, data reset, existing account, hosted deployment, package cache mutation outside the scratch area, or real report was part of the tests. No screenshots were created.

## Commands and results

| Check | Command or method | Result |
| --- | --- | --- |
| Branch, tracked files, history and changes | `git status --short --branch`, `git rev-parse HEAD`, `git log`, `git ls-files`, `git diff --name-status`, `git diff --cached --name-status`, `git status --ignored --short` and `git diff --name-status b2c7d80 HEAD` | Passed. 59 tracked paths before docs and five commits. Clean initial worktree. Initial-to-HEAD diff contains README and frontend Vercel config. |
| Runtime inventory | `python --version`, Python package metadata checks, bundled Python/Node version checks, `bun --version` | Python 3.13.1 on PATH, bundled Python 3.12.14 and Node 24.22.1, Bun 1.3.14. npm executable unavailable. Backend requirements absent from checked interpreters or incomplete. |
| Backend dependency installation | `python -m pip --disable-pip-version-check install --retries 1 --timeout 8 --target <scratch>/python-packages -r requirements.txt` | Failed. Access to PyPI was denied by Windows socket error `WinError 10013`. The “no matching distribution” message followed a failed registry connection and does not establish package incompatibility. |
| Frontend dependency installation | `bun install --ignore-scripts --no-progress` in scratch frontend with external cache directed to scratch | Failed. Bun migrated the npm lock in scratch, then downloads returned `ConnectionRefused`. Repository lock remained intact. |
| Backend startup | Bundled Python 3.12: `-m uvicorn app.main:app --host 127.0.0.1 --port 8000` | Failed with `No module named uvicorn`. No API started. |
| Lint / production build / frontend start | `bun run lint`, `bun run build`, `bun run dev -- --host 127.0.0.1` | Each exited 1. `oxlint` and `vite` were unavailable after dependency failure. These outcomes give no lint or build verdict about source. |
| Backend syntax | Temporary `python probe_backend.py` compiled all backend Python files in memory | Passed, **12 files**. No imports, database connections or bytecode writes during compile phase. |
| Frontend syntax | Temporary `bun --no-env-file probe_frontend.mjs` used Bun transpiler on frontend `.js/.jsx` | Passed, **19 files**. This parses source without resolving imports or testing Vite build. |
| Backend scoring | Source function executed from AST with Python standard library | **15 assertions passed.** Threshold boundaries, precedence, case-folding via lowercase, vote cap, score clamp, urgent and negated text examples. |
| Duplicate helper | Source function executed with a query double supporting the same filter/sort/limit calls | **6 assertions passed.** Exact text, ratio above and below the threshold, category and terminal-status exclusion, newest tie preference and 50-row cap. |
| SLA helper | Original helper with fixed UTC clock and synthetic records | **7 assertions passed.** Priority durations, exact deadline, +1 second, terminal statuses and priority-dependent deadline changes. |
| Reference allocation | Original helper with synthetic database rows and two deterministic draws | **1 assertion passed.** Existing code is skipped before returning the next code. |
| Browser priority helper | Actual `previewPriority` import executed under Bun | **6 assertions passed.** Critical/high/medium text paths, threshold boundaries and clamp. |
| Project automated tests and type checking | Searched tracked files, scripts and config | No committed tests, test runner script, type-check task or CI workflow. No project suite could be run. |
| Browser, Docker and advisories | Runtime prerequisite review | No runnable SPA/API for browser QA. Docker and registry advisory checks were not run. |

The two disposable probe scripts executed existing helper bodies and source imports. The backend probe froze UTC and used thin doubles for SQLAlchemy annotations, queries and the enum-backed records. The frontend probe transformed source and imported only the dependency-free preview helper. Counts describe **35 isolated assertions**. They establish neither ORM behavior nor browser/API integration. Reproduce the cases using the examples and boundary values in [algorithms](ALGORITHMS.md). The test scripts were kept outside the repository.

## Workflow verification ledger

| Workflow | Level reached | Remaining proof |
| --- | --- | --- |
| Registration, login, session restore | Static form, JSON route, database mapping and token trace | Start app, register a synthetic account, repeat email, reject wrong password and call `/me` with valid and invalid bearer. |
| Complaint create and feed | Static API/ORM and UI trace | Create via browser, confirm persisted list/detail, search by reference and check API pagination against UI. |
| Anonymous case and uploads | Static data flow and public response trace | Verify identity fields across guest/signed-in combinations and synthetic file access after access controls are fixed. |
| Upvote / duplicate upvote | Static check-then-insert and count trace | Verify accepted vote, repeated 400, persistence and concurrency against real SQLite. Downvotes are absent. |
| Priority / duplicate / SLA | Helper runtime results above | Verify integrated score, duplicate FK and timeline, exact UTC deadline and metrics with real persistence. |
| Assignment | Static category-to-string copy | Verify selected category yields expected string. No manual assignment route exists. |
| Status, comments and authorization | Static dependency, update and timeline trace | Confirm guest/citizen denials, staff/admin allowed writes, default actor and transitions, timestamp consistency. |
| Dashboard / analytics | Static fetch, charts and aggregation trace | Check counts, queue, chart rendering, all 14 buckets, elapsed time and overdue cases. |
| Restart / UI responsiveness / accessibility | Unverified | Test against the running service at desktop and narrow widths. Use keyboard, screen reader and synthetic screenshot captures if needed. |

## Known bugs and coverage priorities

- Feed page click sets page twice and ends at one. Test API pagination separately from browser controls. [Reports](../frontend/src/pages/Reports.jsx#L45)
- My Reports uses display-name filtering. Refresh histories with same-name users and newly created anonymous/named cases in a future ownership test. [MyReports](../frontend/src/pages/MyReports.jsx#L12)
- Guest anonymity may coexist with a public name, while all reports share public detail and attachment paths. Test list, direct ID, timeline, files and analytics against the same authorization rules after a fix. [Intake](../backend/app/routers/complaints_router.py#L55)
- There is no idempotent/concurrent vote invariant and no enforced transition graph. Test concurrent writes, repeated resolve, invalid reopening and cross-department restrictions as those rules are added. [Voting](../backend/app/routers/complaints_router.py#L137), [status](../backend/app/routers/complaints_router.py#L160)
- Keep demo fixtures single-purpose and non-destructive. Regression-test that repeated startup preserves records and that a report and its initial timeline either both persist or neither persists. [Startup](../backend/app/main.py#L9), [creation](../backend/app/routers/complaints_router.py#L75)

No QA result has been inferred from the deployed link or README screenshots. The [project demo](PROJECT_DEMONSTRATION.md) is a script to execute after setup succeeds.
