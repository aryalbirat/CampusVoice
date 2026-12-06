# API documentation

The checkout declares **12 application endpoints** and one public static mount. Responses below describe the source contracts. The examples use synthetic data and expected output. They were not captured from a running deployment. See [verification](TESTING_AND_VERIFICATION.md) for runtime blockers.

Base for local development is `http://127.0.0.1:8000`. JSON request bodies use `Content-Type: application/json`. Protected calls send `Authorization: Bearer <ACCESS_TOKEN>`. Unless listed, requests need no query parameters or body. Successful application routes use HTTP **200**, including creates. FastAPI returns standard 422 validation details for malformed inputs where a typed field applies. Business errors use `{"detail":"…"}`. Unexpected database/file failures have no custom recovery contract. DTO source is [schemas.py](../backend/app/schemas.py).

## Inventory

| Method and path | Access | Purpose and controller |
| --- | --- | --- |
| `GET /api/health` | Public | Service constant. [health](../backend/app/main.py#L34) |
| `POST /api/auth/register` | Public | Create citizen and issue token. [register](../backend/app/routers/auth_router.py#L10) |
| `POST /api/auth/login` | Public | Validate password and issue token. [login](../backend/app/routers/auth_router.py#L30) |
| `GET /api/auth/me` | Any valid account | Return session account. [me](../backend/app/routers/auth_router.py#L40) |
| `GET /api/complaints/categories` | Public | List category taxonomy. [list_categories](../backend/app/routers/complaints_router.py#L20) |
| `POST /api/complaints` | Public, optional account | File report. [create_complaint](../backend/app/routers/complaints_router.py#L25) |
| `GET /api/complaints` | Public | Search/filter/order complaints. [list_complaints](../backend/app/routers/complaints_router.py#L92) |
| `GET /api/complaints/{complaint_id}` | Public | Read complaint and timeline. [get_complaint](../backend/app/routers/complaints_router.py#L129) |
| `POST /api/complaints/{complaint_id}/upvote` | Public | Record backing vote. [upvote_complaint](../backend/app/routers/complaints_router.py#L137) |
| `PATCH /api/complaints/{complaint_id}/status` | Staff, admin | Change status and write timeline note. [update_status](../backend/app/routers/complaints_router.py#L160) |
| `POST /api/complaints/{complaint_id}/comment` | Staff, admin | Append public standalone note. [add_comment](../backend/app/routers/complaints_router.py#L192) |
| `GET /api/analytics` | Public | Calculate current totals and trends. [get_analytics](../backend/app/routers/analytics_router.py#L12) |

All complaint-ID paths take an integer ID. Missing records for a valid ID return 404 `Complaint not found`. A non-integer ID returns 422. Protected writes return 401 `Authentication required` for missing/invalid account and 403 `Staff/Admin access required` for a citizen. No department restriction applies to these writes.

## Response shapes

- `UserOut` contains `id` (int), `name`, `email`, `role` (strings), and nullable `department`. `Token` contains `access_token`, `token_type` (default `bearer`) and `user` (`UserOut`).
- `CategoryOut` contains `id` (int), `name`, `icon`, `department` (strings) and `base_weight` (int).
- `ComplaintOut` contains `id`, `priority_score`, `upvotes` (ints), `reference_code`, `title`, `description`, `status` and `priority` (strings), `is_anonymous` (bool), `created_at` and `updated_at` (ISO datetime strings), and nullable `category` (CategoryOut), `reporter_name`, `location_text`, `image_path`, `assigned_department` (strings), `latitude` and `longitude` (numbers), `possible_duplicate_of` (int) and `resolved_at` (datetime). It excludes `reporter_id`. `ComplaintDetailOut` adds `updates` containing `id` (int), `author_name`, `message`, `new_status` (nullable string) and `created_at` (ISO datetime string). `ComplaintListResponse` contains `total` and `items` of `ComplaintOut`.
- `AnalyticsOut` contains `total_complaints`, `resolved`, `pending`, `in_progress`, `rejected` and `sla_breaches` (ints), nullable `avg_resolution_hours` (float), `by_category`, `by_priority` and `by_status` (count maps), and `trend_last_14_days` (array of date, filed and resolved counts). Acknowledged cases appear in `by_status` and total, without a dedicated top-level field.

## Health and account examples

### `GET /api/health`

Public service marker. No database query or readiness check.

```http
GET /api/health

200 OK
{"status":"ok","service":"CivicTrack API"}
```

### `POST /api/auth/register`

Required `name`, `email` and `password`. The email uses `EmailStr`. The API sets `role=citizen`, hashes the password, persists the user and returns `Token`. Duplicate email returns 400 `An account with this email already exists`. The server has no minimum password or campus-domain rule.

```http
POST /api/auth/register
Content-Type: application/json

{"name":"Demo Student","email":"student@example.com","password":"<SYNTHETIC_PASSWORD>"}

200 OK
{"access_token":"<ACCESS_TOKEN>","token_type":"bearer","user":{"id":7,"name":"Demo Student","email":"student@example.com","role":"citizen","department":null}}
```

### `POST /api/auth/login`

Required JSON email (validated) and password (string). Returns `Token`. Unknown account and wrong password return 401 `Incorrect email or password`. Although the OAuth2 bearer declaration advertises this URL, the handler expects JSON instead of OAuth2 password-grant form fields. Swagger's generic password-flow exchange may fail.

```http
POST /api/auth/login
Content-Type: application/json

{"email":"student@example.com","password":"<SYNTHETIC_PASSWORD>"}

200 OK
{"access_token":"<ACCESS_TOKEN>","token_type":"bearer","user":{"id":7,"name":"Demo Student","email":"student@example.com","role":"citizen","department":null}}
```

### `GET /api/auth/me`

Bearer required. Returns `UserOut` from the database lookup by token subject. An invalid or absent bearer results in 401. No update or refresh operation exists.

```http
GET /api/auth/me
Authorization: Bearer <ACCESS_TOKEN>

200 OK
{"id":7,"name":"Demo Student","email":"student@example.com","role":"citizen","department":null}
```

## Complaint examples

The examples use a synthetic category fixture named “Facilities Demo” with a base weight of 40. Replace example IDs with IDs returned by your local installation.

### `GET /api/complaints/categories`

Public taxonomy sorted by name. Returns a list of `CategoryOut`, possibly empty on a fresh database. No inputs or custom error branches.

```http
GET /api/complaints/categories

200 OK
[{"id":1,"name":"Facilities Demo","icon":"alert-circle","base_weight":40,"department":"Facilities Demo"}]
```

### `POST /api/complaints`

Multipart fields `title`, `description` and `category_id` are required. Optional fields are `location_text` (string), `latitude` and `longitude` (float), `is_anonymous` (bool, default false), `reporter_name` (string) and `image` (one file). Bearer identity is optional. Invalid bearer is read as guest. Unknown category returns 404 `Category not found`. The handler trims title/description, generates a reference, stores an optional file, saves the case and adds the automatic note with a separate commit. Server does not enforce meaningful title length or file type/size. It returns `ComplaintDetailOut`.

```bash
curl -X POST http://127.0.0.1:8000/api/complaints \
  -F "title=Urgent lab issue" -F "description=An urgent fixture requires attention." \
  -F "category_id=1" -F "location_text=Demo lab" -F "is_anonymous=true"
```

```json
{
  "id": 42,
  "reference_code": "CX-2612-0042",
  "title": "Urgent lab issue",
  "description": "An urgent fixture requires attention.",
  "category": {"id":1,"name":"Facilities Demo","icon":"alert-circle","base_weight":40,"department":"Facilities Demo"},
  "reporter_name": "Anonymous citizen",
  "location_text": "Demo lab",
  "latitude": null,
  "longitude": null,
  "image_path": null,
  "status": "pending",
  "priority": "medium",
  "priority_score": 56,
  "upvotes": 0,
  "is_anonymous": true,
  "possible_duplicate_of": null,
  "assigned_department": "Facilities Demo",
  "created_at": "2026-12-03T10:00:00",
  "updated_at": "2026-12-03T10:00:00",
  "resolved_at": null,
  "updates": [{"id":81,"author_name":"CivicTrack AI","message":"Complaint registered and auto-scored as MEDIUM priority (score 56/100).","new_status":"pending","created_at":"2026-12-03T10:00:00"}]
}
```

### `GET /api/complaints`

Optional `status`, `category_id`, `priority` and `search` (title, description, reference, case-insensitive SQL pattern). `sort` is `priority` (default), `newest`, `oldest` or `upvotes`. `page` defaults to 1, minimum 1. `page_size` defaults to 12, from 1 to 100. Wrong sort, integer or paging bounds return 422. Status and priority are plain string equality filters. An unknown string normally yields no matches. Returns `ComplaintListResponse` with total matches before paging.

```http
GET /api/complaints?status=resolved&search=demo&sort=newest&page=1&page_size=9

200 OK
{"total":0,"items":[]}
```

### `GET /api/complaints/{complaint_id}`

Returns `ComplaintDetailOut`, including public timeline and nullable reporter field. The example reads the report immediately after creation.

```http
GET /api/complaints/42

200 OK
{"id":42,"reference_code":"CX-2612-0042","title":"Urgent lab issue","description":"An urgent fixture requires attention.","category":{"id":1,"name":"Facilities Demo","icon":"alert-circle","base_weight":40,"department":"Facilities Demo"},"reporter_name":"Anonymous citizen","location_text":"Demo lab","latitude":null,"longitude":null,"image_path":null,"status":"pending","priority":"medium","priority_score":56,"upvotes":0,"is_anonymous":true,"possible_duplicate_of":null,"assigned_department":"Facilities Demo","created_at":"2026-12-03T10:00:00","updated_at":"2026-12-03T10:00:00","resolved_at":null,"updates":[{"id":81,"author_name":"CivicTrack AI","message":"Complaint registered and auto-scored as MEDIUM priority (score 56/100).","new_status":"pending","created_at":"2026-12-03T10:00:00"}]}
```

### `POST /api/complaints/{complaint_id}/upvote`

No body or account required. Uses SHA-256 of client host and complaint ID. Returns the altered `ComplaintOut`. Repeated client fingerprint returns 400 `You already backed this report`. The response excludes the detail-only `updates` field.

```http
POST /api/complaints/42/upvote

200 OK
{"id":42,"reference_code":"CX-2612-0042","title":"Urgent lab issue","description":"An urgent fixture requires attention.","category":{"id":1,"name":"Facilities Demo","icon":"alert-circle","base_weight":40,"department":"Facilities Demo"},"reporter_name":"Anonymous citizen","location_text":"Demo lab","latitude":null,"longitude":null,"image_path":null,"status":"pending","priority":"medium","priority_score":57,"upvotes":1,"is_anonymous":true,"possible_duplicate_of":null,"assigned_department":"Facilities Demo","created_at":"2026-12-03T10:00:00","updated_at":"2026-12-03T10:03:00","resolved_at":null}
```

### `PATCH /api/complaints/{complaint_id}/status`

Requires elevated bearer. JSON `status` string required. Optional `message` and `author_name` strings default as described by the DTO, but the handler takes the author from the token's account. Valid values are pending, acknowledged, in_progress, resolved and rejected. Invalid enum returns 400 `Invalid status`. An omitted or empty message produces a status-change note. Resolving stamps `resolved_at`. Returns full `ComplaintDetailOut`.

```http
PATCH /api/complaints/42/status
Authorization: Bearer <STAFF_ACCESS_TOKEN>
Content-Type: application/json

{"status":"acknowledged","message":"Demo staff reviewed the report."}

200 OK
{"id":42,"reference_code":"CX-2612-0042","title":"Urgent lab issue","description":"An urgent fixture requires attention.","category":{"id":1,"name":"Facilities Demo","icon":"alert-circle","base_weight":40,"department":"Facilities Demo"},"reporter_name":"Anonymous citizen","location_text":"Demo lab","latitude":null,"longitude":null,"image_path":null,"status":"acknowledged","priority":"medium","priority_score":57,"upvotes":1,"is_anonymous":true,"possible_duplicate_of":null,"assigned_department":"Facilities Demo","created_at":"2026-12-03T10:00:00","updated_at":"2026-12-03T10:04:00","resolved_at":null,"updates":[{"id":81,"author_name":"CivicTrack AI","message":"Complaint registered and auto-scored as MEDIUM priority (score 56/100).","new_status":"pending","created_at":"2026-12-03T10:00:00"},{"id":82,"author_name":"Demo Staff","message":"Demo staff reviewed the report.","new_status":"acknowledged","created_at":"2026-12-03T10:04:00"}]}
```

### `POST /api/complaints/{complaint_id}/comment`

Requires staff or admin bearer. JSON `message` string required. Optional `new_status` and `author_name` are parsed but ignored. No status mutation. Returns the full `ComplaintDetailOut` with a new update. A missing message returns 422.

```http
POST /api/complaints/42/comment
Authorization: Bearer <STAFF_ACCESS_TOKEN>
Content-Type: application/json

{"message":"Demo maintenance inspection scheduled."}

200 OK
{"id":42,"reference_code":"CX-2612-0042","title":"Urgent lab issue","description":"An urgent fixture requires attention.","category":{"id":1,"name":"Facilities Demo","icon":"alert-circle","base_weight":40,"department":"Facilities Demo"},"reporter_name":"Anonymous citizen","location_text":"Demo lab","latitude":null,"longitude":null,"image_path":null,"status":"acknowledged","priority":"medium","priority_score":57,"upvotes":1,"is_anonymous":true,"possible_duplicate_of":null,"assigned_department":"Facilities Demo","created_at":"2026-12-03T10:00:00","updated_at":"2026-12-03T10:04:00","resolved_at":null,"updates":[{"id":81,"author_name":"CivicTrack AI","message":"Complaint registered and auto-scored as MEDIUM priority (score 56/100).","new_status":"pending","created_at":"2026-12-03T10:00:00"},{"id":82,"author_name":"Demo Staff","message":"Demo staff reviewed the report.","new_status":"acknowledged","created_at":"2026-12-03T10:04:00"},{"id":83,"author_name":"Demo Staff","message":"Demo maintenance inspection scheduled.","new_status":null,"created_at":"2026-12-03T10:05:00"}]}
```

## Analytics example

### `GET /api/analytics`

Public. No date or department inputs. It aggregates current database contents across all complaints. The 14 calendar buckets are ordered oldest to newest up to the current UTC date. The example assumes a single report filed on the final UTC day.

```http
GET /api/analytics

200 OK
{"total_complaints":1,"resolved":0,"pending":0,"in_progress":0,"rejected":0,"avg_resolution_hours":null,"by_category":{"Facilities Demo":1},"by_priority":{"medium":1},"by_status":{"acknowledged":1},"trend_last_14_days":[{"date":"2026-11-20","filed":0,"resolved":0},{"date":"2026-11-21","filed":0,"resolved":0},{"date":"2026-11-22","filed":0,"resolved":0},{"date":"2026-11-23","filed":0,"resolved":0},{"date":"2026-11-24","filed":0,"resolved":0},{"date":"2026-11-25","filed":0,"resolved":0},{"date":"2026-11-26","filed":0,"resolved":0},{"date":"2026-11-27","filed":0,"resolved":0},{"date":"2026-11-28","filed":0,"resolved":0},{"date":"2026-11-29","filed":0,"resolved":0},{"date":"2026-11-30","filed":0,"resolved":0},{"date":"2026-12-01","filed":0,"resolved":0},{"date":"2026-12-02","filed":0,"resolved":0},{"date":"2026-12-03","filed":1,"resolved":0}],"sla_breaches":0}
```

## Static and generated routes

| Method and path | Contract | Synthetic example |
| --- | --- | --- |
| `GET /uploads/{path}` and `HEAD /uploads/{path}` | Public FastAPI StaticFiles mount backed by local directory. Path supplied in `image_path`. 200 with file bytes or head metadata for a found file and 404 for a missing file. Other methods are rejected by StaticFiles. | `GET /uploads/demo-photo.png` → `200 Content-Type: image/png` with synthetic bytes if the file exists. |
| `GET/HEAD /openapi.json` | Public framework-generated OpenAPI contract for declared routes. | `GET /openapi.json` → `200` JSON with `openapi`, `info` and `paths`. |
| `GET/HEAD /docs` and `GET/HEAD /redoc` | Public autogenerated Swagger UI and ReDoc HTML. | `GET /docs` → `200` HTML for CivicTrack API. |
| `GET/HEAD /docs/oauth2-redirect` | Public framework-generated Swagger OAuth helper page. | `GET /docs/oauth2-redirect` → `200` HTML. |

The [roadmap](REMAINING_WORK.md) describes future access, ownership, assignment and voting requirements. The repository defines no campus API contracts for departments, administration, private cases, individual user votes, notifications or moderation.
