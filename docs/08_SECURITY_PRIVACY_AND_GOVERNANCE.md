# 08. Security, Privacy & Governance Controls

Every safeguard below is verified directly against `backend/app/auth.py`, `backend/app/main.py`, `backend/app/schemas.py`, `backend/app/routers/auth_router.py`, `backend/app/routers/complaints_router.py`, and `backend/app/routers/admin_router.py`. CampusVoice is an academic prototype for synthetic data; open production limitations and dependency advisories are documented separately in [10_SETUP_DEPLOYMENT_AND_LIMITATIONS.md](10_SETUP_DEPLOYMENT_AND_LIMITATIONS.md).

---

## 1. Password Hashing & Credential Hygiene

- **Adaptive Salted Bcrypt:** Configured via `CryptContext(schemes=["bcrypt"], bcrypt__rounds=12, deprecated="auto")` with pinned `bcrypt 4.0.1` (`passlib 1.7.4`). Stored digests begin with `$2b$12$` and are excluded from all API response schemas (`UserOut`, `SessionUserOut`, `StudentDirectoryEntry`).
- **Explicit Byte & Character Bounds:** Registration (`UserCreate`) requires `10–72` characters; both login and registration validate `len(password.encode("utf-8")) <= 72` and reject NUL bytes (`"\0"`) to prevent silent bcrypt truncation or errors on multi-byte UTF-8 input.
- **Blocked Legacy Upstream Credentials:** `auth_router.py:9-12, 30` explicitly rejects the inherited CivicTrack default credentials (`admin@civictrack.gov` / `admin123` and `staff@civictrack.gov` / `staff123`) even if present inside an upgraded legacy database.
- **Non-Enumerating Login & Scrubbed Validation Errors:** Failed logins always return `401 "Incorrect email or password"`. `main.py:48-52` overrides `RequestValidationError` to emit only `loc` and `msg`, stripping Pydantic's `input` echo so invalid passwords are never reflected in `422` responses.

---

## 2. JWT Sessions, HttpOnly Cookies & CSRF Defense

- **HS256 Token Claims (`auth.py:38-44, 68-74`):** Tokens embed `sub` (stringified integer ID), `iss="CampusVoice"`, `iat`, `exp` (`120` minutes), and `ver` (`session_version`). Decoding enforces `algorithms=["HS256"]`, `issuer="CampusVoice"`, `require_exp=True`, `require_sub=True`, and `0 < user_id < 2^63`.
- **Signing Key Governance (`auth.py:16-19`):** If `CAMPUSVOICE_JWT_SECRET` is provided, startup enforces `>= 32` UTF-8 bytes (raising `RuntimeError` if shorter). When unset, `secrets.token_urlsafe(48)` generates a fresh per-process secret so no key is ever embedded in source code.
- **Browser Cookie Protection (`auth.py:47-49`):** `set_session` sets cookie `campusvoice_session` with `httponly=True`, `samesite="strict"`, `path="/api"`, `max_age=7200`, and `secure=True` when `CAMPUSVOICE_SECURE_COOKIE=1`. JavaScript cannot access the token (mitigating XSS token theft), and `AuthContext.jsx` purges any legacy `localStorage.getItem("civictrack_token")`.
- **Custom-Header CSRF Mitigation (`auth.py:64-66`, `auth_router.py:39-40`):** Every cookie-authenticated mutating request (`POST`, `PUT`, `PATCH`, `DELETE`, including `POST /api/auth/logout`) requires `X-CampusVoice-Request: 1` (sent automatically by Axios in `client.js`), returning `403` if absent. Combined with `SameSite=Strict` and explicit CORS origin checks, cross-site state-changing form/fetch attacks are blocked.

---

## 3. Instant Session Revocation (`session_version`) & Write-Lock Re-Checks

- On every authenticated request, `get_current_user` fetches the live `User` row from SQLite and checks both `user.is_active == True` and `user.session_version == payload.get("ver", 0)`.
- When an administrator suspends or reinstates a student via `PATCH /api/admin/students/{user_id}/access`, `student.session_version += 1` commits atomically under `BEGIN IMMEDIATE`. Every existing browser cookie and bearer token for that student is rejected with `401` on the very next request—even after reinstatement, requiring a fresh login while keeping all historical complaints intact.
- Student write handlers (`update_study_profile`, `create_complaint`, `post_discussion_comment`, `edit_complaint`, `withdraw_complaint`, `change_vote`) call `auth.require_unchanged_session(db, user)` *after* acquiring `BEGIN IMMEDIATE`, closing time-of-check-to-time-of-use (TOCTOU) race windows against concurrent suspension.

