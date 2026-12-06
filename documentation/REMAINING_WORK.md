# Remaining work

| Open item | Impact on demo | Evidence or next check |
| --- | --- | --- |
| Existing `docs/` and root `PROJECT_STATUS_REPORT.md` are write-denied | Follow the current README links into `documentation/`. Prior-phase files are preserved. | PowerShell write attempts and patch attempt returned access denied. Updated documents retain the requested filenames in the alternate directory. |
| Clean install and advisory assessment | Demo ran with existing compatible dependencies. A new machine needs registry access. | Run `pip install -r requirements.txt`, `npm.cmd ci`, and dependency audits in a normal PowerShell terminal. Upgrade affected packages, then rerun the same tests. |
| Docker, Bash runtime, and additional browser engines | The Windows workflow has Chromium-based browser coverage. | Run Compose and Bash on supported hosts. Check Firefox, WebKit and physical devices if needed. |
| Upstream standalone notice | Preserve CivicTrack attribution in the project and viva. | Obtain the complete licensing notice from the upstream maintainer before distribution. |
| Campus enrollment verification and identity lifecycle | Synthetic student onboarding works. Real campus identity remains outside demo scope. | Institutional SSO, role approval, credential recovery, MFA and account governance. |
| Operational security and privacy | Local synthetic scenarios passed. Real grievances require separate institutional review. | HTTPS deployment, throttling, backups, access audit, encryption, file scanning and retention workflows. |
| Model quality and accessibility | Synthetic metrics and basic responsive/browser checks are available. | Larger independently labeled datasets, language coverage, user evaluation, formal accessibility and screen-reader review. |
| Workflow extensions | In-app notifications and dashboard SLA counters are implemented. | Email delivery, active escalation and case merging are future work. |
