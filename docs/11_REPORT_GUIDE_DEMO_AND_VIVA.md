# 11. Report Authoring Guide, 12-Minute Demo & Viva Preparation

Use this file alongside Docs `01`–`10` when assembling the formal Southwestern State College (SWSC) academic project report, running the live demonstration, and defending architectural decisions during the viva examination.

---

## 1. Academic Report Metadata & Suggested Chapter Outline

### Title Page Placeholders (`[TO BE FILLED]`)

| Metadata Field | Value |
| :--- | :--- |
| **Project Title** | CampusVoice – SWSC: Intelligent Student Grievance Management and Community Voting System for Southwestern State College |
| **Institution** | Southwestern State College (SWSC), Basundhara, Kathmandu, Nepal |
| **Affiliated University** | `[TO BE FILLED]` |
| **Faculty / Department** | `[TO BE FILLED]` |
| **Degree / Programme** | `[TO BE FILLED]` (e.g., BCA / BSc. CSIT / BBM) |
| **Student Author(s) & Roll Number(s)** | `[TO BE FILLED]` — Name(s), University Registration No.(s), Symbol / Roll No.(s) |
| **Project Supervisor** | `[TO BE FILLED]` — Name, Designation, Department |
| **Internal / External Examiner(s)** | `[TO BE FILLED]` |
| **Academic Year / Semester** | `[TO BE FILLED]` |
| **Submission Date** | `[TO BE FILLED]` |

### Recommended Chapter Outline Mapped to `/docs`

| Academic Report Chapter | Authoritative Source File(s) |
| :--- | :--- |
| **Front Matter** (Title, Declarations, Abstract, ToC, List of Figures/Tables) | [01_PROJECT_OVERVIEW_AND_PROVENANCE.md](01_PROJECT_OVERVIEW_AND_PROVENANCE.md) · [07_UI_DESIGN_AND_ACCESSIBILITY.md](07_UI_DESIGN_AND_ACCESSIBILITY.md) |
| **Ch. 1: Introduction** (Background, Problem, Objectives, Scope, Provenance) | [01_PROJECT_OVERVIEW_AND_PROVENANCE.md](01_PROJECT_OVERVIEW_AND_PROVENANCE.md) |
| **Ch. 2: System Analysis & Requirements** (Actors, FR-1..FR-17, NFR-1..NFR-8) | [02_REQUIREMENTS_AND_ACTORS.md](02_REQUIREMENTS_AND_ACTORS.md) |
| **Ch. 3: System Architecture & Database Design** (Stack, 4 Diagrams, 10 Tables, ERD, Migrations) | [03_SYSTEM_ARCHITECTURE_AND_STACK.md](03_SYSTEM_ARCHITECTURE_AND_STACK.md) · [04_DATABASE_SCHEMA_AND_MIGRATIONS.md](04_DATABASE_SCHEMA_AND_MIGRATIONS.md) |
| **Ch. 4: Algorithms & Evaluation** (Priority, SequenceMatcher, Wilson, Benchmarks) | [06_ALGORITHMS_AND_EVALUATION.md](06_ALGORITHMS_AND_EVALUATION.md) |
| **Ch. 5: Implementation** (Backend Modules, 37 REST Endpoints, React SPA, UI Figures) | [05_REST_API_REFERENCE.md](05_REST_API_REFERENCE.md) · [07_UI_DESIGN_AND_ACCESSIBILITY.md](07_UI_DESIGN_AND_ACCESSIBILITY.md) |
| **Ch. 6: Security, Privacy & Governance** (Bcrypt, HS256, CSRF, `session_version`, `404`, Uploads) | [08_SECURITY_PRIVACY_AND_GOVERNANCE.md](08_SECURITY_PRIVACY_AND_GOVERNANCE.md) |
| **Ch. 7: Testing & Verification** (12 Backend Tests, Benchmarks, Lint/Build, Playwright E2E) | [09_TESTING_AND_VERIFICATION.md](09_TESTING_AND_VERIFICATION.md) |
| **Ch. 8: Deployment, Limitations, Future Work & Conclusion** | [10_SETUP_DEPLOYMENT_AND_LIMITATIONS.md](10_SETUP_DEPLOYMENT_AND_LIMITATIONS.md) · [01_PROJECT_OVERVIEW_AND_PROVENANCE.md](01_PROJECT_OVERVIEW_AND_PROVENANCE.md) |

