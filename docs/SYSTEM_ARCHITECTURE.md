# System architecture

The repository implements a client–server SPA. React Router selects pages inside `AuthProvider` and the shared layout. Context holds the current account and bootstrap state. Pages use hooks for forms, data and errors. Reports uses URL query parameters for filters. Axios sends JSON or multipart over HTTP and attaches the browser's bearer token. React refreshes page data after changes through subsequent requests. See [App](../frontend/src/App.jsx#L18), [auth context](../frontend/src/context/AuthContext.jsx#L6) and [API client](../frontend/src/api/client.js#L3).

FastAPI registers three routers and a health handler. Synchronous handlers share the `get_db()` dependency, which creates and closes a SQLAlchemy session per dependency lifecycle. `Base.metadata.create_all` runs as the app module imports. SQLite stores records on disk. StaticFiles reads from a sibling upload directory. Logic is grouped in router functions and `utils.py`. No separate worker, message queue, notification transport, model-serving service or asynchronous escalation job appears in source. See [main](../backend/app/main.py#L9), [database](../backend/app/database.py#L5) and [models](../backend/app/models.py#L31).

## 1. System architecture

```mermaid
flowchart LR
  Person["Guest, citizen, staff or admin"] --> SPA["React SPA and BrowserRouter"]
  SPA --> State["Auth Context and localStorage"]
  SPA --> APIClient["Axios and VITE_API_URL"]
  APIClient --> API["FastAPI"]
  API --> Auth["Auth routes and bcrypt/JWT"]
  API --> Cases["Complaint routes"]
  API --> Stats["Analytics route"]
  Cases --> Heuristics["Priority and duplicate helpers"]
  Stats --> Heuristics
  Auth --> ORM["SQLAlchemy per-request session"]
  Cases --> ORM
  Stats --> ORM
  ORM --> DB[("SQLite civictrack.db")]
  Cases --> Store["Local uploads"]
  API --> Static["Public StaticFiles"]
  Static --> Store
```

## 2. Use cases

This actor diagram uses Mermaid flowchart notation. All account roles inherit public use cases. A token is optional for complaint creation. Both elevated roles have the same application capabilities.

```mermaid
flowchart LR
  G["Guest or any account"] --> Public["Browse, search, track, submit or back public reports"]
  G --> Access["Register citizen or sign in"]
  C["Authenticated account"] --> Me["Read own account and open My Reports"]
  S["Staff"] --> Dash["View shared dashboard"]
  A["Admin"] --> Dash
  S --> Act["Change status or add a public staff note"]
  A --> Act
  Act --> Cases["Any complaint"]
```

## 3. Overall system workflow

```mermaid
flowchart TD
  Start["Open SPA"] --> Pick{"Action"}
  Pick -->|Authenticate| Token["Issue or restore JWT"]
  Pick -->|File| Intake["Collect report and category"]
  Intake --> Triage["Score priority and check similar open cases"]
  Triage --> Route["Copy category department and persist pending case"]
  Route --> Timeline["Append system note"]
  Pick -->|Browse| Feed["Public list, detail and attachments"]
  Timeline --> Feed
  Feed --> Vote["Optional public backing vote and rescore"]
  Token --> Role{"Staff or admin?"}
  Role -->|Yes| Ops["Global queue and analytics"]
  Role -->|No| Own["Name-filtered My Reports"]
  Ops --> Update["Change status and append public update"]
  Update --> Feed
  Route --> View["Analytics calculates active SLA breaches on read"]
  Vote --> View
  Update --> View
```

## 4. Authentication sequence

Bearer tokens carry account ID (`sub`) and expiration. The backend reads the account and current role from SQLite. Invalid bearer on a public optional-auth action is treated as guest. Protected API routes return 401 when user lookup fails and 403 when a citizen invokes a staff action. Browser guards control route rendering and are separate from backend enforcement. [Auth source](../backend/app/auth.py#L12)

```mermaid
sequenceDiagram
  actor U as User
  participant S as React AuthContext
  participant A as FastAPI auth
  participant D as SQLite
  U->>S: Enter email and password or register
  S->>A: POST JSON to auth login or register
  A->>D: Look up email or save bcrypt hash as citizen
  A-->>S: User DTO and expiring JWT on success
  S->>S: Store JWT in localStorage
  S->>A: GET /api/auth/me with bearer on reload
  A->>A: Decode JWT and check expiration
  A->>D: Fetch account by subject
  A-->>S: User and role or 401
  S->>S: Update context and apply route guard
```

## 5. Complaint submission sequence

```mermaid
sequenceDiagram
  actor U as Guest or account
  participant S as Submit page
  participant A as Complaint router
  participant H as Triage helpers
  participant D as SQLite
  U->>S: Complete form
  S->>A: GET categories
  A->>D: Read categories
  A-->>S: Categories and base weights
  S->>S: Calculate browser priority preview
  S->>A: POST multipart report and optional bearer
  A->>D: Validate category and optionally resolve account
  opt Photo
    A->>A: Save UUID filename in local uploads
  end
  A->>H: Score text, check duplicate, generate reference
  H->>D: Read recent open candidates and check reference
  A->>D: Commit pending complaint with department string
  A->>D: Commit initial system timeline note
  A-->>S: Complaint detail
```

## 6. Complaint voting sequence

```mermaid
sequenceDiagram
  actor V as Any caller
  participant S as Feed or detail
  participant A as Complaint router
  participant D as SQLite
  V->>S: Back report
  S->>A: POST complaint upvote
  A->>D: Find report and check host-and-ID fingerprint
  alt Fingerprint already recorded
    A-->>S: 400 duplicate
  else New fingerprint
    A->>A: Increase count and recalculate priority
    A->>D: Commit Upvote and updated Complaint
    A-->>S: Complaint summary
    S->>A: Reload current list or detail
  end
```

## 7. Complaint assignment sequence

The implemented assignment step occurs only on intake. No staff account or department record is selected. The future workflow below is an implementation boundary.

```mermaid
sequenceDiagram
  participant A as Complaint creation handler
  participant D as SQLite
  participant S as Submit confirmation and detail UI
  A->>D: Read category by category ID
  D-->>A: Category and department text
  A->>A: Copy category.department to assigned_department
  A->>D: Save complaint
  A-->>S: Return assignment text
  S->>S: Display department label
  Note over A,D: Proposed separately: authorized reassignment, assignee and assignment history
```

## 8. Complaint resolution sequence

```mermaid
sequenceDiagram
  actor S as Staff or admin
  participant UI as Detail or dashboard
  participant API as Complaint status handler
  participant D as SQLite
  S->>UI: Choose status and optional detail-page note
  UI->>API: PATCH status with bearer
  API->>D: Look up user and complaint
  API->>API: Require staff/admin and parse status enum
  opt Status is resolved
    API->>API: Set resolved_at to current UTC
  end
  API->>D: Commit case state and timeline note with operator name
  API-->>UI: Updated complaint detail
  UI->>API: Reload detail or dashboard data
```

The [priority and duplicate workflows](ALGORITHMS.md#workflow-diagrams) document diagrams 9 and 10. The [entity relationship diagram](DATABASE_DOCUMENTATION.md#entity-relationship-diagram) is diagram 11. Ownership-aware assignment, private reporting, verified-user voting and automated escalation are [proposed work](REMAINING_WORK.md).
