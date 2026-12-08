# 04. Database Design, Data Modeling & Migrations

Verified directly against `backend/app/models.py`, `backend/app/database.py`, `backend/app/initialize.py`, and `backend/app/seed.py`. SQLite stores all 10 normalized tables in `<DATA_DIR>/campusvoice.db` (where `DATA_DIR` resolves from `CAMPUSVOICE_DATA_DIR`, defaulting to `backend/app`), while attachment bytes reside in `<DATA_DIR>/uploads/`. All `DateTime` columns store naive UTC (`utc_now()`) and are serialized with explicit `+00:00` offsets in API responses.

---

## 1. Entity-Relationship Diagram (All 10 Tables)

```mermaid
erDiagram
    DEPARTMENTS o|--o{ USERS : "assigns staff"
    DEPARTMENTS ||--o{ CATEGORIES : "default routing"
    DEPARTMENTS o|--o{ COMPLAINTS : "handles"
    USERS o|--o{ COMPLAINTS : "reports"
    CATEGORIES ||--o{ COMPLAINTS : "classifies"
    COMPLAINTS o|--o{ COMPLAINTS : "possible_duplicate_of"
    COMPLAINTS ||--o{ COMPLAINT_UPDATES : "records timeline"
    USERS ||--o| STUDY_PROFILES : "saves private profile"
    COMPLAINTS ||--o{ COMMUNITY_COMMENTS : "hosts discussion"
    USERS ||--o{ COMMUNITY_COMMENTS : "authors"
    USERS o|--o{ COMMUNITY_COMMENTS : "moderates"
    COMPLAINTS ||--o{ VOTES : "receives"
    USERS ||--o{ VOTES : "casts"
    COMPLAINTS ||--o{ NOTIFICATIONS : "triggers"
    USERS ||--o{ NOTIFICATIONS : "receives"
    COMPLAINTS o|--o{ UPVOTES : "archives legacy"

    DEPARTMENTS {
      int id PK
      string name UK
      bool handles_restricted
    }
    USERS {
      int id PK
      string name
      string email UK
      string hashed_password
      string role
      string department
      int department_id FK
      bool is_active
      int session_version
      datetime created_at
    }
    CATEGORIES {
      int id PK
      string name UK
      string icon
      int base_weight
      string department
      int department_id FK
    }
    STUDY_PROFILES {
      int user_id PK,FK
      string programme
      int semester
      int academic_year
    }
    COMPLAINTS {
      int id PK
      string reference_code UK
      string title
      text description
      int category_id FK
      int reporter_id FK
      string reporter_name
      string location_text
      float latitude
      float longitude
      string image_path
      string status
      string priority
      int priority_score
      int upvotes
      bool is_anonymous
      bool is_restricted
      int possible_duplicate_of FK
      float duplicate_similarity
      string assigned_department
      int department_id FK
      datetime created_at
      datetime updated_at
      datetime resolved_at
    }
    COMPLAINT_UPDATES {
      int id PK
      int complaint_id FK
      string author_name
      text message
      string new_status
      datetime created_at
    }
    COMMUNITY_COMMENTS {
      int id PK
      int complaint_id FK
      int author_id FK
      string display_name
      text message
      datetime created_at
      datetime hidden_at
      datetime moderated_at
      int moderator_id FK
    }
    VOTES {
      int complaint_id PK,FK
      int voter_id PK,FK
      int value
    }
    NOTIFICATIONS {
      int id PK
      int user_id FK
      int complaint_id FK
      string message
      datetime created_at
      datetime read_at
    }
    UPVOTES {
      int id PK
      int complaint_id FK
      string voter_fingerprint
    }
```

---

## 2. Complete 10-Table Data Dictionary

