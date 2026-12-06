# 12-minute academic demonstration

## Preparation

Use the isolated Windows launch from [setup](SETUP_AND_EXECUTION.md). Open a student browser profile plus separate profiles or private windows for the voter, officers and administrator. Chrome windows in the same private session can share cookies. Keep the local PowerShell server terminal available. All cases and accounts are synthetic.

Use password `CampusVoice-Demo-2026` for `student1@swsc.example.com`, `student2@swsc.example.com`, `facilities@swsc.example.com`, `support@swsc.example.com`, `it@swsc.example.com`, and `admin@swsc.example.com`. `student3@swsc.example.com` owns the seeded examples. If seeding skips an existing database, use a fresh directory. See [credentials and commands](../README.md).

| Time | Show | Explain or confirm |
| --- | --- | --- |
| 0:00–1:00 | Home, college identity and public feed. | Student cases need accountable ownership across campus offices. Some grievances require restricted access. |
| 1:00–2:30 | Sign in as Student 1. File “Ceiling fan stalls in Room B204” under Campus Facilities, with a synthetic 15+ character description. | Point out the reference number, Facilities assignment, low score and My Complaints. Refresh to show persistence. |
| 2:30–3:15 | Submit equivalent title/description with the same category. | Show “Review the existing complaint” and the similarity percent. Mention the bounded recent-open comparison. |
| 3:15–4:40 | As Student 2, search the public feed and open the first complaint. Upvote, downvote, refresh, and remove. Post a synthetic comment and show its count. Switch the feed to Community. | Show one row per student per complaint. Compare seeded 2-up/0-down with 1-up/1-down and explain Wilson’s small-sample adjustment. |
| 4:40–5:40 | As Student 1, file “Live wire near the SWSC west stairwell” in Campus Safety. | Show 84/100 critical priority. A Student 2 downvote changes the community result only. |
| 5:40–7:30 | As Facilities, open the first fan case from the dashboard. Mark acknowledged, then in progress. Add “Synthetic repair completed after class” as an official response and resolve. | Switch back to Student 1. Show case timeline and in-app notifications. Mark one read. |
| 7:30–9:10 | As admin, open Manage departments and staff. Create “Learning Services”. Assign the demo IT officer there. Reassign the second, still-open fan case, then return to the dashboard. If time permits, open Accounts & moderation to hide and restore the synthetic comment. | IDs keep relationships stable. Show the updated public department bucket and priority in the queue. |
| 9:10–10:40 | As Student 1, submit “Restricted advising concern” and check restricted and hide my name. Optionally attach a tiny synthetic PNG. Open that route as Student 2, then as Student Support. | Student 2 gets a missing-case response and no file. Student Support can acknowledge and download. Search for the restricted title in the public feed to show exclusion. |
| 10:40–12:00 | Show the test ledger, algorithm results and upstream credit. | Explain inherited CivicTrack, the AI-assisted CampusVoice adaptation, synthetic metrics and prototype limits. |

If the browser view is unavailable, use the tested API commands or raw OpenAPI, provided the backend is up. The [verification ledger](TESTING_AND_VERIFICATION.md) gives reproducible evidence and the [algorithms notes](ALGORITHMS.md) give measured results. Keep previously recorded results distinct from steps performed live.
