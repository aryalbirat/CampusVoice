# Final project completion report

**CampusVoice: Intelligent Student Grievance Management and Community Voting System for Southwestern State College**

**Assessment:** Ready for a local, synthetic academic demonstration on the verified Windows setup. Full-stack Scenarios A–F were exercised through live HTTP and Chrome. Clean registry installation, a complete advisory review, and Docker execution remain open.

## Delivered modules

| Area | Implemented behavior |
| --- | --- |
| Student workflow | Register, sign in, file campus grievances, receive a reference, view ownership-scoped history, and track responses. Students can save optional study details privately. Pending complaints support guarded edits and withdrawal. |
| Community | Public search and filter, pagination, account-based up/down votes, switching and removal, Wilson order, and student discussion with published comment counts. |
| Staff | Department-scoped priority queue, acknowledgment, progress, official responses, resolution and rejection. Students receive in-app notifications. |
| Administrator | College-wide public analytics, authorized global queue, create/rename departments, provision and assign staff, reassign open complaints, review priority, manage student access and moderate community comments. |
| Privacy | Separate anonymous-name and restricted-access controls, authorized attachment downloads, and exclusion of restricted cases from public search, votes, duplicate suggestions and analytics. |
| Local operation | Windows launcher with runtime and readiness checks, Bash wrapper, optional Docker config, safe initialization, additive migration, and explicit synthetic seed. |

## Stack and database

React 19, React Router, Tailwind CSS, Axios, Recharts, Vite and Oxlint form the frontend. Python 3.12, FastAPI, Pydantic, Uvicorn, SQLAlchemy and SQLite form the backend. Passlib bcrypt and HS256 JWT protect local credentials and sessions. SQLite stores users, categories, departments, complaints, timelines, votes, notifications, archived IP upvotes, study profiles and community comments in ten tables. PNG/JPEG attachments use a private filesystem directory.

Roles are visitor, student (stored as `citizen`), department officer and administrator. Student Support is a staff assignment with restricted-case handling. Complaint identity and department assignment use foreign keys. SQLite enforces at most one vote per account and case with a composite key. Existing rows and historic IP votes are preserved by the additive migrations through version two. [Database](documentation/DATABASE_DOCUMENTATION.md) · [Architecture](documentation/SYSTEM_ARCHITECTURE.md)

## Algorithms

| Algorithm | Role | Measured result |
| --- | --- | --- |
| Weighted Priority Scoring | Category risk plus the strongest urgency signal, with safety floors and no vote term. | 18/18 exact scores and classes. Live-wire fixture stayed critical at 84/100 after a downvote. |
| Duplicate Complaint Detection | `SequenceMatcher` over up to 50 recent open public cases of the same category. | 16 labeled pairs. At threshold 0.68, precision 0.714, recall 0.625, F1 0.667. Two false positives and three false negatives. |
| Wilson Score Ranking | Lower 95% Wilson bound on support. Ties use creation time then ID. | 10/10 distributions within 0.00001 of expected scores. Live tests also verified SQL ordering across pages and exact ties. |

The fixtures are synthetic. Results describe only the tested data. [Formulas, limitations and reproducible commands](documentation/ALGORITHMS.md)

## Verification and security

Twelve backend tests passed, including live HTTP workflows, permissions, SQLite restart, and upgrade tests for the original and version-one schemas. Chrome passed the six frontend workflows and a mobile layout check. Oxlint finished with 0 warnings and 0 errors, the production build passed, and `pip check`, compile checks and Bash syntax passed.

Implemented safeguards include hashed passwords, expiring JWTs, HttpOnly cookies, role and assignment checks, anonymous-name redaction, input and attachment limits, and explicit CORS origins. The known Starlette, python-multipart and python-jose advisories require dependency review before any deployment. Campus identity, rate limiting, per-token revocation, operational audit and retention remain prototype limitations. Student suspension invalidates prior sessions. [Full test ledger](documentation/TESTING_AND_VERIFICATION.md) · [Security review](documentation/SECURITY_AND_PRIVACY.md)

## Installation and demo

On Windows with Python 3.12 and Node 22.12+ or Node 24 LTS installed, run from the repository root:

```powershell
$env:CAMPUSVOICE_DATA_DIR = Join-Path $env:TEMP ("campusvoice-demo-" + [guid]::NewGuid())
.\start.bat --demo
```

Open [CampusVoice](http://127.0.0.1:5173) or the [API schema](http://127.0.0.1:8000/openapi.json). The full account roster is in the [README](README.md). Use `student1@swsc.example.com`, `student2@swsc.example.com`, `facilities@swsc.example.com`, `support@swsc.example.com`, or `admin@swsc.example.com` with the synthetic password `CampusVoice-Demo-2026`. Follow the [12-minute demonstration](documentation/PROJECT_DEMONSTRATION.md) and [62-question viva guide](documentation/VIVA_PREPARATION.md).

## Attribution and outstanding items

CivicTrack by Anmol provided the inherited architecture, municipal report flows, one-way votes, priority heuristic and sequence matcher. The CampusVoice working tree adds the SWSC workflows, privacy, account voting, Wilson ranking, algorithm adaptations and verification. The finalization was AI-assisted. The observed upstream README states MIT. A full standalone copyright and permission notice remains unconfirmed. [Contribution evidence](documentation/ORIGINAL_CONTRIBUTIONS.md) · [Upstream project](https://github.com/anmolugale13/CivicTrack)

PyPI was blocked by `WinError 10013`. The scratch frontend dependency install and audit returned `ConnectionRefused` using Bun with the npm lock. The clean install and registry audits need a network-enabled terminal. A compatible installed dependency tree was used for passing runs. The current guide is in `documentation/` because the old `docs/` and root status report were write-protected. [Manual install](documentation/SETUP_AND_EXECUTION.md) · [Updated status](documentation/PROJECT_STATUS_REPORT.md) · [Remaining work](documentation/REMAINING_WORK.md)
