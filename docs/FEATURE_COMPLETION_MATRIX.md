# Feature completion matrix

Audit snapshot `main` at `08805b9`. “Verified” in this table refers to the narrowly identified helper runtime. The API, database and browser were unavailable end to end. Read [verification](TESTING_AND_VERIFICATION.md) for check results and [roadmap](REMAINING_WORK.md) for effort scopes.

| Code | Classification |
| --- | --- |
| **V** | Completed and runtime verified |
| **I** | Implemented but not runtime verified |
| **P** | Partially implemented |
| **U** | UI-only or mock implementation |
| **R** | Planned but not implemented |
| **M** | Missing |
| **?** | Unable to verify |

“Static” means source trace only. A dash means the intended feature has no executable path. The linked task estimates are shared across related rows and should be counted once.

## Student and intake

| Feature | Status | Runtime | Evidence and remaining work | Priority / estimated effort |
| --- | --- | --- | --- | --- |
| Student registration | P | Static | [Register](../frontend/src/pages/Register.jsx) and [auth register](../backend/app/routers/auth_router.py#L10) create `citizen`. Add campus eligibility and safe student provisioning. | P1.3 / 10–16 h |
| Login and session restore | I | Static | [AuthContext](../frontend/src/context/AuthContext.jsx), [auth](../backend/app/auth.py#L28), `users`. Harden configuration and session policy. | P0.1 / 5–8 h |
| Student dashboard | P | Static | [MyReports](../frontend/src/pages/MyReports.jsx#L12) is a name-filtered activity list. Add genuine owner-scoped history. | P1.2 / 5–8 h |
| Profile management | P | Static | `GET /api/auth/me` in [auth router](../backend/app/routers/auth_router.py#L40) reads account. Editing, password changes and email management absent. | P3.2 / 4–7 h, P0.1 / 5–8 h |
| Complaint submission | I | Static | [Submit](../frontend/src/pages/Submit.jsx#L46) → [create](../backend/app/routers/complaints_router.py#L25) → `complaints`, `complaint_updates`. Ensure transactional writes. | P1.5 / 8–13 h |
| Anonymous complaints | P | Static | [Submit](../frontend/src/pages/Submit.jsx#L155) and [create](../backend/app/routers/complaints_router.py#L55) support guest anonymity display. Fix reporter field redaction and signed-in UX. | P0.2 / 10–16 h |
| Confidential complaints | R | — | [ComplaintOut](../backend/app/schemas.py#L71) and public reads have no visibility policy. Add authorized private case flow. | P0.2 / 10–16 h |
| Category selection | I | Static | [Categories](../backend/app/routers/complaints_router.py#L20) and [Submit](../frontend/src/pages/Submit.jsx#L26) read `categories`. | P1.1 / 5–8 h for campus taxonomy |
| Campus categories and branding | R | — | [Seed categories](../backend/app/seed.py#L18), [Home](../frontend/src/pages/Home.jsx) and [index](../frontend/index.html) are civic. | P1.1 / 5–8 h |
| Image attachment | P | Static | [Photo field](../frontend/src/pages/Submit.jsx#L145) → [file write](../backend/app/routers/complaints_router.py#L42), `image_path` and public disk file. Validate types/sizes and enforce access. | P0.3 / 5–8 h |
| General files and multiple attachments | M | — | [Create](../backend/app/routers/complaints_router.py#L26) accepts one `image`. No general attachment model or UI. | P3, 4–8 h if required beyond demo |
| Community feed | I | Static | [Reports](../frontend/src/pages/Reports.jsx) → [list](../backend/app/routers/complaints_router.py#L92) → `complaints`. Enforce visibility. | P0.2 / 10–16 h |
| Upvoting | I | Static | [Reports](../frontend/src/pages/Reports.jsx#L57), [detail](../frontend/src/pages/ReportDetail.jsx#L30), [upvote](../backend/app/routers/complaints_router.py#L137). Eligibility is public. | P1.4 / 9–14 h for account voting |
| Downvoting | R | — | [Vote model](../backend/app/models.py#L94) supports backs only. Add signed vote values. | P1.4 / 9–14 h |
| Student comments and discussion | R | — | [Comment](../backend/app/routers/complaints_router.py#L192) is elevated-only and reuses `complaint_updates`. | P2.1 / 8–13 h |
| Search, filtering and paging | P | Static | [Reports](../frontend/src/pages/Reports.jsx#L27) → [list](../backend/app/routers/complaints_router.py#L92). API paging exists, UI resets page. | P1.2 / 5–8 h |
| Complaint sorting | I | Static | [Reports](../frontend/src/pages/Reports.jsx#L103) and [list sorts](../backend/app/routers/complaints_router.py#L117). Add deterministic tie behavior for voting. | P1.4 / 9–14 h |
| Priority scoring helper | V | Helper | [score_priority](../backend/app/utils.py#L40) and [preview](../frontend/src/utils/priorityPreview.js#L22) ran isolated. Integrate urgent safety floor and test API. | P1.5 / 8–13 h, P1.6 / 12–20 h |
| Priority display and updates | I | Static | [Detail](../frontend/src/pages/ReportDetail.jsx#L134) reads stored score. [Upvote route](../backend/app/routers/complaints_router.py#L137) recalculates it. | P1.6 / 12–20 h for integrated tests |
| Status tracking and case timeline | I | Static | [Detail timeline](../frontend/src/pages/ReportDetail.jsx#L149) → [complaint detail route](../backend/app/routers/complaints_router.py#L129) → `complaint_updates`. | P1.5 / 8–13 h for consistency |
| Own complaint history | P | Static | [MyReports](../frontend/src/pages/MyReports.jsx#L12) reads at most 100 public rows and matches name. | P1.2 / 5–8 h |
| Notifications | R | — | [Route registration](../backend/app/main.py#L29) and [models](../backend/app/models.py) define no notification flow. | P2.2 / 5–8 h |
| Duplicate detector helper | V | Helper and query double | [find_possible_duplicate](../backend/app/utils.py#L74). Evaluate threshold and real DB candidate query. | P1.6 / 12–20 h |
| Duplicate warning and handling | I | Static | [Create](../backend/app/routers/complaints_router.py#L52) saves pointer and note. [Detail](../frontend/src/pages/ReportDetail.jsx#L92) displays after filing. Add optional review/linking. | P3.3 / 5–8 h |
| Feedback and resolution ratings | R | — | [Detail](../frontend/src/pages/ReportDetail.jsx) and [models](../backend/app/models.py) have no ratings. | P3.2 / 4–7 h |

## Staff and department

| Feature | Status | Runtime | Evidence and remaining work | Priority / estimated effort |
| --- | --- | --- | --- | --- |
| Staff authentication | I | Static | Shared [login route](../backend/app/routers/auth_router.py#L30) and [staff guard](../backend/app/auth.py#L58). Demo provisioning only. | P0.1 / 5–8 h |
| Department management | P | Static | [Models](../backend/app/models.py#L31) contain labels on users/categories/complaints. Need entity and management UI/API. | P1.3 / 10–16 h |
| Staff dashboard | P | Static | [Queue and charts](../frontend/src/pages/Dashboard.jsx#L25) are global. | P1.7 / 5–8 h |
| Assigned complaints | P | Static | [Assignment label](../frontend/src/pages/ReportDetail.jsx#L144), global queue. Need scope and staff-level ownership. | P0.5 / 7–12 h, P1.3 / 10–16 h |
| Automatic complaint routing | I | Static | [Create](../backend/app/routers/complaints_router.py#L55) copies category department. | P1.3 / 10–16 h for robust assignment |
| Manual assignment and reassignment | R | — | [Routes](../backend/app/routers/complaints_router.py) have no operation. | P1.3 / 10–16 h |
| Status updates | I | Static | [Detail](../frontend/src/pages/ReportDetail.jsx#L39), [dashboard](../frontend/src/pages/Dashboard.jsx#L33) → [status route](../backend/app/routers/complaints_router.py#L160). | P1.5 / 8–13 h for enforced rules |
| Complaint response / standalone note | P | Static | [Staff comment route](../backend/app/routers/complaints_router.py#L192) writes a timeline entry. UI provides notes only on status changes. | P1.5 / 8–13 h, P2.1 / 8–13 h if public discussion is included |
| Resolution management | P | Static | [Status route](../backend/app/routers/complaints_router.py#L160) sets `resolved_at` and timeline. Reopen/repeat behavior inconsistent. | P1.5 / 8–13 h |
| Escalation | R | — | [SLA helper](../backend/app/utils.py#L113) supplies read-time flag only. | P1.5 / 8–13 h |
| Department-level analytics | R | — | [Analytics](../backend/app/routers/analytics_router.py#L12) aggregates all reports. | P1.7 / 5–8 h |

## Administrator

| Feature | Status | Runtime | Evidence and remaining work | Priority / estimated effort |
| --- | --- | --- | --- | --- |
| Administrator authentication | I | Static | [Login](../backend/app/routers/auth_router.py#L30) loads stored role. [Admin guard](../backend/app/auth.py#L64) unused. | P0.1 / 5–8 h, P1.3 / 10–16 h |
| Admin dashboard | P | Static | [App](../frontend/src/App.jsx#L34) shares Dashboard with staff. Add admin oversight actions. | P1.7 / 5–8 h |
| User management | R | — | [Auth router](../backend/app/routers/auth_router.py) contains register/login/me only. | P1.3 / 10–16 h |
| Complaint management and status | P | Static | [Dashboard](../frontend/src/pages/Dashboard.jsx#L127) shows cases and status actions. No admin edit/delete workflow. | P1.5 / 8–13 h, P1.7 / 5–8 h |
| Department management and assignment | R | — | [Models](../backend/app/models.py) and [router](../backend/app/routers/complaints_router.py) support text routing only. | P1.3 / 10–16 h |
| Manual priority management | R | — | [Priority](../backend/app/utils.py#L40) recalculates automatically, with no override. | P3.3 / 5–8 h |
| Category management | P | Static | [Category endpoint](../backend/app/routers/complaints_router.py#L20) is read-only. Seed provides categories. | P1.3 / 10–16 h |
| Moderation and reported content | M | — | [Status patch](../backend/app/routers/complaints_router.py#L160) can reject a report, which stays in the public feed. No report or moderation queue. | P2.1 / 8–13 h |
| Analytics and reporting | P | Static | [Analytics DTO](../backend/app/schemas.py#L111) and [charts](../frontend/src/pages/Dashboard.jsx#L70) exist. No exports/scopes. | P1.7 / 5–8 h, P2.4 / 6–10 h |
| Resolution tracking | P | Static | [Analytics](../backend/app/routers/analytics_router.py#L20), [timeline](../frontend/src/pages/ReportDetail.jsx#L149). Reopen timestamp may remain. | P1.5 / 8–13 h |
| SLA monitoring | P | Helper only | [SLA](../backend/app/utils.py#L104) passes isolated deadline tests. Global read-time breach KPI omits actions and history. | P1.5 / 8–13 h |
| Audit logs | M | — | [ComplaintUpdate](../backend/app/models.py#L82) is a public timeline. Add privileged audit events. | P2.4 / 6–10 h |
| Role-based access control | P | Static | [Auth guards](../backend/app/auth.py#L52) enforce account/elevated checks. No admin-only routes or object scope. | P0.5 / 7–12 h |

## Voting and operational quality

| Feature | Status | Runtime | Evidence and remaining work | Priority / estimated effort |
| --- | --- | --- | --- | --- |
| Backing persistence | I | Static | [Upvote](../backend/app/models.py#L94) plus [counter commit](../backend/app/routers/complaints_router.py#L149). Verify restart and single transaction. | P1.4 / 9–14 h |
| Downvote, switch and remove | R | — | [Voting endpoint](../backend/app/routers/complaints_router.py#L137) only appends a back. | P1.4 / 9–14 h |
| One vote per user | M | — | [Fingerprint](../backend/app/routers/complaints_router.py#L144) uses host. Need unique user/case records. | P1.4 / 9–14 h |
| Vote validation and duplicate prevention | P | Static | [Upvote route](../backend/app/routers/complaints_router.py#L137) validates case and rejects same fingerprint in sequential flow. No uniqueness invariant. | P1.4 / 9–14 h |
| Vote manipulation safeguards | P | Static | Basic client-host check. No account eligibility, quotas or concurrency protection. [Upvote model](../backend/app/models.py#L94) | P1.4 / 9–14 h |
| Community ranking | I | Static | [List order](../backend/app/routers/complaints_router.py#L117) uses backing count or priority score. Advanced ranking optional. | P3.1 / 5–9 h |
| Urgency independent of popularity | P | Helper only | [Keyword boost](../backend/app/utils.py#L40) applies at zero votes. No urgency floor or escalation. | P1.5 / 8–13 h |
| Frontend production build and lint | ? | Blocked | [Manifest](../frontend/package.json) scripts exist. Registry blockage left Vite/Oxlint unavailable. | P0.4 / 4–7 h, P1.6 / 12–20 h |
| Database schema evolution and safe seed | P | Static | [Schema creation](../backend/app/main.py#L9) and [reset](../backend/app/seed.py#L12). Add migrations and safe lifecycle. | P0.4 / 4–7 h |
| Responsive and accessible UI | P | Static | [Navbar](../frontend/src/components/Navbar.jsx) and [dashboard](../frontend/src/pages/Dashboard.jsx#L127) use responsive utilities. Keyboard, labels and error states need work. | P2.3 / 5–8 h |
| Project automated regression tests | M | — | [Test record](TESTING_AND_VERIFICATION.md) documents isolated audit probes and no tracked tests. | P1.6 / 12–20 h |

No core feature was assessed as **U** because the traced screens generally use real API code paths. Demo fixture values and labels do not prove the broader workflows they illustrate.

## Completion estimate

Each of ten implementation areas gets four equally weighted acceptance checks. **1** means the requirement is implemented in source, **0.5** means substantive but incomplete implementation, and **0** means the stated acceptance criterion is not delivered. Runtime limitations are tracked independently. For example, the vote API earns existing backing persistence credit, while one-user voting requires its own account invariant. Group weights are equal because no university rubric was provided. The evidence is the feature matrix above and the related deep-dive docs.

| Area | Four acceptance criteria and awarded credit | Score |
| --- | --- | ---: |
| Frontend | Core routed pages 1, CampusVoice adaptation 0, faithful personal history 0.5, accessibility and actionable page states 0.5 | 2/4 = 50% |
| Backend | Typed routed API 1, robust staff lifecycle writes 0.5, admin management operations 0, ownership-scoped query API 0 | 1.5/4 = 37.5% |
| Database | Core relational schema 1, campus entities/history 0.5, migrations and nondestructive bootstrap 0, per-user vote constraints 0 | 1.5/4 = 37.5% |
| Authentication | Register/login/restore 1, elevated login and browser guards 1, campus eligibility/provisioning 0, complete session lifecycle 0.5 | 2.5/4 = 62.5% |
| Complaint management | Intake/reference/timeline 1, campus classification and routing 0.5, authorized assignment 0, coherent resolution and escalation 0.5 | 2/4 = 50% |
| Voting | Public backing write 1, eligible one-user enforcement 0, downvote/switch/remove 0, basic community ordering 1 | 2/4 = 50% |
| Algorithms | Weighted priority 1, sequence duplicate detection 1, SLA arithmetic 1, urgent-path review and measured campus evaluation 0 | 3/4 = 75% |
| Administration | Shared operations view 0.5, global chart data and KPIs 1, dedicated admin operations/moderation 0, managed department oversight 0 | 1.5/4 = 37.5% |
| Security | Password hashing and signed token validation mechanisms 1, authorized confidential flow 0, secure uploads 0, operational audit and throttling 0 | 1/4 = 25% |
| Testing | Executed syntax and helper probes 1, API and SQLite integration proof 0, UI/build/lint proof 0, committed regression tests 0 | 1/4 = 25% |

**Overall assessed completion = 18 ÷ 40 = 45%.** This is a rubric estimate of current CampusVoice delivery. It gives credit to inherited CivicTrack capability and does not imply new authorship or production readiness. Some criteria describe different layers of a single workflow, for example a database constraint and the corresponding API behavior.

**Documentation:** 17 requested Markdown files delivered, including all 11 diagrams and a reproducible verification ledger. Screenshot evidence was conditional on execution and remains unavailable. The existing README files remain unchanged.

**Academic demonstration:** 2/5 readiness gates satisfied in this environment. A code-backed three-role walkthrough and a synthetic setup recipe exist. Current blockers are a clean executable build and full smoke proof, campus-specific end-to-end workflows, and the safety gates for real grievances. A synthetic CivicTrack baseline demo is plausible once dependencies are available. CampusVoice claims require the P0/P1 roadmap, estimated at 85–138 hours. Full roadmap estimate is 123–201 hours. The optional general-file expansion in the matrix is outside those totals.
