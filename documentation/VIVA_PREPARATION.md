# Viva preparation

Use the project name in full on the title slide. Explain the evidence behind each claim and acknowledge the CivicTrack foundation and AI-assisted adaptation.

## Domain and architecture

1. **What problem does CampusVoice solve?** It gives students ownership, routing and status visibility for grievances that otherwise move through disconnected channels.
2. **Why localize the system to SWSC?** Categories and departments reflect campus responsibilities such as Facilities, IT, Library and Student Support.
3. **Who are the users?** Visitors browse public issues. Students file and vote. Staff operate assigned queues. Administrators manage assignments and departments.
4. **What are the main components?** A React SPA, FastAPI routers, SQLAlchemy models, SQLite, and a private filesystem directory for images.
5. **How does the browser reach FastAPI?** Vite proxies same-origin `/api` requests locally. The optional Docker frontend uses Nginx for the same routing.
6. **Why use a SPA?** React Router switches views and keeps client state without reloading the full application on every navigation.
7. **What does React Context store?** The signed-in profile and account actions. The JWT itself stays in a server-set browser cookie.
8. **Which page state uses the URL?** The community feed stores filters, search, sort and page in query parameters.
9. **Do React guards enforce security?** They redirect users in the UI. FastAPI independently checks the account, role and case permissions.
10. **Why lazy-load Dashboard?** Chart code is fetched when the dashboard route opens, reducing the initial application bundle.
11. **Why choose FastAPI?** Typed route parameters, request validation, dependency injection, and OpenAPI fit this JSON and multipart API.
12. **What is a REST resource here?** Complaints and their related votes, status, assignment and attachments are addressed by URLs and HTTP methods.
13. **When does the API return 409?** Examples include an invalid transition, ineligible reassignment, or account or department uniqueness conflict.
14. **Why return 404 for some restricted objects?** It gives unrelated users the same visible response as a missing record.
15. **What validates a request or response?** FastAPI and Pydantic validate typed request and response fields. Client form checks help users correct common mistakes.

## Database and security

16. **What is SQLAlchemy’s role?** It maps Python models to relational tables and manages queries, relationships and transactions.
17. **Why SQLite?** A local file makes setup and persistence practical for an academic demonstration. Concurrent writers share a single SQLite writer.
18. **What is the complaint primary key?** An integer ID. A separate unique campus reference identifies the case to a student.
19. **How is the reporter linked?** `complaints.reporter_id` points to the user. Legacy guest reports may have no reporter ID.
20. **How do department names change safely?** User, category and complaint relationships use integer department keys. Renaming changes the department record.
21. **How is vote uniqueness enforced?** The composite primary key is the complaint ID plus voter ID. SQLite also requires the vote value to be 1 or −1.
22. **Why enable SQLite foreign keys on connect?** Enforcing relationships is a per-connection setting. The engine hook enables it for application connections.
23. **What happens to earlier CivicTrack votes?** Their IP records and counters are retained in storage. CampusVoice treats the new account-based table as the data source for active votes and Wilson ranking.
24. **How does the schema upgrade?** The additive initializer backfills department links from legacy labels. Schema version two adds study profiles, community discussion and student access state.
25. **Can normal startup reset business data?** Startup initializes and migrates the schema. Demo seed is opt-in and skips an existing user or complaint database.
26. **How are passwords stored?** Passlib bcrypt hashes them. New hashes use cost 12. Login verifies a submitted password against its stored digest.
27. **What is JWT used for?** A signed token identifies the account and specifies issuer and expiry.
28. **Which signing algorithm is allowed?** HS256 with a symmetric key. The backend supplies a process-local random key unless configured through the environment.
29. **How long does a token last?** Two hours. The backend checks expiry and loads the current role from the database.
30. **How does browser logout work?** The server clears the HttpOnly cookie. A copied bearer token remains usable until expiry or until an administrator changes that student’s access state and increments the session version.
31. **How are cross-site mutation requests handled?** SameSite=Strict reduces ambient cross-site cookies. Cookie writes require a custom request header and direct CORS origins use an allowlist.
32. **Can a student register as an administrator?** Registration accepts student account fields and sets the role server-side. Elevated accounts use authorized provisioning.
33. **What does anonymous mean here?** The API omits the displayed reporter name. The owner ID stays in the database for personal history and notifications.
34. **Who handles a restricted case?** The reporting student can track it, assigned Student Support personnel handle it, and an administrator can access it.
35. **How are images protected?** Images use a generated filename, type/signature/size checks, and an authorized attachment route.
36. **Is there a complete production security review?** No. Local safeguards were tested. Dependency advisories and operational security remain open.