### 2.1 `departments` — Campus Offices & Restricted-Handling Eligibility
| Column | SQL Type | Constraints / Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK` | Stable numeric office ID enabling safe department renames. |
| `name` | `VARCHAR(100)` | `UNIQUE`, `NOT NULL`, `COLLATE NOCASE` | Case-insensitive unique campus office name. |
| `handles_restricted` | `BOOLEAN` | `NOT NULL`, default `False` | Identifies offices authorized to process confidential restricted complaints (`Student Support`). |

### 2.2 `users` — Students (`citizen`), Staff & Administrators
| Column | SQL Type | Constraints / Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK`, `INDEX` | Account primary key. |
| `name` | `VARCHAR` | `NOT NULL` | Display name (`2–100` chars at API). |
| `email` | `VARCHAR` | `UNIQUE`, `INDEX`, `NOT NULL` | Lowercased email queried case-insensitively (`func.lower`). |
| `hashed_password` | `VARCHAR` | `NOT NULL` | Passlib bcrypt digest (`$2b$12$...`); never serialized in API responses. |
| `role` | `ENUM(RoleEnum)` | `NOT NULL`, default `citizen` | `citizen` (student), `staff`, or `admin`. |
| `department` | `VARCHAR` | Nullable | Legacy text label retained for migration compatibility. |
| `department_id` | `INTEGER` | `FK → departments.id`, `INDEX`, nullable | Relational office assignment for `staff` accounts (`NULL` for students/admins). |
| `is_active` | `BOOLEAN` | `NOT NULL`, default `True`, server default `1` | Access flag toggled by administrators during student suspension/reinstatement. |
| `session_version` | `INTEGER` | `NOT NULL`, default `0`, server default `0` | Incremented on access state change to immediately revoke all previously issued JWTs. |
| `created_at` | `DATETIME` | Default `utc_now` | Account creation timestamp (UTC). |

