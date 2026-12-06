# Original contributions and attribution

## Evidence

| Item | Finding |
| --- | --- |
| Local repository | Folder `CivicTrack`. The checked-out UI, API title, paths, reference format and seed all use CivicTrack identity. |
| Remote | `origin` points to [anmolugale13/CivicTrack](https://github.com/anmolugale13/CivicTrack). This is the configured source in local Git metadata. The audit did not treat the hosted demo as repository evidence. |
| Initial visible baseline | `b2c7d80bae6b2a42d01e9daaffb601dd09171ee3`, “Initial commit.” It includes application code, priority/duplicate/SLA helpers, dependency manifests, seed, vote and dashboards. Its author field is `Anmol`. |
| Current tip | `08805b98458c880bcec1f19fa17db9d15ec2b19b` on `main`, aligned with local `origin/main`. Five reachable commits are visible. |
| License evidence | [README license section](../README.md#L207) states MIT and describes a hackathon submission. No separate tracked `LICENSE` or `NOTICE` file or complete copyright/permission notice was found. |
| Existing working-tree changes | Before documentation, no staged, unstaged, untracked or ignored local entries were reported. No CampusVoice branch was visible. |

## Changes visible after the baseline

| Commit | Scope |
| --- | --- |
| `8b41ed4` | Added root `vercel.json`. |
| `30ac5cc` | Moved that config to `frontend/vercel.json`. |
| `8af5b1d` and `08805b9` | Updated root README. |

`git diff --name-status b2c7d80 HEAD` showed only a modified README and an added `frontend/vercel.json`. The later visible commits use the author field `AnMol`. Git author metadata is local evidence of recorded authorship. It does not authenticate a person's identity, who originally wrote a particular function, or the complete upstream ancestry.

## Attribution for academic submission

The audited software features are attributable to the CivicTrack baseline at the repository level. The local history provides no evidence that Bhabishya authored the priority heuristic, duplicate detector, voting API, charts, staff workflow or other audited application code. The CampusVoice system is a proposal in the supplied project brief. Credit future additions only when supported by local commits or equivalent evidence, and maintain a concise comparison against the baseline.

Retain the CivicTrack source URL, initial baseline hash and license statement in project materials. Before distributing an adaptation, confirm the full upstream MIT copyright/permission notice and preserve it where required. The existing READMEs and source were preserved during this audit. The new Markdown documents describe the audit and do not establish authored implementation changes for the student.
