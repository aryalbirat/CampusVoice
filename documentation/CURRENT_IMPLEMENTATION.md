# Current implementation

CampusVoice keeps the inherited React/FastAPI/SQLite architecture. The current application uses the SWSC catalog and separates student, public and staff views.

| Area | Implementation |
| --- | --- |
| Student intake | `/submit` creates an authenticated case with a campus reference, category assignment and a timeline entry. Visibility and optional anonymity are separate choices. My Complaints queries the signed-in student’s ID. |
| Public feed | `/reports` uses server search, status/category/department/priority filters, sorting and pagination. Community order uses Wilson. Public detail shows case status and public student discussion. Official updates stay in the authorized timeline. |
| Owner actions | Pending complaints can be edited while they have zero current votes and withdrawn while pending. Withdrawal retains the case and its history. |
| Staff resolution | The dashboard displays assigned cases. Detail exposes allowed transitions, official responses and private timeline. Acknowledgment, progress, rejection, and resolution are server-gated. |
| Admin | The dashboard includes a college-wide public view and a college-wide authorized queue. Administration supports creating/renaming offices, creating staff, and changing their assignment. The case detail supports reassignment. The accounts and moderation workspace suspends or restores student access and hides or restores public comments. |
| Notifications | Status, official response and reassignment create notifications for the owner. My Complaints lists and marks them read. |
| Restricted handling | Owners, assigned Student Support officers, and administrators can see the restricted case. Other users receive a missing-case response. Files use a separate authorized download route. |
| Study profile | Optional programme, semester and academic year are private to the signed-in student and persist across sessions. |
| Persistence | SQLite handles durable users, cases, staff assignments, votes, comments, study profiles, updates and notification state. Startup upgrades older schemas additively. |

The audit found municipal labels and sample data, name-based ownership, broken pagination, coarse staff permissions, static file exposure, IP voting, public status notes and historical seed reset behavior. Earlier working-tree updates had already made the seed non-destructive. This pass retained that property and made synthetic seeding opt-in. The prior phase documents are preserved in `docs/`. Use this directory and the [final report](../FINAL_PROJECT_COMPLETION_REPORT.md) for current behavior.

Key code paths are [API routers](../backend/app/routers), [SQLite models](../backend/app/models.py), [frontend routes](../frontend/src/App.jsx), and [scoring](../backend/app/scoring.py).
