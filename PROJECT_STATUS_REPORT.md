# CampusVoice project status report

**Project:** CampusVoice – Intelligent College Grievance Management and Community Voting System  
**Audit date:** 2026-12-03, Asia/Kathmandu  
**Audited application:** CivicTrack municipal public-issue management system  
**Branch:** `main`, aligned with local `origin/main`  
**Commit:** `08805b98458c880bcec1f19fa17db9d15ec2b19b`  
**Initial working tree:** Clean. No staged, unstaged, relevant untracked or ignored local work was found.  
**Audit changes:** This report and 16 documentation files. Existing tracked files, application source and Git history were preserved.

## Executive assessment

The repository contains the CivicTrack application and its Git history. It offers a connected prototype for public reporting, case triage, backing votes and staff operations. CampusVoice personalization and the controls required for real student grievances remain to be built.

| Area | Finding |
| --- | --- |
| Technology | React 19, JavaScript/JSX, React Router, Tailwind CSS, Axios, Recharts, FastAPI, Python, SQLAlchemy, SQLite, bcrypt and HS256 JWT. Vite/Oxlint and Docker/Nginx/Vercel configuration exist. |
| Implemented baseline | Shared account login and registration, public complaint intake and feed, case detail and status timeline, upvoting, automatic category-to-department text routing, staff/admin status updates and analytics across all cases in the database. Deployment and application endpoints were inspected in source. |
| Partial modules | Guest anonymity with inconsistent reporter redaction, name-based My Reports, browser pagination, image handling, shared admin/staff workflows, privilege scope, SLA monitoring and duplicate review. |
| Missing CampusVoice requirements | College branding and taxonomy, verified student onboarding, private cases, department-scoped queues, dedicated admin tooling, manual assignment, user-keyed up/down voting, student discussions, notifications, moderation, feedback, audit logs and active escalation. |
| Algorithms | Category-weighted priority with urgency substrings and capped upvotes, `SequenceMatcher` duplicate scoring over up to 50 recent same-category open records, SLA age thresholds and duration/trend summaries. Popularity uses one-way count ordering. Wilson ranking and trained ML are absent. |
| Security | Complaint body, location, notes and files are public. Backend anonymity is inconsistent. Staff can update every case. Source-baked JWT signing configuration, public unchecked uploads and automatic destructive seed paths are blockers for real use. |
| Verification | Twelve Python files and 19 frontend source files passed syntax checks. Thirty-five isolated algorithm assertions passed. Package downloads were blocked, so full-stack smoke, lint, build, screenshots and API security behavior remain unverified. |
| Completion | **45%** under the defined ten-area, forty-check rubric. This credits existing CivicTrack functionality, including portions confirmed only by source. |
| Remaining work | **85–138 hours** for P0/P1 minimum demo scope. Full scoped roadmap **123–201 hours**. Estimates assume one developer and synthetic demo data. |
| Readiness | **2/5 demonstration gates met** at audit time. Baseline has a synthetic runbook. CampusVoice is incomplete and the current build lacks live verification. |

## Practical implications

1. **Protect confidential complaints first.** Public routes return report content and files, and publicity cannot be switched off. Scope access by owner and authorized department.
2. **Separate safe startup from demo fixture reset.** Both convenience launchers and backend Docker startup invoke a destructive seed. Secure signing configuration and uploads before any shared demonstration with real data.
3. **Deliver the campus workflow.** Use verified student/staff/admin roles with campus taxonomy, reliable own-case history, scoped assignment, controlled resolution and urgent routing independent of votes.
4. **Complete community voting and verification.** Add approved account-based up/down votes, switching and removal, then verify permissions, duplicate scoring, thresholds and activity against a clean synthetic database. An advanced ranker is optional.
5. **Document provenance in the submission.** The initial CivicTrack commit already contains the audited software. Visible subsequent commits change README and Vercel configuration. The README states MIT, and the local checkout lacks a standalone license text. The audit did not find attributable application changes by Bhabishya.

## Local snapshot and sources

The repository had 59 tracked paths before this audit. The base commit is `b2c7d80bae6b2a42d01e9daaffb601dd09171ee3`. The application registers 12 API operations and a public StaticFiles mount. It uses five relational models and ten routed page components including the wildcard page. See the [current implementation](docs/CURRENT_IMPLEMENTATION.md) for code paths, [API inventory](docs/API_DOCUMENTATION.md) for endpoint contracts, and [database schema](docs/DATABASE_DOCUMENTATION.md) for the model inventory.

## Detailed documentation

| File | Coverage |
| --- | --- |
| [PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md) | Problem, intended audiences, scope, requirements and academic contribution |
| [CURRENT_IMPLEMENTATION.md](docs/CURRENT_IMPLEMENTATION.md) | Repository inventory and frontend-to-database workflows |
| [SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md) | System/use-case/workflow and five sequence diagrams |
| [TECHNOLOGY_STACK.md](docs/TECHNOLOGY_STACK.md) | Languages, packages, active/unused dependencies, state and deployment |
| [FEATURE_COMPLETION_MATRIX.md](docs/FEATURE_COMPLETION_MATRIX.md) | Feature statuses, verification evidence, estimates and scoring |
| [ALGORITHMS.md](docs/ALGORITHMS.md) | Formulas, worked examples, pseudocode, complexity and two workflow diagrams |
| [DATABASE_DOCUMENTATION.md](docs/DATABASE_DOCUMENTATION.md) | Complete field dictionary, constraints, seed, persistence and ERD |
| [API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) | 12 application operations, framework/static routes and synthetic examples |
| [SECURITY_AND_PRIVACY.md](docs/SECURITY_AND_PRIVACY.md) | Controls, trust boundaries and prioritized findings |
| [UI_DOCUMENTATION.md](docs/UI_DOCUMENTATION.md) | Page inventory, navigation, states, responsive layout and accessibility |
| [SETUP_AND_EXECUTION.md](docs/SETUP_AND_EXECUTION.md) | Prerequisites, synthetic fixtures, startup, commands and troubleshooting |
| [TESTING_AND_VERIFICATION.md](docs/TESTING_AND_VERIFICATION.md) | Commands, passes, blockers, source bugs and test coverage |
| [ORIGINAL_CONTRIBUTIONS.md](docs/ORIGINAL_CONTRIBUTIONS.md) | CivicTrack baseline, original project credit and license evidence |
| [REMAINING_WORK.md](docs/REMAINING_WORK.md) | P0–P3 roadmap, dependencies, effort and acceptance conditions |
| [VIVA_PREPARATION.md](docs/VIVA_PREPARATION.md) | 42 code-backed viva questions and answers |
| [PROJECT_DEMONSTRATION.md](docs/PROJECT_DEMONSTRATION.md) | Synthetic student, staff and administrator demonstration |

No deployment or live production system was audited. API examples are synthetic and source-derived. No screenshots, credentials or real student records are included.
