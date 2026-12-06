# Security and privacy

**Readiness.** The source supports a synthetic local demonstration. Real campus complaint intake requires confidentiality, access controls and safe deployment changes. Findings below describe observed code paths and likely consequences. HTTP-level security checks were blocked by dependencies. The review used no real users, files, credential values or live hosted service.

## Trust boundaries and existing protections

| Boundary | Existing mechanism | Gap |
| --- | --- | --- |
| Account credentials → API | Pydantic email validation, ORM email lookup and unique index, Passlib bcrypt, generic bad-login message | No campus identity proof, backend password policy, account throttling, verification/reset flow or duplicate-registration race handling. |
| Browser token → API | HS256 verification and seven-day expiration. Subject lookup loads current account role. `require_user` and `require_staff` handle 401/403. | Signing key is a source literal. Token is accessible to browser JavaScript. Sign-out removes only local state. No refresh, per-token revocation, issuer/audience policy or security-header configuration. |
| Account role → resource | Registration forces `citizen`. Status and staff-note writers require staff/admin and use the authenticated account name. | No resource ownership check, staff department condition, account-management route or admin-only route. Public read paths and analytics are unscoped. |
| Report → public feed and detail | OAuth bearer is optional. Response DTO excludes `reporter_id`. Client uses an anonymity byline. SQLAlchemy parameterizes ORM queries and React escapes normal text rendering. | No visibility field, publication approval, sensitive-report queue or body/location/attachment redaction. Public API exposes the reporter display field even when anonymous. |
| Uploaded bytes → disk/browser | UUID basename, storage under a known directory and public static server. UI picker requests images. | No application validation of allowlisted extension, MIME, content, size, image metadata or request-level quota. Public same-API-origin files and stale files from failed operations or seed resets. |
| Network host → vote | Hash of client host and complaint ID, stored row, repeat lookup and same-transaction count updates. | Shared IP collisions, no account identity, no composite uniqueness, no atomic counter primitive and no rate limits. |
| Environment → process | Frontend runtime accesses `VITE_API_URL` at build/dev time. SQLite is local. | Broad CORS, compiled URL in tracked frontend env, no configurable backend signing key or database location, and Docker startup runs a reset. |
| Operator → trace | Public case timeline records staff names and status/note texts. | No protected audit log, actor ID on updates, security-event logging, retention rules or moderation log. |

Sources: [Auth](../backend/app/auth.py#L12), [auth routes](../backend/app/routers/auth_router.py#L10), [complaints](../backend/app/routers/complaints_router.py#L25), [response models](../backend/app/schemas.py#L71), [CORS and static files](../backend/app/main.py#L17), [client](../frontend/src/api/client.js#L9).

## Anonymous identity and complaint visibility

| Submission | Database identity | Public/API effect |
| --- | --- | --- |
| Guest with no reporter name | Null `reporter_id`. Default display label and `is_anonymous=true` | Title, text, location, coordinates, upload and timeline can still be public. |
| Guest with name and no anonymity flag | Null `reporter_id`. Submitted name retained | API and detail can show the name. No identity verification. |
| Guest requests anonymity but submits a name | Null `reporter_id`. Submitted name retained because the guest branch uses `reporter_name or label` | Detail displays anonymous byline. API still exposes `reporter_name`. The UI can retain an earlier name after the anonymity checkbox hides the input because it sends every form field. |
| Signed-in report | User FK retained. `reporter_name=null` when anonymous flag is false | Detail byline is incomplete. The My Reports equality filter misses the user's new reports. |
| Signed-in report marked anonymous via API | User FK retained, public display label substituted | Login session can be correlated with the complaint in the database. The signed-in UI hides the anonymity option. |

Sensitive reports cannot currently be kept private. A public case can expose content, coordinates, paths, case times, staff names and staff notes. The incomplete My Reports filter is an account usability issue and supplies no confidentiality boundary. Hide or omit restricted fields in backend serialization and apply the same authorization rule to list, detail, duplicate candidates, analytics and file access. [Submit](../frontend/src/pages/Submit.jsx#L54), [anonymity UI](../frontend/src/pages/Submit.jsx#L155), [create handler](../backend/app/routers/complaints_router.py#L55), [detail DTO](../backend/app/schemas.py#L71)

## Urgent complaints and moderation

Priority uses a text/category boost before anyone votes. A serious keyword in a low-base category can still be medium. No separate severity signal, confidential escalation, privileged override, emergency queue, report-abuse operation, moderation approval, removal workflow or incident notification was found. Staff rejection is a status change and leaves the public record visible. Existing analytics exposes global overdue numbers and performs no escalation. [Priority](../backend/app/utils.py#L40), [status](../backend/app/routers/complaints_router.py#L160), [analytics](../backend/app/routers/analytics_router.py#L12)

## Prioritized findings

Severity reflects use with real campus complaints and concurrent users. Remediation and acceptance criteria are in [remaining work](REMAINING_WORK.md).

1. **P0 — Explicit confidentiality is missing.** Anonymous display and case visibility are independent concerns. Direct-ID reads, feeds, timelines and static paths need object-level authorization for confidential cases.
2. **P0 — Staff scope is effectively global.** The department string is informational. Any staff account can update or add a note to any complaint. Bind staff operations to valid assignments and reserve management actions for admin.
3. **P0 — Credential and session defaults are demo-grade.** A source signing key and advertised seeded privileged accounts are inconsistent with real deployment. Use an environment secret, synthetic-only provisioning and protected account lifecycle. Review seven-day bearer persistence and restrict CORS.
4. **P0 — Upload and seed risks cross trust boundaries.** Check type, size and bytes, serve with safe authorization and content headers, handle orphan cleanup, and remove schema reset from ordinary launch paths.
5. **P1 — Vote identity and concurrency are weak.** Make votes account-bound with a uniqueness invariant and an atomic strategy. Add eligibility and request throttles if campus scope requires them.
6. **P1 — Resolution and reference state can drift.** Current transitions allow reopening without clearing `resolved_at`, and repeated resolves overwrite the timestamp. Ensure transactional guarantees, documented transition rules and collision handling.
7. **P2 — Moderation, audit and retention are incomplete.** Store accountable actor IDs, define backup and retention policies, and enable moderation without making private notes public.

No registry advisory audit succeeded. Pinned direct Python versions and a frontend lock establish reproducibility intent. They do not establish dependency safety. This review evaluated the repository at source level and did not certify compliance, production TLS, infrastructure controls, real-world concurrency or hosted behavior.