### Final Authoring Checklist
- [ ] Replace all `[TO BE FILLED]` placeholders with verified team, supervisor, university, and submission details.
- [ ] Include explicit attribution to Anmol's upstream `CivicTrack` (`anmolugale13/CivicTrack`, baseline `b2c7d80`), note the missing standalone MIT notice file, distinguish original SWSC contributions, and disclose AI assistance.
- [ ] Render all **8** Mermaid diagrams cleanly (4 architecture/use-case/lifecycle/guard diagrams in Doc 03, 1 ten-table ERD in Doc 04, and 3 algorithm flowcharts in Doc 06).
- [ ] Embed key screenshots from `docs/assets/` (`landing.png`, `student.png`, `submission.png`, `community.png`, `staff.png`, `staff-case.png`, `administrator.png`, `administration.png`, `comment-moderation.png`, `student-account-moderation.png`, plus mobile captures) with Doc 07 captions.
- [ ] Explicitly qualify benchmark metrics as synthetic (`18` priority, `16` duplicate, `10` Wilson fixtures), note Docker Compose & clean registry audits remain unverified, and avoid claiming unused `framer-motion` or `date-fns` as active features.

---

## 2. 12-Minute Live Academic Demonstration Script

Launch with an isolated directory (`$env:CAMPUSVOICE_DATA_DIR = ...; .\start.bat --demo`) and open separate browser profiles/private windows for Student 1, Student 2, Department Staff, Student Support, and Administrator. Synthetic password for all demo accounts: **`CampusVoice-Demo-2026`** (`student1@swsc.example.com`, `student2@swsc.example.com`, `facilities@swsc.example.com`, `support@swsc.example.com`, `it@swsc.example.com`, `admin@swsc.example.com`).

| Time | Action to Demonstrate | Key Talking Point / Expected Result |
| :--- | :--- | :--- |
| **0:00–1:00** | Show Home (`/`) and Community Feed (`/reports`). | Explain SWSC accountability across offices and separation of public vs. restricted grievances. |
| **1:00–2:30** | Sign in as `student1`. Submit *"Ceiling fan stalls in Room B204"* under `Campus Facilities` (15+ char description). | Show generated `SWSC-YYMM-...` reference, automatic `Facilities` routing, low score, and refresh persistence in `/my-reports`. |
| **2:30–3:15** | Submit an equivalent title/description under `Campus Facilities`. | Show advisory *"Review the existing complaint"* banner with similarity percentage (`≥ 68%`); explain bounded 50-case open public comparison. |
| **3:15–4:40** | As `student2`, search and open the first fan case. Upvote, switch to downvote, refresh, remove vote. Post a public comment and check count. Switch feed sort to `Community (Wilson score)`. | Show composite PK `(complaint_id, voter_id)` persistence and compare seeded `2+/0-` (`0.342`) vs. `1+/1-` (`0.095`) under Wilson small-sample adjustment. |
| **4:40–5:40** | As `student1`, file *"Live wire near the SWSC west stairwell"* in `Campus Safety`. Downvote as `student2`. | Show **`84/100` Critical** score (`56 + 28`) and confirm `student2`'s downvote alters community ranking only, never priority. |
| **5:40–7:30** | As `facilities`, open first fan case from `/dashboard`. Mark `acknowledged`, `in progress`, add *"Synthetic repair completed after class"*, and `resolved`. Switch to `student1`. | Show enforced lifecycle, private chronological timeline, and owner in-app notifications marked read. |
| **7:30–9:10** | As `admin`, open `/administration`, create `"Learning Services"`, reassign Demo IT Officer there, reassign the second open fan case, and check `/dashboard`. Optionally hide & restore the test comment in `/administration/governance?view=comments`. | Demonstrate stable integer department IDs, updated analytics bucket, and non-destructive comment moderation. |
| **9:10–10:40** | As `student1`, submit *"Restricted advising concern"* with `Hide my name` + `Restrict to Student Support` and a small PNG. Open its URL as `student2`, then as `support`, and search for its title publicly. | `student2` gets `404 Complaint not found` and `404` attachment; `support` acknowledges and downloads PNG; public search returns `0` matches. |
| **10:40–12:00** | Summarize verification ledger, algorithm metrics, and attribution. | Cite `13/13` backend tests, `18/18` / `F1=0.667` / `10/10` benchmarks, Playwright E2E, upstream attribution, AI-assisted adaptation, and prototype limits. |