### 2.3 `categories` — Grievance Taxonomy & Routing Weights
| Column | SQL Type | Constraints / Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK`, `INDEX` | Category primary key. |
| `name` | `VARCHAR` | `UNIQUE`, `NOT NULL` | Unique category label (e.g., `Campus Safety`, `Student Welfare`). |
| `icon` | `VARCHAR` | Default `"alert-circle"` | UI icon identifier. |
| `base_weight` | `INTEGER` | `NOT NULL`, default `40`, `CHECK (base_weight BETWEEN 0 AND 100)` | Baseline risk weight (`w`) used in Weighted Priority Scoring. |
| `department` | `VARCHAR` | Default `"General Services"` | Legacy department text label retained alongside FK. |
| `department_id` | `INTEGER` | `FK → departments.id`, `NOT NULL` | Default campus office for automatic routing. |

### 2.4 `study_profiles` — Optional Private Student Academic Metadata
| Column | SQL Type | Constraints / Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `user_id` | `INTEGER` | `PK`, `FK → users.id` | 1:0..1 profile (`cascade="all, delete-orphan"` on `User.study_profile`). |
| `programme` | `VARCHAR(10)` | Nullable, `CHECK (programme IN ('BCA', 'BBM', 'BBS', 'BSW', 'Other'))` | Optional SWSC programme. |
| `semester` | `INTEGER` | Nullable, `CHECK (semester BETWEEN 1 AND 8)` | Optional current semester. |
| `academic_year` | `INTEGER` | Nullable, `CHECK (academic_year BETWEEN 1 AND 4)` | Optional academic year. |

### 2.5 `complaints` — Core Grievance Records
| Column | SQL Type | Constraints / Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK`, `INDEX` | Internal numeric case ID. |
| `reference_code` | `VARCHAR` | `UNIQUE`, `INDEX`, `NOT NULL` | Tracking identifier (`SWSC-YYMM-XXXXXXXXXXXX`). |
| `title` | `VARCHAR` | `NOT NULL` | Concise issue title (`5–160` chars at API). |
| `description` | `TEXT` | `NOT NULL` | Detailed description (`15–2000` chars at API). |
| `category_id` | `INTEGER` | `FK → categories.id`, `NOT NULL` | Assigned grievance category. |
| `reporter_id` | `INTEGER` | `FK → users.id`, nullable | Owning student account (required on new submissions; nullable for legacy guest records). |
| `reporter_name` | `VARCHAR` | Nullable | Legacy reporter name text retained for migrated rows. |
| `location_text` | `VARCHAR` | Nullable | Optional campus building/room location (`≤ 180` chars at API). |
| `latitude` | `FLOAT` | Nullable | Legacy geolocation column retained for migration compatibility (unused by CampusVoice). |
| `longitude` | `FLOAT` | Nullable | Legacy geolocation column retained for migration compatibility (unused by CampusVoice). |
| `image_path` | `VARCHAR` | Nullable | Randomized 32-hex filename (`<uuid4>.png` or `.jpg`) in private `UPLOAD_DIR`. |
| `status` | `ENUM(StatusEnum)` | `NOT NULL`, default `pending` | One of `pending`, `acknowledged`, `in_progress`, `resolved`, `rejected`, `withdrawn`. |
| `priority` | `ENUM(PriorityEnum)` | `NOT NULL`, default `medium` | Computed band: `low`, `medium`, `high`, `critical`. |
| `priority_score` | `INTEGER` | `NOT NULL`, default `40` | Computed operational urgency score (`0–100`). |
| `upvotes` | `INTEGER` | Default `0` | Archived historical IP counter retained for provenance; **does not drive active voting or Wilson ranking**. |
| `is_anonymous` | `BOOLEAN` | `NOT NULL`, default `False` | Redacts `reporter_name` (`None`) on API output when `True`. |
| `is_restricted` | `BOOLEAN` | `NOT NULL`, default `False`, server default `0`, `INDEX` | Restricts access strictly to owner, assigned restricted staff, and admins. |
| `possible_duplicate_of` | `INTEGER` | `FK → complaints.id`, nullable | Self-referential advisory link to closest open public same-category case. |
| `duplicate_similarity` | `FLOAT` | Nullable | Similarity percentage (`0.0–100.0`, 1 decimal) when `≥ 68.0%`. |
| `assigned_department` | `VARCHAR` | Nullable | Legacy text label retained for migration compatibility. |
| `department_id` | `INTEGER` | `FK → departments.id`, `INDEX`, nullable | Active relational office handling the case. |
| `created_at` | `DATETIME` | Default `utc_now` | Creation timestamp (UTC); drives SLA deadline & tie-breaking. |
| `updated_at` | `DATETIME` | Default `utc_now`, `onupdate=utc_now` | Last modification timestamp (UTC); drives `sort=activity` queue order. |
| `resolved_at` | `DATETIME` | Nullable | Resolution timestamp (UTC) set upon transition to `resolved`; drives mean resolution hours. |

### 2.6 `complaint_updates` — Authorized Chronological Case Timeline
| Column | SQL Type | Constraints / Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK`, `INDEX` | Monotonic ID governing strict chronological order (`order_by="ComplaintUpdate.id"`). |
| `complaint_id` | `INTEGER` | `FK → complaints.id`, `NOT NULL`, `INDEX` | Parent complaint (`cascade="all, delete-orphan"`). |
| `author_name` | `VARCHAR` | Default `"System"` | `"CampusVoice"` for system events or officer/admin display name. |
| `message` | `TEXT` | `NOT NULL` | Status note, official response, edit/withdrawal log, or reassignment note. |
| `new_status` | `ENUM(StatusEnum)` | Nullable | Populated on status transitions; `NULL` for comments/edits/reassignments. |
| `created_at` | `DATETIME` | Default `utc_now` | Event timestamp (UTC). |

### 2.7 `community_comments` — Public Student Discussion & Moderation
| Column | SQL Type | Constraints / Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK` | Comment ID driving newest-first order (`id DESC`). |
| `complaint_id` | `INTEGER` | `FK → complaints.id`, `NOT NULL`, `INDEX` | Target public complaint. |
| `author_id` | `INTEGER` | `FK → users.id`, `NOT NULL` | Authoring student ID (never returned in public discussion API). |
| `display_name` | `VARCHAR` | `NOT NULL` | `"Anonymous student"` (default or when anonymous owner comments) or student name. |
| `message` | `TEXT` | `NOT NULL`, `CHECK (length(message) BETWEEN 1 AND 1500)` | Discussion comment text. |
| `created_at` | `DATETIME` | `NOT NULL`, default `utc_now` | Creation timestamp (UTC). |
| `hidden_at` | `DATETIME` | Nullable | Non-null when hidden by admin; excludes comment from public views and `comment_count`. |
| `moderated_at` | `DATETIME` | Nullable | Timestamp of most recent hide/restore action. |
| `moderator_id` | `INTEGER` | `FK → users.id`, nullable | Administrator who last moderated the comment. |