---

## 4. RBAC, Orthogonal Privacy & `404` Existence Concealment

- **Server-Side Role Enforcement:** Public registration always assigns `RoleEnum.citizen` (`extra="forbid"` rejects injected `role` fields). Only administrators can provision `staff` accounts or reassign offices (`require_admin`). Staff mutations call `get_managed_case` to re-verify live department assignment (`case.department_id == staff.department_id`), restricted handling eligibility (`not case.is_restricted or staff.department_ref.handles_restricted`), and `NEXT_STATUSES`.
- **Anonymity vs. Confidentiality Separation:**
  - `is_anonymous = True` omits `reporter_name` (`None`) on every summary/detail payload (including migrated historical anonymous reports) while keeping `reporter_id` internal for `My complaints` and notifications.
  - `is_restricted = True` (auto-enforced for `Student Welfare` and optional on all categories) routes the grievance to `Student Support` and limits access solely to the owner, assigned restricted-department officers, and administrators.
- **`404` Concealment & Zero Indirect Leaks:** `get_case` returns `404 "Complaint not found"` to unauthorized callers for restricted or withdrawn cases instead of `403`, preventing ID-enumeration existence oracles. `utils.public_complaints` excludes restricted and withdrawn records from public search/feeds, `/vote-state`, duplicate candidate matching, public discussions, `/api/analytics/public`, `/api/analytics`, and comment moderation queues.
- **Privacy in Governance & Discussions:** Public discussion responses strip `author_id`, default to `"Anonymous student"`, and force `"Anonymous student"` if an anonymous case owner comments. Administrator student directories omit `study_profile` and `session_version`.

---

## 5. Private Attachment Upload & Download Pipeline

1. **No Static Exposure:** `UPLOAD_DIR` is never mounted on FastAPI via `StaticFiles`.
2. **Pre-Parse Size Ceiling (`main.py:34-39`):** Middleware requires a numeric `Content-Length` on `POST /api/complaints` (`411` if missing/invalid) and rejects requests exceeding `MAX_IMAGE_BYTES + 65536` (`5,308,416` bytes → `413`). *(In Docker, Nginx also enforces `client_max_body_size 6m`.)*
3. **Byte Limit & Magic-Byte Signature Validation (`complaints_router.py:131-170`):** Reads at most `5 MiB + 1` bytes (`413` if exceeded); verifies leading magic bytes (`\x89PNG\r\n\x1a\n` for PNG, `\xff\xd8\xff` for JPEG) and requires exact agreement with declared `image.content_type` (`image/png` or `image/jpeg`, `415` otherwise).
4. **Randomized Storage & Authorized Downloads (`complaints_router.py:170, 198-206, 364-380`):** Generates a 32-hex UUID filename (`{uuid4().hex}{ext}`), opens exclusively (`"xb"`), and unlinks on ordinary exceptions. Downloads are permitted solely to the owner or assigned handler after re-checking filename regex (`[a-f0-9]{32}\.(?:png|jpe?g)`), non-symlink status, and 8-byte image signature, streaming as `application/octet-stream`.

---

## 6. Network, CORS & HTTP Security Header Hygiene

- **HTTP Response Headers (`main.py:40-45`):** All responses include `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer`; all `/api/` responses include `Cache-Control: no-store`.
- **Explicit CORS Allowlist (`main.py:22-29`):** Permits only explicit origins listed in `CAMPUSVOICE_ORIGINS` (default `http://localhost:5173,http://127.0.0.1:5173`), discarding any wildcard `"*"` entry, with `allow_credentials=True` and methods restricted to `GET, POST, PATCH, PUT, DELETE`.
- **Operational Data Minimization:** Uvicorn runs with `--no-access-log`; SQLAlchemy runs with `hide_parameters=True`; local launcher binds exclusively to `127.0.0.1`.
