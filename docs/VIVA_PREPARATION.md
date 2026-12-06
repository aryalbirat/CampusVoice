# Viva preparation

The demonstrable subject is an inherited CivicTrack prototype with a proposed CampusVoice adaptation. Use the [demo script](PROJECT_DEMONSTRATION.md) after local setup. This audit verified isolated algorithms and syntax. Full-stack execution remains pending.

A concise explanation: React sends a form to FastAPI, which optionally identifies the reporter, validates the category, saves any upload, computes score and possible duplicate, assigns category department text, and persists the complaint and timeline. The public feed reads reports and supports backing. The shared staff/admin dashboard uses API analytics to inspect and update cases. The intended campus implementation would add confidentiality, case ownership, scoped assignment, authenticated bidirectional voting and measured algorithm performance. [Architecture](SYSTEM_ARCHITECTURE.md)

## Examiner questions and answers

1. **What problem does CampusVoice address?** It aims to centralize student grievance intake, follow-up, department responsibilities and appropriate community participation.
2. **What does the current checkout implement?** CivicTrack, a municipal reporting SPA with public intake, priority and duplicate heuristics, upvotes, shared staff operations and analytics.
3. **Where does React enter the application?** `frontend/src/main.jsx` creates the React root and renders `App`, which wraps browser routes with auth state and layout.
4. **What takes the place of a global store?** React Context holds account and loading state. Individual pages use hooks, and the feed uses URL search parameters for query state.
5. **Which libraries are demonstrably used?** React, React Router, Tailwind, Axios, Framer Motion, Lucide and Recharts on the frontend. FastAPI, SQLAlchemy, Pydantic, SQLite, Uvicorn, Passlib/bcrypt and python-jose on the backend.
6. **How does the browser find the API?** Axios uses `VITE_API_URL` with a localhost fallback. Its request interceptor reads a bearer token from localStorage.
7. **How is registration protected against selecting an admin role?** The input DTO contains name, email and password. The route explicitly sets `RoleEnum.citizen` when inserting the user.
8. **How are passwords stored?** The route hashes with Passlib's bcrypt and stores `users.hashed_password`. The public user DTO omits that field.
9. **What is inside the JWT?** The issued access token has account ID as `sub` and an expiration claim, signed with HS256. Validity lasts seven days in the current code.
10. **How does proxying a browser route differ from API authorization?** React's `ProtectedRoute` controls rendering and redirects. The FastAPI dependencies resolve an account and enforce access on protected API operations.
11. **When does the API return 401 or 403?** A missing or invalid account on a protected route returns 401. A valid citizen invoking elevated writes gets 403.
12. **Does admin currently have more application permissions than staff?** The same dashboard and staff-guarded writes accept both. An admin-only guard is defined without a route consumer.
13. **What is stored in SQLite?** Five tables store users, categories, complaints, complaint timeline updates and upvote fingerprints.
14. **How are those tables related?** Complaints refer to a category, optionally a reporter and optionally another complaint as a duplicate. Updates and upvotes refer to a complaint.
15. **Where do department and role values reside?** Roles are an enum on users. Department labels are strings on users, categories and complaints.
16. **How does a fresh database appear?** The app uses SQLAlchemy `create_all` when importing the entry point. The seed module recreates tables separately and is destructive.
17. **What is a complaint reference code?** It uses month and four random digits after a `CX` prefix. The helper checks candidates and the database reference index enforces uniqueness.
18. **What produces initial complaint routing?** The server reads the category and copies `category.department` into `complaint.assigned_department`. No human assignee is selected.
19. **What is the priority formula?** Clamp `base weight + strongest keyword boost + min(upvotes, 12)` to [0,100].
20. **Which keyword weights and thresholds are used?** Boosts are 28, 16, 6 or 0. Class thresholds are 35 for medium, 60 for high and 80 for critical.
21. **What would a Public Safety fire report score?** Weight 48 and a critical match such as “fire” give 76 without votes. Four upvotes reach 80.
22. **Does every urgent complaint become critical before voting?** No. The same “fire” term with base 16 scores 44, and there is no independent escalation or urgent floor.
23. **Is the priority engine a trained classifier?** It uses deterministic substring and numeric rules. There is no trained model, embeddings or training corpus.
24. **Does the browser preview set the database score?** The preview gives immediate feedback with no vote term. The backend computes the stored score on creation and after accepted upvotes.
25. **How does duplicate detection work?** Lowercase the combined title and description and compare against the 50 most recent open complaints in the same category using `SequenceMatcher`.
26. **What similarity value causes a flag?** The greatest ratio must be at least 0.55. Matching five of nine characters in each of two strings gives `2×5/18 ≈ 0.5556` and a 55.6% note.
27. **What happens after a duplicate flag?** The new report persists, stores a candidate ID and includes the percentage in the initial timeline. The detail page displays a warning.
28. **What is the duplicate algorithm's main cost?** Sequence comparisons can grow quadratically in string length. The 50-candidate cap bounds comparison count, and the current input length is unbounded.
29. **How does the app prevent a repeat upvote?** It looks for the same SHA-256 fingerprint made from client host and complaint ID. A matching row returns 400.
30. **What if a class shares the same Wi-Fi?** Several people may appear under one host and share one backing slot. A user-keyed unique vote would enforce one vote per eligible account.
31. **Does the current app support downvoting or Wilson ranking?** No. A public backing count can order the feed, and upvotes increase priority up to the vote-term cap.
32. **How do deadlines work?** Add 24, 72, 168 or 336 hours to filing time based on current priority. An open complaint breaches after the deadline. Resolved and rejected cases do not count in the current overdue KPI.
33. **How does resolution time feed analytics?** A resolve request writes UTC `resolved_at`. The backend averages `resolved_at - created_at` in hours for currently resolved rows with timestamps.
34. **What status transitions are enforced?** The detail UI guides five enum states. The dashboard and API allow any defined status. Reopening can leave stale resolution data.
35. **How anonymous is a complaint?** The UI masks a byline when marked anonymous. A signed-in report can retain an account FK, and certain anonymous guest inputs can retain a public reporter name. All content is publicly readable today.
36. **Can a student file a confidential grievance?** No private visibility model or authorized private route exists. Confidential channel design is a P0 deliverable.
37. **Why does My Reports fail for new signed-in reports?** It filters the public newest 100 by display name, but signed-in nonanonymous submissions set the reporter display field to null. The fix is authenticated reporter-ID query and scoping.
38. **How do chart data and case status stay current?** Dashboard calls analytics and complaint listing on load, then refetches after it successfully updates a case. It has no push notification channel.
39. **What did the audit actually test?** Python and JSX syntax and 35 isolated assertions for scoring, browser preview, duplicate, SLA and reference allocation. API and browser runs were blocked by registry access.
40. **How should the algorithms be evaluated for CampusVoice?** Create labelled synthetic campus case and pair datasets, capture urgent false negatives, measure priority/duplicate precision and recall across criteria, and report sample size and threshold.
41. **What can be credited as original work?** Local history shows the audited app in the CivicTrack baseline and no attributable Bhabishya product changes. Preserve upstream credit and support future claims with a change history and evaluation evidence.
42. **What should be built first?** Confidential case access, role and assignment scope, safe startup and secure uploads, then campus taxonomy, personal tracking, one-account voting, urgent routing and end-to-end tests.

Use [algorithms](ALGORITHMS.md) for derivations, [database](DATABASE_DOCUMENTATION.md) for the ERD, [API](API_DOCUMENTATION.md) for the contract, [security](SECURITY_AND_PRIVACY.md) for boundaries and [attribution](ORIGINAL_CONTRIBUTIONS.md) for the baseline.