### 2.8 `votes` — Active Account-Based Community Voting
| Column | SQL Type | Constraints / Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `complaint_id` | `INTEGER` | `PK`, `FK → complaints.id` | Composite PK part 1 (enforces ≤ 1 vote per student per complaint). |
| `voter_id` | `INTEGER` | `PK`, `FK → users.id` | Composite PK part 2. |
| `value` | `INTEGER` | `NOT NULL`, `CHECK (value IN (-1, 1))` | Vote direction: `+1` (upvote) or `-1` (downvote). |

### 2.9 `notifications` — Student In-App Event Alerts
| Column | SQL Type | Constraints / Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK` | Primary key (`id DESC` listing order). |
| `user_id` | `INTEGER` | `FK → users.id`, `NOT NULL`, `INDEX` | Recipient student (`complaint.reporter_id`). |
| `complaint_id` | `INTEGER` | `FK → complaints.id`, `NOT NULL` | Referenced complaint. |
| `message` | `VARCHAR` | `NOT NULL` | Notification text (status transition, official reply, or reassignment). |
| `created_at` | `DATETIME` | `NOT NULL`, default `utc_now` | Alert timestamp (UTC). |
| `read_at` | `DATETIME` | Nullable | Populated when student marks the notification read. |

### 2.10 `upvotes` — Archived Legacy IP-Fingerprint Upvotes
| Column | SQL Type | Constraints / Indexes | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PK`, `INDEX` | Legacy row identifier. |
| `complaint_id` | `INTEGER` | `FK → complaints.id`, nullable | Referenced legacy complaint. |
| `voter_fingerprint` | `VARCHAR` | `INDEX`, nullable | Archived upstream IP fingerprint; preserved read-only during migration and unused by CampusVoice. |

---

## 3. Concurrency, Integrity & Additive Migration Strategy

1. **Per-Connection SQLite Configuration (`backend/app/database.py`):**
   - `@event.listens_for(engine, "connect")` runs `PRAGMA foreign_keys=ON` on every connection to enforce referential integrity strictly at the database layer.
   - Registers `connection.create_function("wilson_score", 2, wilson_score, deterministic=True)` so SQLite evaluates Wilson lower-bound ordering natively in SQL prior to `LIMIT`/`OFFSET` pagination.
   - Configures `hide_parameters=True` on `create_engine` so SQL bind values never leak in database error logs.
2. **Serialized Write Transactions (`lock_writes(db)`):**
   - Critical write paths (submission, edit, withdrawal, voting, commenting, study-profile updates, lifecycle transitions, official responses, reassignment, student suspension, comment moderation, migrations, and demo seeding) invoke `BEGIN IMMEDIATE` before reading mutable state.
   - Acquiring SQLite's `RESERVED` lock upfront prevents lost updates under concurrent writes (such as concurrent threaded vote `PUT`s or a suspended student racing a write against `require_unchanged_session`).
3. **Attachment Atomicity & Backup Policy:**
   - During `POST /api/complaints`, the ORM flushes the complaint and initial update, writes the image with exclusive mode `"xb"`, and commits SQLite; any ordinary failure unlinks the newly written file (`upload.unlink(missing_ok=True)`). Only a hard process crash between disk write and SQLite commit could leave an orphan file.
   - Back up the entire `CAMPUSVOICE_DATA_DIR` folder (both `campusvoice.db` and `uploads/`) while the application is stopped.
