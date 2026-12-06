# Technology stack

| Layer | Current technology and use |
| --- | --- |
| Frontend | React and React DOM 19.2.8 with JSX. React Router DOM 7.18.3 for routing and URL filters. |
| Presentation | Tailwind CSS 3.4, PostCSS, Lucide icons, Framer Motion on Home and Recharts 3.10.1 for analytics. |
| HTTP and state | Axios 1.x with same-origin API requests by default. React Context holds the user profile. The browser session uses a server-set HttpOnly cookie. |
| Frontend tools | Vite 8.2.2, React plugin and Oxlint 1.81.0. `frontend/package-lock.json` is the npm install contract. |
| API | Python 3.12, FastAPI 0.115.0 and Uvicorn 0.30.6. Tested with Starlette 0.38.6. |
| Validation | Pydantic 2.9.2, email-validator 2.2.0 and python-multipart 0.0.9. |
| Authentication | python-jose 3.3.0 for HS256 JWT, Passlib 1.7.4 and bcrypt 4.0.1. |
| Persistence | SQLAlchemy 2.0.35 and SQLite with foreign keys enabled. Attachments use local disk. |
| Algorithms | Python regex and `difflib.SequenceMatcher`. The Wilson function is also registered with SQLite. |
| Local operation | Windows batch or Bash delegates to a Python launcher. Node 22.12+ is checked. Verification used Node 24.22.1. |
| Optional containers | Python 3.12 and Node 22 build images. Nginx serves the SPA and proxies `/api`. |

The root npm lock is inherited and outside the frontend install boundary. Backend direct pins are in [requirements.txt](../backend/requirements.txt). See [verification](TESTING_AND_VERIFICATION.md) for executed checks and [security](SECURITY_AND_PRIVACY.md) for advisory risk.
