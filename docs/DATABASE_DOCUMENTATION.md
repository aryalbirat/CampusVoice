# Database documentation

The five tables below are the complete ORM model inventory. [Models](../backend/app/models.py#L31) and [database configuration](../backend/app/database.py#L5) are the schema sources. This dictionary describes declarations in the checkout. The audit did not open a real complaint database or run the ORM against one.

## Storage and initialization

- SQLite uses `backend/app/civictrack.db`, anchored to the package directory. There is no database URL environment override. SQLAlchemy sets `check_same_thread=False` and creates a session per request.
- [Main](../backend/app/main.py#L9) creates absent tables through `Base.metadata.create_all`. This does not apply schema changes to an existing table. No Alembic, schema-version table, migration scripts or indexed DDL beyond model declarations were found.
- The [seed module](../backend/app/seed.py#L12) drops and recreates mapped tables. A fresh seed generates ten municipal categories, five synthetic demo users across the three roles, and 25 complaints with synthetic locations, random statuses, ages and back counts. It can create timeline rows and resolved timestamps, but does not create matching `upvotes` rows. Random values vary and can even put a resolution or update after the current time when a recent case receives a positive random offset. Startup scripts and the backend image invoke this reset.
- Files live outside SQLite in `backend/app/uploads/`, with relative URL strings on complaints. A database reset does not clean old files. Compose mounts `/app/app`, which includes source, database and uploads. Ordinary manual Uvicorn restarts preserve the file.
- Logical FK declarations appear below. The connection setup does not enable SQLite `PRAGMA foreign_keys=ON`. Runtime FK enforcement is unverified and must not be assumed. There are no database-side cascade directives. SQLAlchemy's `Complaint.updates` relationship has ORM delete-orphan cascade and orders by `created_at`.
- `NN` means required at the mapped SQLite schema level, `Y` means nullable, and defaults are SQLAlchemy-side. Integer IDs are primary keys and explicitly indexed in the model. SQLite type affinity derives from SQLAlchemy types. `UTC now` is a naive `datetime.utcnow` value.

## Seeded category routing

These are the bundled categories and their initial routing targets. The live category endpoint reads database rows, so a clean schema has no categories before fixture insertion. [Seed definitions](../backend/app/seed.py#L18)

| Category | Base weight | Department label |
| --- | ---: | --- |
| Roads & Potholes | 32 | Public Works |
| Water Supply | 40 | Water Board |
| Electricity & Streetlights | 36 | Electricity Dept |
| Sanitation & Garbage | 28 | Sanitation Dept |
| Public Safety | 48 | Police & Safety |
| Sewage & Drainage | 40 | Water Board |
| Illegal Construction | 24 | Urban Planning |
| Stray Animals | 20 | Animal Control |
| Noise Pollution | 16 | Environment Dept |
| Parks & Public Spaces | 16 | Parks Dept |

## Data dictionary

### `users`

| Field | SQLAlchemy type | Null | Constraints/default and meaning |
| --- | --- | --- | --- |
| `id` | Integer | NN | PK, indexed |
| `name` | String | NN | Display name, no unique or max-length constraint |
| `email` | String | NN | Unique index, Pydantic EmailStr at auth boundary |
| `hashed_password` | String | NN | bcrypt hash, excluded from user DTO |
| `role` | Enum | Y | Defaults `citizen`. Values `citizen`, `staff`, `admin` |
| `department` | String | Y | Department label, no FK or permission mapping |
| `created_at` | DateTime | Y | UTC now |

### `categories`

| Field | SQLAlchemy type | Null | Constraints/default and meaning |
| --- | --- | --- | --- |
| `id` | Integer | NN | PK, indexed |
| `name` | String | NN | Unique category label |
| `icon` | String | Y | Defaults `alert-circle` |
| `base_weight` | Integer | Y | Defaults 40. No database range constraint |
| `department` | String | Y | Defaults `General Services`. Initial routing label |

### `complaints`

| Field | SQLAlchemy type | Null | Constraints/default and meaning |
| --- | --- | --- | --- |
| `id` | Integer | NN | PK, indexed, numeric detail key |
| `reference_code` | String | Y | Unique index. Generated CX tracking code |
| `title` | String | NN | Handler strips whitespace |
| `description` | Text | NN | Handler strips whitespace |
| `category_id` | Integer | Y | FK `categories.id`. Create API requires valid category |
| `reporter_id` | Integer | Y | FK `users.id`. Null for guests and retained for signed-in anonymous submissions |
| `reporter_name` | String | Y | Reporter display string. May be null, a guest-supplied value or the anonymity label |
| `location_text` | String | Y | Optional location string |
| `latitude` | Float | Y | Optional coordinate, no geographic bounds |
| `longitude` | Float | Y | Optional coordinate, no geographic bounds |
| `image_path` | String | Y | Relative path under the public uploads mount |
| `status` | Enum | Y | Defaults `pending`. Values `pending`, `acknowledged`, `in_progress`, `resolved`, `rejected` |
| `priority` | Enum | Y | Defaults `medium`. Values `low`, `medium`, `high`, `critical` |
| `priority_score` | Integer | Y | Defaults 40. Helper clamps to 0–100 |
| `upvotes` | Integer | Y | Defaults 0. Denormalized count, no nonnegative DB constraint |
| `is_anonymous` | Boolean | Y | Defaults false |
| `possible_duplicate_of` | Integer | Y | Self-FK `complaints.id`. Does not encode the ratio |
| `assigned_department` | String | Y | Snapshot of category department text |
| `created_at` | DateTime | Y | UTC now |
| `updated_at` | DateTime | Y | UTC now, ORM update default |
| `resolved_at` | DateTime | Y | Set by accepted resolve request. Can remain set after reopen |

### `complaint_updates`

| Field | SQLAlchemy type | Null | Constraints/default and meaning |
| --- | --- | --- | --- |
| `id` | Integer | NN | PK, indexed |
| `complaint_id` | Integer | Y | FK `complaints.id` |
| `author_name` | String | Y | Defaults `System`. Snapshot of staff name or system author label |
| `message` | Text | NN | Initial system entry, status message or staff note |
| `new_status` | Enum | Y | Same status enum as complaint. Null for standalone staff notes |
| `created_at` | DateTime | Y | UTC now |

### `upvotes`

| Field | SQLAlchemy type | Null | Constraints/default and meaning |
| --- | --- | --- | --- |
| `id` | Integer | NN | PK, indexed |
| `complaint_id` | Integer | Y | FK `complaints.id` |
| `voter_fingerprint` | String | Y | Non-unique index. SHA-256 of client host plus complaint ID |

There is no vote composite uniqueness, user FK, vote value or creation timestamp. No index is declared for category/status/time, department/ownership or complaint FK columns. Python enums drive application mappings, with no model-declared enum `CHECK` overrides. Many model columns permit null while API response models expect values. Database writes outside normal handlers can therefore break serialization or analytics. [Models](../backend/app/models.py), [response schemas](../backend/app/schemas.py#L71)

Roles are an enum. Categories and complaints store department text. Images use a path, comments/status history use `complaint_updates`, and assignment is a text snapshot. The model inventory also establishes the absence of dedicated department, assignment, attachment, notification, moderation/report, feedback and audit-log tables.

## Entity relationship diagram

### 11. Declared entities

Optional relationship markers reflect nullable FK declarations. Assigned department is a string and appears as an attribute. FK arrows describe the schema design.

```mermaid
erDiagram
  USERS o|--o{ COMPLAINTS : reports
  CATEGORIES o|--o{ COMPLAINTS : classifies
  COMPLAINTS o|--o{ COMPLAINTS : possible_duplicate_of
  COMPLAINTS o|--o{ COMPLAINT_UPDATES : timeline
  COMPLAINTS o|--o{ UPVOTES : receives

  USERS {
    int id PK
    string email UK
    string role
    string department
  }
  CATEGORIES {
    int id PK
    string name UK
    int base_weight
    string department
  }
  COMPLAINTS {
    int id PK
    string reference_code UK
    int category_id FK
    int reporter_id FK
    int possible_duplicate_of FK
    string assigned_department
    string status
    string priority
    int upvotes
    string image_path
  }
  COMPLAINT_UPDATES {
    int id PK
    int complaint_id FK
    string author_name
    text message
    string new_status
  }
  UPVOTES {
    int id PK
    int complaint_id FK
    string voter_fingerprint
  }
```