4. **Safe Legacy Database File Migration & Additive Schema Migrations (`PRAGMA user_version` `0 → 1 → 2` in `backend/app/initialize.py`):**
   - **Legacy filename migration (`migrate_legacy_database_file`):** Runs before SQLAlchemy opens `campusvoice.db`. If `campusvoice.db` does not exist and a legacy `civictrack.db` exists in `DATA_DIR`, it atomically renames `civictrack.db` (and any SQLite `-wal`/`-shm`/`-journal` sidecars) to `campusvoice.db`, preserving all records and uploads. If **both** files exist, startup refuses to overwrite either and raises a descriptive `RuntimeError` instructing the operator to resolve the conflict or point `CAMPUSVOICE_DATA_DIR` to the intended folder.
   - Executed idempotently on FastAPI startup inside `BEGIN IMMEDIATE`.
   - **Forward-version guard:** Raises `RuntimeError` if `PRAGMA user_version > 2` so older binaries never corrupt newer databases.
   - **Version `0 → 1` (`migrate_legacy_schema`):** Creates missing tables, adds `department_id` (+ indexes) to `users`, `categories`, and `complaints`, backfills `departments` and `department_id` from legacy text labels, adds `is_restricted` (indexed) and `duplicate_similarity` to `complaints`, and inserts the 6 SWSC departments/categories (`ON CONFLICT DO NOTHING`) marking `Student Support` with `handles_restricted = 1`.
   - **Version `1 → 2`:** Ensures `study_profiles` and `community_comments` exist, adds `is_active` (`DEFAULT 1`) and `session_version` (`DEFAULT 0`) to `users`, and sets `PRAGMA user_version = 2`.

---

## 4. Seeded SWSC Catalog & Optional Synthetic Demo Fixtures

### Always-Initialized SWSC Catalog (`backend/app/initialize.py`)
| Category | Icon | Base Weight (`w`) | Default Department | `handles_restricted` / `requires_restricted` |
| :--- | :--- | :---: | :--- | :---: |
| **Campus Safety** | `shield-alert` | `56` | Campus Safety | `False` |
| **Student Welfare** | `heart-handshake` | `40` | Student Support | **`True`** (Restricted enforced automatically) |
| **IT and Connectivity** | `wifi` | `36` | IT Services | `False` |
| **Academic Services** | `graduation-cap` | `30` | Academic Affairs | `False` |
| **Campus Facilities** | `building-2` | `25` | Facilities | `False` |
| **Library Services** | `books` | `18` | Library | `False` |

### Opt-In Synthetic Demo Seed (`python -m app.seed --demo`)
Runs **only** against a database containing zero users and zero complaints (skips safely otherwise). All 7 accounts use synthetic password **`CampusVoice-Demo-2026`**:
- **Accounts (7):** `admin@swsc.example.com` (`admin`), `facilities@swsc.example.com` (`staff` → Facilities), `support@swsc.example.com` (`staff` → Student Support), `it@swsc.example.com` (`staff` → IT Services), `student1@swsc.example.com` (`citizen`), `student2@swsc.example.com` (`citizen`), `student3@swsc.example.com` (`citizen`, owner of the 6 seeded cases).
- **Cases (6, owned by `student3`):**
  1. *Broken fan in SWSC Room B204* — Campus Facilities (`pending`, public, 0 votes)
  2. *Loose handle on the library study room door* — Library Services (`acknowledged`, public, **2 up / 0 down** from `student1` & `student2`, Wilson `0.34237`)
  3. *Intermittent Wi-Fi in the computing lab* — IT and Connectivity (`in_progress`, public, 0 votes)
  4. *Missing study chair in the library* — Library Services (`pending`, public, **1 up / 1 down** from `student1` & `student2`, Wilson `0.09453`)
  5. *Account portal fails to load in Lab 2* — IT and Connectivity (`resolved`, public, 0 votes)
  6. *Private advising appointment request* — Student Welfare (`pending`, **`is_restricted = True`, `is_anonymous = True`**, routed to Student Support)
