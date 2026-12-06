# Project demonstration script

**Demo target:** the current CivicTrack baseline and the intended CampusVoice adaptation. Use synthetic local data only. The steps below describe current code paths and expected outcomes after successful [setup](SETUP_AND_EXECUTION.md). This audit could not run the full workflow because package downloads were blocked. [Verification](TESTING_AND_VERIFICATION.md)

## Prepare before the session

1. Use a disposable checkout and the non-reset fixture recipe in [setup](SETUP_AND_EXECUTION.md). Use a unique synthetic citizen login and synthetic staff/admin accounts. Insert `Facilities Demo` (base 48) and `Grounds Demo` (base 16) for the examples.
2. Start the API on loopback port 8000 and Vite on 5173. Confirm the health endpoint, Home, populated category selector and both elevated logins. Open three browser profiles or sign out between roles. The backing guard uses network host, so multiple profiles on a single machine share the same voting key for a report.
3. Keep the architecture diagram and algorithm formulas ready. Have local OpenAPI available for the staff-only standalone note operation. Use current record identifiers from the demo.

## 1. Student/citizen workflow

1. Open `/register`. Register the synthetic citizen. Explain that the storage role is `citizen` and the project has no college-specific registration policy.
2. Open `/submit`, choose `Facilities Demo` and enter “Fire near lab panel” with “A synthetic test report about a fire at the demo lab panel.” Point to the live priority preview.
3. Submit the report. Show its `CX-…` reference, department label, status `pending` and expected score 76 `= 48 + 28`. Open detail to show the timeline. Use a small synthetic photo only if the local review requires it. Its current URL is public.
4. Go to Public Log. Search on the reference or the title, change priority/status filters and return to detail. Explain the pager limitation if there are multiple pages.
5. Click **Back this report** once. Expect the count to rise from 0 to 1 and score from 76 to 77. Clicking again from the same client host should produce the repeat-vote error. No downvote, edit or remove control is expected.
6. Submit the identical title and description again in the same category while the first case remains open. Expect a duplicate flag, reference to the first complaint and a system timeline note with a 100.0% similarity match. The second complaint still exists.
7. Open My Reports. Explain the current client-side name filter and why these signed-in submissions may not appear. Use the reference search and public detail link for reliable demonstration of status.
8. Sign out. Open Submit, enable **File anonymously** with the name input blank, and file a harmless synthetic case. Observe the anonymous byline. Explain that the app still publishes the content and has no confidential channel. Do not include real identities or incidents.

## 2. Department staff workflow

1. Sign in using the local synthetic staff account. Show the shared Dashboard. Describe the overall count, resolved count, approximate average resolution, SLA breach counter, status donut, priority/category bars and 14-day trend.
2. Open the first report from the case queue. Show the assigned department label that came from the selected category and the system note. The dashboard lists all departments and has no assignment or reassignment action.
3. Choose **Mark acknowledged** with a short synthetic note. Verify the author and text in the timeline. Then select **Mark in progress**. As an optional API extension, create a standalone staff note via `POST /api/complaints/{id}/comment` using the [documented shape](API_DOCUMENTATION.md). UI has no standalone composer.
4. Mark the case **resolved**. Show the timeline and updated dashboard counts. Explain that the server sets `resolved_at` and records the actor's display name. The current backend accepts any recognized enum value, while detail guides the displayed sequence.
5. With the synthetic citizen, repeat a protected status request using the documented endpoint and expect 403. Without a bearer, expect 401. Treat this as a smoke check with an intentionally synthetic case. Explain that staff role checks do not currently restrict department scope.

## 3. Administrator workflow

1. Sign out and sign in as the synthetic admin. Show that the admin enters the same dashboard and uses the same writes as staff. There is no admin-specific page or provisioning interface.
2. Use the untouched anonymous fixture or another synthetic report. Show the global queue, filter by status and update one status. Reopen the detail to confirm the timeline. Explain that `require_staff` includes `admin`.
3. Compare the public `/api/analytics` response with the dashboard's charts. Explain that the SLA count is a current open-case calculation and automatic escalation is absent. A fresh open demo typically has no overdue reports.
4. Point to the [remaining work](REMAINING_WORK.md) for privacy, assignment, roles, voting, and regression/evaluation gates.

## 4. Academic close and fallback

In a short viva, trace one request from React to FastAPI to SQLAlchemy/SQLite. Calculate `48 + 28 = 76` and explain why that urgent example remains high. Explain the duplicate threshold with 2×5/18 and show the relationship between a complaint, updates and votes. Credit CivicTrack for the inherited implementation and identify the CampusVoice proposal and evidence gap accurately.

If dependencies or local startup fail, use the repository-backed diagrams, schema, representative contract examples and isolated algorithm results from the audit. State that live behavior and screenshots are unavailable. Do not present sample responses or diagrams as captured results.
