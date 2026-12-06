# CampusVoice project overview

**Intended title** — CampusVoice – Intelligent College Grievance Management and Community Voting System  
**Audited software** — CivicTrack, a municipal public-issue reporting application  
**Audit date** — 2026-12-03

## Problem and objectives

Students need a way to report campus problems, follow progress, and avoid submitting the same issue repeatedly. Staff need ownership and a work queue. Administrators need oversight of unresolved and overdue cases. Sensitive reports need restricted access, and safety triage must work before the community votes.

The CampusVoice proposal adapts the existing report lifecycle to students, college departments and administrators. Its academic opportunity is to implement and evaluate accountable complaint routing, explainable priority and duplicate detection, and a fair public voting workflow alongside confidential reporting. The inspected checkout already contains the CivicTrack heuristics. Their presence establishes a working design baseline at source level and provides no evidence of original CampusVoice algorithm development.

## Users and scope

| Intended actor | Intended responsibilities | Existing counterpart |
| --- | --- | --- |
| Student | Register with a campus identity, submit a complaint, choose publication and anonymity, see own cases, vote, discuss and receive updates | Public registrant receives `citizen`. Guests can create, read and upvote reports. A name-based My Reports screen is incomplete. |
| Department staff | Work on assigned cases, respond, escalate and resolve | `staff` signs in and shares an unscoped operations dashboard with `admin`. |
| Administrator | Manage accounts, categories and departments, assign cases, oversee moderation, security and reporting | `admin` passes the same write checks as staff. An admin-only guard exists without callers. |
| Visitor | Read campus-approved public cases if policy permits | Current feed, detail, analytics and attachments are public. |

A practical demo scope is one institution, a small set of departments, synthetic complaints, public/private visibility, authenticated voting, traceable case handling, and reproducible algorithm tests. SSO, cross-campus tenancy, external messaging and production SLA commitments are outside the proposed minimum unless the institution requires them.

## Requirements and current coverage

| Requirement group | Intended acceptance condition | Audited state |
| --- | --- | --- |
| Identity and access | Verified student identity, least-privilege student/staff/admin access, role-safe provisioning | JWT login and basic role gates exist. Campus affiliation, admin provisioning and department boundaries are missing. |
| Grievance lifecycle | Accessible intake, campus taxonomy, confidential channel, own-case history, accountable assignment and resolution | Existing intake, public detail, initial category routing and staff status history. Campus taxonomy, confidential channel, correct ownership listing and manual assignment are absent. |
| Community | One persistent, mutable up/down vote per eligible user per public complaint. Moderated discussions where enabled. | One-way client-host back action and raw count sorting. Staff notes exist through the API. |
| Intelligence | Explainable comparison and triage, urgent handling independent of votes, measurable quality | Deterministic category/keyword/vote priority, string similarity and calculated SLA overdue count. No evaluated campus model or escalation action. |
| Oversight | Department queue, authorized reports and accountable case changes | Shared dashboard, global analytics, public timeline and no audit trail for privileged actions. |
| Security and privacy | Enforced publication rules, authorized files, sound session setup and synthetic demo data | Public content model, partially redacted reporter fields, bcrypt/JWT, several critical gaps. |
| Reliability, performance and accessibility | Reproducible installs, isolated seed, concurrent integrity, bounded pages, actionable errors, keyboard access | Pagination and responsive layouts exist. Deploy and runtime checks were blocked, seeding is destructive, concurrency and accessibility lack verification. |
| Maintainability and evaluation | Clear setup, documented API, testable data constraints, measured precision/recall, transition and permission tests | Audited docs now exist. No automated project test suite, migration scripts or stored evaluation set were found. |

## Development status

The checkout provides a civic prototype with a connected frontend, a FastAPI API, five SQLAlchemy models, anonymous guest intake, community backing and shared staff operations. The college adaptation and access model remain the main implementation work. The audit executed isolated helper and syntax checks. It could not start the full application because packages could not be downloaded. The [completion matrix](FEATURE_COMPLETION_MATRIX.md) defines what counts toward the estimate, [verification](TESTING_AND_VERIFICATION.md) records the executed checks, and [attribution](ORIGINAL_CONTRIBUTIONS.md) records the available Git evidence.
