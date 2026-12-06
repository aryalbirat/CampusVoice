# Database documentation

SQLite uses `civictrack.db` inside `CAMPUSVOICE_DATA_DIR`, the compatible `CIVICTRACK_DATA_DIR`, or `backend/app`. The accompanying `uploads/` directory holds file bytes. `PRAGMA foreign_keys=ON` applies on each application connection. [Database engine](../backend/app/database.py)

```mermaid
erDiagram
    DEPARTMENTS o|--o{ USERS : assigns
    DEPARTMENTS ||--o{ CATEGORIES : routes
    DEPARTMENTS o|--o{ COMPLAINTS : handles
    USERS o|--o{ COMPLAINTS : reports
    CATEGORIES ||--o{ COMPLAINTS : classifies
    COMPLAINTS o|--o{ COMPLAINTS : suggests
    COMPLAINTS ||--o{ COMPLAINT_UPDATES : records
    USERS ||--o| STUDY_PROFILES : saves
    COMPLAINTS ||--o{ COMMUNITY_COMMENTS : hosts
    USERS ||--o{ COMMUNITY_COMMENTS : writes
    USERS o|--o{ COMMUNITY_COMMENTS : moderates
    COMPLAINTS ||--o{ VOTES : receives
    USERS ||--o{ VOTES : casts
    COMPLAINTS ||--o{ NOTIFICATIONS : concerns
    USERS ||--o{ NOTIFICATIONS : receives
    COMPLAINTS o|--o{ UPVOTES : archives

    DEPARTMENTS {
      int id PK
      string name UK
      bool handles_restricted
    }
    USERS {
      int id PK
      string email UK
      string hashed_password
      string role
      int department_id FK
      bool is_active
      int session_version
    }
    CATEGORIES {
      int id PK
      int department_id FK
      int base_weight
    }
    COMPLAINTS {
      int id PK
      string reference_code UK
      int reporter_id FK
      int category_id FK
      int department_id FK
      int possible_duplicate_of FK
      bool is_restricted
      bool is_anonymous
      string status
    }
    COMPLAINT_UPDATES {
      int id PK
      int complaint_id FK
      string new_status
    }
    STUDY_PROFILES {
      int user_id PK,FK
      string programme
      int semester
      int academic_year
    }
    COMMUNITY_COMMENTS {
      int id PK
      int complaint_id FK
      int author_id FK
      int moderator_id FK
      datetime hidden_at
      datetime moderated_at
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
      datetime read_at
    }
    UPVOTES {
      int id PK
      int complaint_id FK
      string voter_fingerprint
    }
```

| Table | Data and constraints |
| --- | --- |
| `users` | Name, unique stored email, bcrypt digest, role, optional staff assignment, access state, session version and creation time. |
| `departments` | Stable ID, SQLite case-insensitive unique name and restricted-handling flag. |
| `categories` | Unique name, icon, 0–100 base weight in new databases and default department FK. |
| `complaints` | Unique reference, required title/description, category, owner, assignment, privacy flags, priority, status, optional duplicate and score, optional attachment key and timestamps. New cases require an owner and routable department at the API. |
| `complaint_updates` | Required complaint FK, message, author label, optional status and timestamp. Timeline order uses update ID. |
| `study_profiles` | Optional student programme, semester and year. The user ID is both the primary key and a foreign key. A student can clear the row. |
| `community_comments` | Public discussion text, case and author FKs, rendered display name, creation time, and the last moderator and visibility state. Counts derive from published rows. |
| `votes` | Composite primary key `(complaint_id, voter_id)`, both foreign keys. CHECK permits only `-1` or `1`. |
| `notifications` | Required user and complaint FKs, message, creation time and optional read time. |
| `upvotes` | Archived IP-fingerprint rows. Historical complaint counters are preserved. Current voting and Wilson use `votes`. |

## Migration and recovery

Initialization creates missing tables. SQLite `user_version=1` adds missing department foreign keys, restricted visibility and duplicate similarity. It backfills IDs from legacy labels and adds the campus catalog. SQLite `user_version=2` adds the profile and comment tables, plus access flags and session versions on users. Existing accounts default to active with session version zero. Older municipal cases retain their public classification, fields and stored priority. Their original nullability remains. New submissions use current validation. [Initializer](../backend/app/initialize.py) · [Legacy migration test](../backend/tests/test_migration.py)

Complaint creation, initial timeline, and staff updates with notifications are transactional. Attachments live outside SQLite. The application removes a newly written file on an ordinary failed creation. A crash at that boundary can leave an orphan. Back up the whole data folder with the app stopped. For rollback, pair the previous application version with its pre-upgrade backup. The version-one binary rejects the version-two database. Normal starts run without a reset. Explicit demo seeding skips any database with users or complaints.
