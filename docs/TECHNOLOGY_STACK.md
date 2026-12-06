# Technology stack

Versions below come from the current manifests or lockfile. The audit ran isolated syntax and helper checks. Install and runtime evidence appears in [testing](TESTING_AND_VERIFICATION.md).

| Layer | Technology | Use and source |
| --- | --- | --- |
| Browser language | JavaScript ES modules and JSX | All application UI source. No application TypeScript project. [Entry](../frontend/src/main.jsx) |
| Frontend | React and React DOM 19.2.8 locked | SPA render, components and hooks. [Manifest](../frontend/package.json), [entry](../frontend/src/main.jsx) |
| Routing | React Router DOM 7.18.3 locked | `BrowserRouter`, route guard, navigation and URL filter state. [App](../frontend/src/App.jsx#L18), [Reports](../frontend/src/pages/Reports.jsx#L10) |
| State | React Context, hooks and localStorage | Account context and token persistence, page-local request data. No app Redux store. [AuthContext](../frontend/src/context/AuthContext.jsx) |
| Styling | Tailwind CSS 3.4.x with PostCSS and Autoprefixer | Tailwind directives, shared CSS and custom theme. Typography requests Fraunces and IBM Plex families from Google Fonts. [CSS](../frontend/src/index.css), [Tailwind](../frontend/tailwind.config.js), [PostCSS](../frontend/postcss.config.js) |
| Animation and icons | Framer Motion, Lucide React | Animated Home sections and inline icons across pages. [Home](../frontend/src/pages/Home.jsx#L1), [Navbar](../frontend/src/components/Navbar.jsx#L1) |
| API client | Axios 1.x | `VITE_API_URL` base, bearer interceptor, and JSON/multipart calls. [Client](../frontend/src/api/client.js) |
| Data visualization | Recharts 3.10.1 locked | Status donut, priority/category bars, two-series 14-day line chart. [Dashboard](../frontend/src/pages/Dashboard.jsx#L70) |
| Frontend build/lint | Vite 8.2.2, Vite React plugin, Oxlint 1.x | Dev server, production bundling, React and OXC rules. Frontend lock requires Node `^20.19.0 || >=22.12.0` for Vite. [Manifest](../frontend/package.json), [lock](../frontend/package-lock.json#L3084), [lint rules](../frontend/.oxlintrc.json) |
| API language/server | Python, FastAPI 0.115.0 and Uvicorn 0.30.6 | Three routers, ASGI server, OpenAPI and multipart intake. Docker uses Python 3.12. [Requirements](../backend/requirements.txt), [API entry](../backend/app/main.py) |
| ORM and database | SQLAlchemy 2.0.35 and SQLite | Declarative models, file engine, per-request sessions and SQL expressions. SQLite is Python's SQLite driver. [Database](../backend/app/database.py), [models](../backend/app/models.py) |
| Validation | Pydantic 2.9.2, email-validator 2.2.0, python-multipart 0.0.9 | Email and DTO validation, multipart parsing, request/response models. [Schemas](../backend/app/schemas.py), [form handler](../backend/app/routers/complaints_router.py#L26) |
| Authentication | python-jose with cryptography, HS256 JWT, Passlib 1.7.4 and bcrypt 4.0.1 | Signed access tokens, expiry checks and password hashing. [Auth](../backend/app/auth.py#L12) |
| Authorization | FastAPI dependencies, role enum and React route guard | Signed-in identity reload and role check for staff writes. [Backend auth](../backend/app/auth.py#L42), [guard](../frontend/src/components/ProtectedRoute.jsx) |
| Algorithms | Python substring matching, difflib.SequenceMatcher, datetime, SHA-256 and JS preview | Weighted triage, duplicate flag, deadline arithmetic, reference/fingerprint helpers and browser feedback. No trained ML dependency. [Helpers](../backend/app/utils.py), [preview](../frontend/src/utils/priorityPreview.js) |
| Deployment configuration | Docker, Docker Compose, Nginx, Vercel SPA rewrite | Backend image and frontend static image, volume-mounted backend folder, SPA fallback and environment-specific URL. README references a hosted demo. Hosting was beyond the local audit. [Compose](../docker-compose.yml), [backend image](../backend/Dockerfile), [frontend image](../frontend/Dockerfile), [Vercel](../frontend/vercel.json) |
| Testing | Oxlint configuration and smoke-demo instructions | No committed automated test suite, test task, TypeScript check or CI workflow. [Manifest](../frontend/package.json), [verification](TESTING_AND_VERIFICATION.md) |

`clsx` and `date-fns` appear as direct frontend dependencies with no app import found. `@types/react` and `@types/react-dom` are development typings without a TypeScript build or check. Redux appears transitively in the chart dependency tree, while application state uses React. The starter React/Vite SVGs, `hero.png` and `public/icons.svg` have no active source reference. The favicon is referenced by [index.html](../frontend/index.html). `ComplaintCreate` and `require_admin` are source-level definitions without route consumers. The environment inventory and execution commands appear in [setup](SETUP_AND_EXECUTION.md).