---

## 3. Top 10 Architectural Trade-Off Defense Points

1. **Why SQLite + `BEGIN IMMEDIATE` instead of PostgreSQL?** Zero-configuration single-file persistence fits a reproducible local academic demo (`start.bat --demo`), while `PRAGMA foreign_keys=ON` enforces relations and `BEGIN IMMEDIATE` prevents concurrent lost-update races. SQLAlchemy 2.0 keeps future PostgreSQL migration clean.
2. **Why strictly isolate community votes from Weighted Priority Scoring?** Operational hazards (`84/100` live wire) and community popularity are orthogonal signals; isolating them prevents hostile downvotes from burying safety hazards or viral minor complaints from displacing emergencies.
3. **Why `difflib.SequenceMatcher` (`0.68`) instead of ML embeddings/LLMs?** Zero external dependencies, 100% deterministic and explainable, fast over the 50-case recent open public window, and tuned on fixtures to raise precision from `0.600` (`0.55`) to `0.714` while retaining peak `F1 = 0.667`. Strictly advisory (never auto-merges).
4. **Why `HTTP 404` instead of `403` for unauthorized restricted/withdrawn cases?** Prevents existence-oracle ID enumeration on confidential Student Support records, while role mismatches on known global admin/staff routes still return `403`.
5. **Why 95% Wilson Score lower bound (`z = 1.96`) in SQL?** Avoids raw-ratio distortion (`1+/0-` beating `90+/10-`) and net-vote ambiguity; registering `wilson_score` as a deterministic SQLite UDF ensures SQL sorting and tie-breaking (`created_at DESC, id DESC`) execute prior to `LIMIT`/`OFFSET`.
6. **Why separate `is_anonymous` from `is_restricted`?** Students may want public community backing on a facility issue without exposing their name (`is_anonymous`), while still receiving updates; sensitive welfare cases require total public exclusion (`is_restricted`).
7. **Why `HttpOnly; SameSite=Strict` cookies + `X-CampusVoice-Request: 1` instead of `localStorage` JWTs?** Prevents XSS JavaScript token theft while the custom header + explicit CORS allowlist defend cookie mutations against CSRF.
8. **How does instant student suspension work without Redis?** JWTs carry `ver = session_version`; every request reloads `is_active` and `session_version` from SQLite (and write endpoints re-check inside `BEGIN IMMEDIATE`), immediately invalidating all prior tokens on suspension or reinstatement.
9. **Why additive `PRAGMA user_version` (`0 → 1 → 2`) migrations?** Upgrades legacy v0 and v1 SQLite databases in place (and safely renames legacy `civictrack.db` to `campusvoice.db`) without losing historical rows or archived IP upvotes, while refusing overwrites on dual-file conflicts and blocking downgrades (`user_version > 2`).
10. **How did the frontend balance analytics richness, bundle size, and accessibility?** `React.lazy` splits Recharts into a `400.92 kB` lazy chunk (`376.75 kB` initial JS), every SVG chart pairs with a semantic `<details>` HTML table, native `<dialog>` handles Escape/focus return, and 9 contrast token pairs passed automated checks.

