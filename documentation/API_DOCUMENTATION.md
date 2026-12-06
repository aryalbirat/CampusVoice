# API documentation

The API runs at `http://127.0.0.1:8000`. The SPA uses the same-origin Vite proxy. API clients can send `Authorization: Bearer <token>` from register/login. The browser uses the session cookie plus `X-CampusVoice-Request: 1` for session-authenticated writes. Protected complaint resources can return 404 to conceal restricted records. [OpenAPI JSON](http://127.0.0.1:8000/openapi.json)

| Method and path | Access | Contract |
| --- | --- | --- |
| GET `/api/health` | Public | Health status. |
| POST `/api/auth/register` | Public | JSON name/email/password and optional `study_profile`. Creates the student role. Returns 201 with token and profile. |
| POST `/api/auth/login` | Public | JSON email/password. Returns token, profile and session cookie. |
| POST `/api/auth/logout` | Session request header | Clears browser cookie. Returns 204. |
| GET `/api/auth/me` | Signed in | Current account, optional department and the caller’s optional study profile. |
| PUT `/api/auth/study-profile` | Student | Replace the caller’s optional `programme`, `semester` (1–8) and `academic_year` (1–4). Null or omitted fields are cleared. |
| GET `/api/complaints/categories` | Public | Category weights, department names and restricted category flags. |
| POST `/api/complaints` | Student | Form title, description, category ID, optional location, anonymity and restricted flags, and optional PNG/JPEG in `image`. Returns 201 and case detail. |
| GET `/api/complaints` | Public | `total` and `items`. Filters `status`, `category_id`, `priority`, `department`, `search`. Sort `priority`, `community`, `newest`, `oldest` or `upvotes`. |
| GET `/api/complaints/mine` | Student | Owned cases, including withdrawn and restricted, paginated. `status_totals` counts all owned cases by status. |
| GET `/api/complaints/queue` | Staff/admin | Authorized case queue. Optional status, text search, pagination, and `sort=activity` for recently updated cases. |
| GET `/api/complaints/vote-state` | Student | Accepts 1–12 repeated `ids` query parameters. Returns eligible public IDs with the caller’s current value or null. |
| GET `/api/complaints/{id}` | Visibility check | Returns detail, server UI capabilities, visible history, vote and duplicate fields. |
| GET `/api/complaints/{id}/attachment` | Owner/handler | Downloads an authorized local image as an attachment. |
| PATCH `/api/complaints/{id}` | Owner | JSON title, description and optional location. Pending and zero current votes. |
| DELETE `/api/complaints/{id}` | Owner | Marks a pending case withdrawn. Returns 204. |
| PUT `/api/complaints/{id}/vote` | Eligible student | JSON `{"value": 1}` or `{"value": -1}`. Same vote is idempotent. |
| DELETE `/api/complaints/{id}/vote` | Eligible student | Removes own vote if present. Returns updated detail. |
| PATCH `/api/complaints/{id}/status` | Assigned handler | JSON status and optional message. Returns updated detail. |
| GET `/api/complaints/{id}/discussion` | Public | Published student comments on a public, non-withdrawn case. Newest first, 20 per page. |
| POST `/api/complaints/{id}/discussion` | Student | JSON `message` and optional `is_anonymous` (default true). Open public cases only. Returns 201. An anonymous case owner stays anonymous. |
| POST `/api/complaints/{id}/comment` | Assigned handler | JSON message. Adds official response and notifies owner. |
| PATCH `/api/complaints/{id}/assignment` | Admin | JSON `department_id`. Open case and matching privacy eligibility. |
| GET `/api/analytics/public` | Public | Public totals, a small set of status counts, and department names present in public cases. |
| GET `/api/analytics` | Staff/admin | Public case counts, status/priority/category/department, 14-day UTC trend, mean resolution hours, per-department resolution measures and open SLA breaches. Staff figures are scoped to their assigned department. |
| GET `/api/admin/departments` | Admin | Department list. |
| POST `/api/admin/departments` | Admin | JSON name. Returns 201. |
| PATCH `/api/admin/departments/{id}` | Admin | JSON name. Renames stable department ID. |
| GET `/api/admin/staff` | Admin | Staff directory and assignments. |
| POST `/api/admin/staff` | Admin | JSON name/email/password/department_id. Returns 201. |
| PATCH `/api/admin/staff/{id}` | Admin | JSON department_id. Applies to a staff account. |
| GET `/api/admin/students` | Admin | Paginated student directory with current access. Optional `search` matches name and email. |
| PATCH `/api/admin/students/{id}/access` | Admin | JSON `is_active`. Suspends or restores a student and invalidates older sessions on a change. |
| GET `/api/admin/comments` | Admin | Paginated moderation queue. Filter `state=published` or `state=hidden`. |
| PATCH `/api/admin/comments/{id}` | Admin | JSON `hidden`. Hide or restore a public discussion comment. |
| GET `/api/notifications` | Student | Own notifications, 20 per page. |
| PATCH `/api/notifications/{id}` | Student | Marks an owned notification read. |

Complaint summaries include the current `is_overdue` flag and the number of visible public comments in `comment_count`. Community discussion omits commenter IDs and account fields. Official responses use the authorized timeline. Complaint list endpoints use one-based `page` and `page_size` between 1 and 100. A malformed payload returns 422. Invalid state transitions, assignment incompatibility and uniqueness conflicts return 409. An oversized file returns 413 and an unsupported media type returns 415. Dates for case and notification fields carry a UTC offset. [Response models](../backend/app/schemas.py)
