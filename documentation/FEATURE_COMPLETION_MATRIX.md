# Feature completion matrix

| Requirement | State | Evidence |
| --- | --- | --- |
| Registration, login and auth restoration | Verified locally | Scenario A and cookie/JWT tests. |
| SWSC student complaint and reference | Verified locally | Scenario A, including refresh and API restart. |
| Department routing and student history | Verified locally | Scenario A, same-name account boundary and legacy migration. |
| Upvote, switch, remove and persistence | Verified locally | Scenario B, including concurrent repeated PUT and vote persistence on restart. |
| Wilson sort and tie-breaking | Verified locally | Scenario B, Chrome community sort and algorithm evaluation. |
| Staff acknowledgment, progress, response and resolution | Verified locally | Scenario C, unrelated staff denial and private timeline. |
| Administrator counts, departments, staff and reassignment | Verified locally | Scenario D, including by-department analytics after reassignment. |
| Restricted case and attachments | Verified locally | Scenario E, direct denials, no public totals or suggestions, and allowed support access. |
| Priority floors and duplicate suggestions | Verified locally | Scenario F and synthetic evaluation. |
| Pending edit and withdrawal | Verified at API | Owner, voting precondition, public hiding and retained history checks. |
| Local Windows launcher | Verified with existing dependencies | Invoked `start.bat --demo` and reached both local URLs. |
| Clean install and external package audit | Blocked in this environment | PyPI socket denied. npm CLI absent. Bun advisory endpoint connection refused. |
| Docker and Bash launcher runtime | Unverified | Configuration and Bash syntax reviewed. |
| Campus verification and production controls | Future work | Local synthetic academic scope. |

Read [test evidence](TESTING_AND_VERIFICATION.md), [remaining work](REMAINING_WORK.md) and the [final assessment](../FINAL_PROJECT_COMPLETION_REPORT.md).