---

## 4. Complete Viva Questions & Answers (62 Questions)

### Domain & Architecture (Q1–Q15)
1. **What problem does CampusVoice solve?** It gives students ownership, routing, and status visibility for grievances that otherwise get lost across disconnected email/verbal channels.
2. **Why localize the system to SWSC?** Categories and departments reflect actual campus offices such as Facilities, IT Services, Library, Academic Affairs, Campus Safety, and Student Support.
3. **Who are the users?** Visitors browse public issues; students (`citizen`) file, track, vote, and discuss; department staff handle assigned queues; Student Support handles restricted cases; administrators oversee directories, assignments, analytics, and moderation.
4. **What are the main components?** A React 19 SPA, Vite/Nginx `/api` proxy, FastAPI routers, SQLAlchemy 2.0 ORM, SQLite database, and a private filesystem directory for PNG/JPEG uploads.
5. **How does the browser reach FastAPI?** Vite proxies same-origin `/api` requests locally; optional Docker uses Nginx for the same routing.
6. **Why use a SPA?** React Router switches views and preserves client state cleanly without full-page reloads.
7. **What does React Context store?** The signed-in user profile and auth actions (`login`, `register`, `logout`, `updateStudyProfile`). The JWT remains in a server-set `HttpOnly` cookie.
8. **Which page state uses the URL?** The community feed (`/reports`), operations queue (`/dashboard`), and governance view (`/administration/governance`) store filters, search, sort, and page in URL query parameters.
9. **Do React guards enforce security?** No—`ProtectedRoute` handles UI redirects only; FastAPI independently enforces authentication, role, assignment, and visibility rules on every API call.
10. **Why lazy-load Dashboard?** Recharts charting code is fetched only when staff or admins open `/dashboard`, keeping the initial bundle smaller (`376.75 kB` vs. `400.92 kB` lazy chunk).
11. **Why choose FastAPI?** Typed path/query parameters, strict Pydantic v2 validation, composable `Depends` RBAC guards, and built-in OpenAPI 3.1 schema generation.
12. **What is a REST resource here?** Complaints and their sub-resources (`vote`, `status`, `comment`, `assignment`, `discussion`, `attachment`) addressed by resource URLs and standard HTTP verbs.
13. **When does the API return `409`?** Invalid lifecycle transitions, editing a voted/non-pending complaint, commenting on a closed case, privacy-incompatible reassignment, or duplicate email/department names.
14. **Why return `404` for restricted/withdrawn objects?** It gives unauthorized callers the exact same response as a missing ID, preventing existence disclosure.
15. **What validates requests and responses?** FastAPI and Pydantic v2 (`extra="forbid"`, `StrictBool`, string/int bounds) enforce contracts server-side, paired with helpful HTML/JS client checks.

