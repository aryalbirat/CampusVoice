# Original contributions and attribution

CampusVoice adapts CivicTrack by Anmol. The configured Git remote is `https://github.com/anmolugale13/CivicTrack.git`. The initial visible commit `b2c7d80bae6b2a42d01e9daaffb601dd09171ee3` records `Anmol` as author. The checked tip `08805b9` and four preceding commits contain the CivicTrack baseline. Between the initial commit and tip, the visible changes affect README and Vercel configuration. [Upstream repository](https://github.com/anmolugale13/CivicTrack) · [Attribution notice](../NOTICE.md)

| Area | Inherited CivicTrack | CampusVoice changes in the current working tree |
| --- | --- | --- |
| Domain and UI | Municipal report pages, charts, React/Tailwind layout and municipal examples. | Southwestern State College identity, campus categories, role-specific actions and synthetic college fixtures. |
| Workflow | Public reporter intake, string category routing, shared staff view and case timeline. | Authenticated ownership, department FKs and queue scopes, state transition enforcement, official replies, owner notifications and restricted Student Support flow. |
| Management | Staff/admin roles and shared operations dashboard. | Administrator create/rename departments, staff provision/assignment, case reassignment, and scoped public analytics. |
| Voting | One-way IP-based upvote and count ordering. | Student account up/down voting, switch/removal, unique row, self-vote prevention and Wilson Score ordering. |
| Priority | Category weight, urgency substrings and capped support bonus. | Campus weighting, whole-term urgency rules and safety floors. Votes affect popularity only. |
| Duplicate detection | `SequenceMatcher` over recent category reports. | Restricted candidate exclusion, normalization, deterministic ties and labeled synthetic threshold evaluation. |
| Privacy | Anonymous display option and public unchecked files. | Uniform anonymous redaction, restricted details and attachments, bounded file types and role-filtered responses. |
| Verification | Prior analysis used source and helper probes. | Live API, Chrome and migration tests, reproducible evaluation fixtures, setup and academic documentation. |

Git records the upstream author field. The working-tree comparison shows the adaptation and does not establish individual authorship for its uncommitted lines. This finalization was AI-assisted using Codex for code, testing and documentation. Bhabishya should distinguish independently completed work from AI-assisted changes and follow the college’s disclosure requirements. The current repository cannot establish those requirements.

The upstream README states MIT. The checked upstream tree has no separate copyright or permission notice. Preserve the source and credit. Obtain the full upstream notice before wider redistribution. [Upstream license statement](https://github.com/anmolugale13/CivicTrack#license)
