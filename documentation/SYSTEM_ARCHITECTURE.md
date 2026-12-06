# System architecture

```mermaid
flowchart LR
  Browser["React in the browser"] --> Proxy["Vite or Nginx"]
  Proxy -->|"/api"| API["FastAPI routers"]
  API --> Auth["JWT identity and role dependencies"]
  API --> Policy["Complaint visibility and workflow"]
  API --> Logic["Priority, sequence similarity, Wilson scoring"]
  Auth --> ORM["SQLAlchemy"]
  Policy --> ORM
  Logic --> ORM
  ORM --> DB[("SQLite")]
  Policy --> Files[("Private attachment directory")]
```

## Use cases

```mermaid
flowchart LR
  V["Visitor"] --> Browse["Browse public feed"]
  S["Student"] --> Browse
  S --> Report["File and track own complaint"]
  S --> Vote["Vote on an eligible complaint"]
  S --> Notify["Read personal notifications"]
  F["Department officer"] --> Queue["Work assigned queue"]
  F --> Response["Post response and advance status"]
  R["Student Support officer"] --> Private["Work assigned restricted queue"]
  A["Administrator"] --> Private
  A --> Manage["Manage departments and staff"]
  A --> Assign["Reassign open cases"]
  A --> Stats["Review public college-wide analytics"]
```

## Authentication sequence

```mermaid
sequenceDiagram
  actor Student
  participant SPA as React
  participant API as FastAPI
  participant DB as SQLite
  Student->>SPA: Enter email and password
  SPA->>API: POST /api/auth/login
  API->>DB: Look up email and bcrypt digest
  API->>API: Verify password and issue two-hour HS256 JWT
  API-->>SPA: HttpOnly cookie, bearer token and user profile
  SPA->>API: GET /api/auth/me with cookie
  API->>API: Validate signature, issuer, expiration and subject
  API->>DB: Load current user and role
  API-->>SPA: User profile or 401
```

## Department assignment

```mermaid
flowchart TD
  Intake["Student selects category and visibility"] --> Restricted{"Restricted selected or required by category?"}
  Restricted -->|Yes| Support["Designated restricted department"]
  Restricted -->|No| Department["Category's linked department"]
  Support --> Case["Store department FK and initial timeline"]
  Department --> Case
  Case --> Queue["Authorized department or administrator queue"]
  Queue --> Reassign{"Administrator requests reassignment?"}
  Reassign -->|"Open with matching privacy eligibility"| Change["Save assignment and notify owner"]
  Reassign -->|"Closed or privacy mismatch"| Deny["Reject reassignment"]
```

## Complaint lifecycle

```mermaid
stateDiagram-v2
  [*] --> Pending: Student submits
  Pending --> Pending: Owner edits with zero current votes
  Pending --> Acknowledged: Assigned staff or admin
  Acknowledged --> InProgress: Assigned staff or admin
  InProgress --> Resolved: Assigned staff or admin
  Pending --> Rejected: Assigned staff or admin
  Acknowledged --> Rejected: Assigned staff or admin
  InProgress --> Rejected: Assigned staff or admin
  Pending --> Withdrawn: Owner withdraws
  Resolved --> [*]
  Rejected --> [*]
  Withdrawn --> [*]
```

## Voting workflow

```mermaid
flowchart TD
  Open["Student opens a public complaint"] --> Eligible{"Open and owned by another account?"}
  Eligible -->|No| Deny["Voting unavailable"]
  Eligible -->|Yes| Choice{"Vote action"}
  Choice -->|"Up or down"| Upsert["Insert or replace the student's vote"]
  Choice -->|Remove| Delete["Delete the student's vote if present"]
  Upsert --> Recount["Count current up and down rows"]
  Delete --> Recount
  Recount --> Rank["Return counts and Wilson score"]
```

Status, official responses, and reassignment create in-app notifications. The browser uses the permissions returned by the API to display actions. [Current implementation](CURRENT_IMPLEMENTATION.md)