### Database & Security (Q16–Q36)
16. **What is SQLAlchemy's role?** Maps Python ORM classes to SQLite tables, binds SQL parameters safely, and manages sessions and transactions.
17. **Why SQLite?** Zero-server single-file persistence makes local academic setup reproducible; `BEGIN IMMEDIATE` serializes concurrent writers cleanly.
18. **What is the complaint primary key?** An auto-incrementing integer `id`; a separate unique `reference_code` (`SWSC-YYMM-XXXXXXXXXXXX`) identifies the case to users.
19. **How is the reporter linked?** `complaints.reporter_id` references `users.id` (required on new API filings; nullable only for migrated legacy guest records).
20. **How do department names change safely?** `users`, `categories`, and `complaints` link via integer `department_id` foreign keys; renaming updates only the `departments.name` column.
21. **How is vote uniqueness enforced?** Composite primary key `(complaint_id, voter_id)` plus `CHECK (value IN (-1, 1))` inside SQLite.
22. **Why enable SQLite foreign keys on connect?** `PRAGMA foreign_keys` defaults to `OFF` per connection in SQLite, so the SQLAlchemy `connect` hook enables it on every connection.
23. **What happens to earlier legacy IP votes?** Historic IP-fingerprint rows in `upvotes` and legacy counters stay preserved in storage, while active voting and Wilson ranking read exclusively from `votes`.
24. **How does the schema upgrade?** Additive migrations (`PRAGMA user_version` `0 → 1 → 2`) backfill department FKs from legacy labels and add v2 profile, discussion, and access columns without losing rows.
25. **Can normal startup reset business data?** No—startup only initializes/migrates schemas; `--demo` seeding is explicit and skips any database with existing users or complaints.
26. **How are passwords stored?** Salted Passlib bcrypt hashes at cost 12 (`$2b$12$...`) with 10–72 UTF-8 byte validation.
27. **What is JWT used for?** Signed stateless session identity carrying `sub`, `iss`, `iat`, `exp`, and `ver` (`session_version`).
28. **Which signing algorithm is allowed?** `HS256` exclusively, using `CAMPUSVOICE_JWT_SECRET` (`≥ 32` bytes) or a random 48-byte per-process key.
29. **How long does a token last?** 120 minutes (2 hours), with DB re-validation of `is_active` and `session_version` on each request.
30. **How does browser logout work?** `POST /api/auth/logout` clears the `HttpOnly` cookie; a copied bearer token expires after 2 hours or immediately upon admin student access toggle (`session_version` increment).
31. **How are cross-site mutation requests handled?** `SameSite=Strict` cookies, mandatory `X-CampusVoice-Request: 1` header on cookie writes, and explicit `CAMPUSVOICE_ORIGINS` CORS allowlisting.
32. **Can a student register as an administrator?** No—`POST /api/auth/register` hardcodes `RoleEnum.citizen` and rejects unexpected fields (`extra="forbid"`).
33. **What does anonymous mean here?** `is_anonymous` omits `reporter_name` (`None`) on API output while keeping `reporter_id` internal for ownership, history, and notifications.
34. **Who handles a restricted case?** Only the owning student, assigned staff in a `handles_restricted` department (`Student Support`), and administrators.
35. **How are images protected?** No static mount; `Content-Length` + 5 MiB ceiling, PNG/JPEG magic-byte + MIME matching, UUID filenames, non-symlink check, and authorized `application/octet-stream` downloads.
36. **Is there a complete production security review?** No—local safeguards passed tests, while dependency advisories (`starlette`, `python-multipart`, `python-jose`), clean registry audits, and institutional security controls remain open.