## Workflows and algorithms

37. **How does a complaint start?** A student chooses a category, supplies text and optional privacy/file fields, and receives a reference and first timeline entry.
38. **How is department routing decided?** Public cases follow their category department. Restricted cases use the designated support department.
39. **What is the happy-path lifecycle?** Pending, acknowledged, in progress and resolved. Authorized staff can reject an open complaint.
40. **When may a student change or withdraw a report?** Edit is available while pending with zero current votes. Withdrawal is available while pending and preserves the case in personal history.
41. **How do notifications appear?** Case status, official response and reassignment insert rows for the reporter. The owner can mark them read.
42. **What can be voted on?** An authenticated student can vote on another student’s open public complaint. Restricted and closed cases are ineligible.
43. **What happens when switching votes?** An upsert replaces the value for the same composite key. Removing deletes that user’s row.
44. **What determines a priority score?** Category weight plus the strongest urgency boost, floored by urgency and capped at 100.
45. **What prevents downvotes hiding urgent issues?** Votes never contribute to priority. The community sort and operational queue use separate scoring.
46. **What score does a campus safety live-wire report receive?** The Campus Safety weight is 56. The critical boost is 28, so the score is 84.
47. **What can cause a bad keyword classification?** Negation, context or unrecognized paraphrases. Rule-based matching accepts text as entered.
48. **How does the duplicate algorithm find candidates?** It considers up to 50 recent public open cases in the same category and excludes the current case.
49. **What does `SequenceMatcher` compare?** Normalized title and description as a character sequence. The ratio measures matching characters relative to both lengths.
50. **What is the duplicate threshold?** At least 0.68 on the best candidate. The result is a suggestion for review.
51. **How accurate were duplicate suggestions on the fixtures?** On 16 labeled pairs, precision was 0.714, recall 0.625 and F1 0.667 at 0.68.
52. **Why can sequence similarity miss a duplicate?** A paraphrase can convey the same issue with different wording. Similar templates in different rooms can also look like duplicates.
53. **What does Wilson Score measure?** It uses the lower endpoint of a 95% confidence interval for the observed share of positive votes.
54. **How does Wilson treat a single vote?** One upvote and zero downvotes scores about 0.20654. Two upvotes and zero downvotes score about 0.34237.
55. **How does the app break Wilson ties?** It sorts by score, then creation time, then complaint ID, all descending.
56. **What is an SLA breach in this app?** An open complaint has passed the age target for its priority tier. The dashboard displays counts for public complaints.

## Evidence and academic attribution

57. **What did automated testing verify?** Live HTTP covered Scenarios A–F, JWT and cookie boundaries, CRUD rules and SQLite persistence. A legacy fixture covered additive migration.
58. **Was the frontend checked in a browser?** Chrome automation exercised the scenario UI and a mobile navigation and layout check. Lint and production build were also run.
59. **What does the Git evidence establish?** CivicTrack’s initial visible commit already contained the application scaffold and initial scoring and duplicate detection. The current working tree shows the CampusVoice adaptation.
60. **What should be attributed as the adaptation?** Campus domain, account voting and Wilson, restricted handling, staff scopes, management, tests and the documented algorithm changes. Disclose AI assistance and the upstream foundation.
61. **What remains before use with real grievances?** Institutional identity verification, dependency remediations, operational security, privacy policy, accessibility review and evaluation with representative data.
62. **Does the project use machine learning?** It uses deterministic heuristics, string similarity and statistical ranking. There is no trained classifier or LLM in the application.
