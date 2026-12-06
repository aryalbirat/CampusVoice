# CampusVoice project status report

**Scope** CampusVoice – SWSC academic demonstration, verified locally with isolated synthetic records.

The current working tree replaces the audited CivicTrack municipal workflow with a Southwestern State College student grievance system. Core requirements reached live API verification, including restart persistence, and rendered Chrome verification. The initial branch was `main` at `08805b9` with earlier local startup and documentation work already present. This completion pass retains a non-destructive startup and the upstream Git history.

| Area | Current status |
| --- | --- |
| Core workflows | A–F exercised through live HTTP. A–F also exercised through the React application, with process restart independently verified at HTTP/SQLite level. |
| Redesign completion | The student and operations workspaces include persistent study profiles, public discussion and counts, and administrator control of student access and comment visibility. [UI report](UI_REDESIGN_REPORT.md) |
| Algorithms | Weighted priority, sequence duplicate suggestions and Wilson ranking in use. The working tree includes the dataset and measured results. |
| Security | Scoped roles, restricted cases, controlled files, protected cookie, JWT expiry, backend validation and database uniqueness demonstrated. Installed dependency advisories still need remediation and audit. |
| Database | Fresh schema and additive upgrades from original CivicTrack and CampusVoice version one were verified. Demo seed is explicit and idempotent. |
| Setup | Windows launcher ran with installed Python 3.12 and Node 24 dependencies. Clean install and Docker execution remain unverified in this environment. |
| Documentation | Current consolidated guides live in `documentation/` because writes to the original `docs/` and this report’s root path were denied. |

See the [final completion report](../FINAL_PROJECT_COMPLETION_REPORT.md), [verification ledger](TESTING_AND_VERIFICATION.md), and [remaining work](REMAINING_WORK.md). This report supersedes the earlier phase assessment preserved in the workspace root.