### Workflows & Algorithms (Q37–Q56)
37. **How does a complaint start?** A student selects a category, enters title/description and optional location/privacy/image, and receives a tracking reference and initial `pending` timeline update.
38. **How is department routing decided?** Public cases use `category.department_ref`; restricted cases (including all `Student Welfare` filings) route to the `handles_restricted = True` department (`Student Support`).
39. **What is the happy-path lifecycle?** `pending → acknowledged → in_progress → resolved` (with `rejected` allowed from any open state and `withdrawn` by owner while `pending`).
40. **When may a student change or withdraw a report?** Edit is allowed while `pending` with `0` upvotes and `0` downvotes; withdrawal is allowed while `pending` and preserves history.
41. **How do notifications appear?** Status transitions, official replies, and admin reassignments insert rows in `notifications` for `reporter_id`; owners list and mark them read.
42. **What can be voted on?** Active students can vote on another student's open (`pending`/`acknowledged`/`in_progress`) public complaint; restricted, closed, and own cases are ineligible.
43. **What happens when switching votes?** `PUT /api/complaints/{id}/vote` performs an atomic SQLite `ON CONFLICT DO UPDATE` upsert on `(complaint_id, voter_id)`; `DELETE` deletes that row.
44. **What determines a priority score?** Category base weight plus the strongest matched whole-word urgency tier boost, clamped by that tier's safety floor and capped at `100`.
45. **What prevents downvotes from hiding urgent issues?** Votes are completely excluded from `score_priority`; operational priority and community Wilson ranking operate independently.
46. **What score does a Campus Safety live-wire report receive?** Campus Safety base weight `56` + Critical boost `28` = `84` (Critical, 24 h SLA).
47. **What can cause a bad keyword classification?** Negation, quoted text, typos, or non-English phrasing, because matching uses deterministic English word-boundary regexes.
48. **How does the duplicate algorithm find candidates?** Queries up to 50 most recent open public same-category complaints excluding self (restricted cases excluded).
49. **What does `SequenceMatcher` compare?** Normalized casefolded alphanumeric word sequences of combined `title + description` with `autojunk=False`, computing `2M / T`.
50. **What is the duplicate threshold?** `0.68` (`68.0%`) on the highest-scoring candidate; ties prefer newer creation time then higher ID, and results are strictly advisory.
51. **How accurate were duplicate suggestions on the fixtures?** Across 16 labeled synthetic pairs at `0.68`: Precision `0.714`, Recall `0.625`, F1 `0.667` (`TP=5, FP=2, TN=6, FN=3`).
52. **Why can sequence similarity miss a duplicate or create a false positive?** Synonym paraphrases (`d6`, `d7`) lack character overlap (false negatives), while identical templates differing by a room number (`n1`) share high character overlap (false positive).
53. **What does Wilson Score measure?** The 95% lower confidence bound (`z = 1.96`) for the true proportion of positive support given observed upvotes and downvotes.
54. **How does Wilson treat small vote counts?** `1+/0-` scores `0.20654`, `2+/0-` scores `0.34237`, `10+/10-` scores `0.29929`, and `90+/10-` scores `0.82563`.
55. **How does the app break Wilson ties?** In SQL: `wilson_score(up, down) DESC, created_at DESC, id DESC`.
56. **What is an SLA breach in this app?** An open complaint whose age exceeds `24h` (Critical), `72h` (High), `168h` (Medium), or `336h` (Low); flagged `is_overdue` and counted on dashboards for public cases.

### Evidence & Academic Attribution (Q57–Q62)
57. **What did automated testing verify?** 13 `unittest` cases verified live HTTP workflows A–F, concurrency, cookie/JWT/CORS/SQLite constraints, discussion/moderation, study profile/suspension, `v0 → v2` / `v1 → v2` schema migrations, and safe legacy DB file migration/conflict protection.
58. **Was the frontend checked in a browser?** Yes—Playwright Chromium checks (`browser-smoke.mjs`, `ui-redesign.mjs`, `governance-smoke.mjs`) exercised workflows A–F, 112 responsive/chart checks per browser (Chrome & Edge), 9 contrast pairs, and governance controls, alongside clean Oxlint and Vite builds.
59. **What does the Git evidence establish?** Upstream `CivicTrack` (`b2c7d80`) provided the initial scaffold and heuristics; the CampusVoice working tree implements the SWSC domain, security, voting, Wilson UDF, governance, and verification adaptation.
60. **What should be attributed as the adaptation?** SWSC taxonomy/branding, role-scoped queues & lifecycle, orthogonal anonymity & restriction, account voting & Wilson ranking, vote-isolated priority & `0.68` duplicate tuning, study profile/discussion/moderation, security hardening, UI redesign, and test suites—while disclosing upstream CivicTrack and AI assistance.
61. **What remains before use with real grievances?** Institutional SSO/enrollment checks, dependency advisory upgrades, HTTPS, rate limiting, encrypted storage, antivirus/EXIF scrubbing, audit logs, and formal accessibility certification.
62. **Does the project use machine learning?** No—it uses deterministic rule-based priority scoring, character-sequence similarity (`SequenceMatcher`), and statistical Wilson confidence intervals.
