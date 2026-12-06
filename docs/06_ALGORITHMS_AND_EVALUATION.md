# 06. Intelligent Algorithms, Mathematical Formulas & Evaluation

CampusVoice implements three deterministic, explainable decision-support algorithms in `backend/app/scoring.py` and `backend/app/utils.py`. There is no trained machine-learning classifier or LLM in the runtime application. Every benchmark figure below was live-verified via `python evaluate_algorithms.py` against `backend/evaluation/fixtures.json`.

---

## 1. Weighted Priority Scoring

### Mathematical Formula
Given combined complaint text $T = \text{title} + \text{" "} + \text{description}$ and category base weight $w \in [0, 100]$:

1. **Normalize text:** $T_{\text{norm}} = \text{" ".join}(T.\text{casefold}().\text{split}())$.
2. **Match strongest urgency tier:** Evaluate compiled whole-word regexes `\b(?:term1|term2|...)\b` from Critical → High → Medium and select only the **first (strongest) matching tier's** boost $b$ and safety floor $f$ (or $(0, 0)$ if none match).
3. **Compute bounded score:**
   $$\text{score} = \min\Big(100,\; \max\big(f,\; w + b\big)\Big)$$

### Exact Keyword Tiers, Boosts & Safety Floors (`backend/app/scoring.py:5-16`)

| Tier | Boost ($b$) | Safety Floor ($f$) | Complete Keyword List (Word-Boundary Regex) |
| :--- | :---: | :---: | :--- |
| **Critical** | `+28` | `80` | `fire`, `explosion`, `collapse`, `gas leak`, `electrocution`, `unconscious`, `sparking wire`, `live wire`, `flooding`, `structural crack`, `sewage overflow`, `attack`, `bleeding`, `trapped`, `life threatening`, `life-threatening` |
| **High** | `+16` | `60` | `danger`, `dangerous`, `urgent`, `emergency`, `leak`, `broken pipe`, `power outage`, `harassment`, `theft`, `robbery`, `injury`, `hazard` |
| **Medium** | `+6` | `0` | `noise`, `garbage`, `littering`, `parking`, `water supply`, `overflowing bin` |
| **None** | `+0` | `0` | No matching urgency term |

### Priority Bands & SLA Targets (`scoring.py:17`, `utils.py:33-41`)

| Priority Band | Score Range | SLA Target | Overdue Condition (`is_sla_breached`) |
| :--- | :---: | :---: | :--- |
| **Critical** | `80 – 100` | `24 hours` | Open (`pending`/`acknowledged`/`in_progress`) and `utc_now() > created_at + 24h` |
| **High** | `60 – 79` | `72 hours` | Open and `utc_now() > created_at + 72h` |
| **Medium** | `35 – 59` | `168 hours` (7 days) | Open and `utc_now() > created_at + 168h` |
| **Low** | `0 – 34` | `336 hours` (14 days) | Open and `utc_now() > created_at + 336h` |

### Worked Examples & Vote-Isolation Rationale
- **Safety floor protection:** `"SWSC FIRE near the lab"` under Library Services ($w = 18$) yields $\min(100, \max(80, 18 + 28)) = 80$ (**Critical**).
- **Whole-word boundary precision:** `"Firewall blocks a website"` under IT and Connectivity ($w = 36$) does **not** match `\bfire\b`, yielding `36` (**Medium**).
- **Live-wire campus safety:** `"Live wire near the SWSC west stairwell"` under Campus Safety ($w = 56$) yields $\min(100, \max(80, 56 + 28)) = 84$ (**Critical**).
- **Strict Vote Isolation:** Community upvotes and downvotes never alter `priority_score`. Downvoting a Critical safety hazard leaves it at `84/100` (verified in both HTTP and browser tests), preventing coordinated downvotes from hiding emergencies or viral minor complaints from displacing urgent triage.

```mermaid
flowchart LR
  Input["Category Base Weight (w) + Title and Description"] --> Match["Casefold, Collapse Whitespace and Match Strongest Whole-Word Tier"]
  Match --> Score["Compute min(100, max(f, w + b))"]
  Score --> Band["Map to Priority Band (Low/Medium/High/Critical) & SLA Hours"]
  Band --> Queue["Order Operational Staff Queue (Vote-Isolated)"]
```

---

## 2. Duplicate Complaint Detection

Implemented in `scoring.py:28-36` and `utils.py:21-30`:

1. **Candidate Window:** Executed only for **public** submissions and eligible public edits (`not case.is_restricted`). Fetches up to **50** most recent **open**, **public**, **same-category** complaints (excluding self), ordered by `created_at DESC, id DESC`. **Restricted cases never enter comparison and never receive suggestions.**
2. **Text Normalization:** Strips punctuation/underscores and folds case:
   $$\text{normalize}(s) = \text{" ".join}\big(\texttt{re.findall}(\texttt{r"[\textasciicircum\textbackslash W\_]+"},\; s.\text{casefold}())\big)$$
3. **Symmetric Ratio:** Orders `(first, second) = sorted((normalize(left), normalize(right)))` for strict symmetry and evaluates `difflib.SequenceMatcher(None, first, second, autojunk=False).ratio()`:
   $$\text{ratio} = \frac{2M}{T}$$
   where $M$ is total matching characters across contiguous blocks and $T = |\text{first}| + |\text{second}|$ (`0.0` if either side is empty).
4. **Threshold, Tie-Breaking & Advisory Scope:** Picks the candidate maximizing `ratio`; because `recent` is sorted `(created_at DESC, id DESC)` and Python's `max()` retains the first maximal item, equal ratios deterministically prefer the **newer** case, then the **higher ID**. When $\text{ratio} \ge 0.68$ (`DUPLICATE_THRESHOLD`), stores `possible_duplicate_of` and `duplicate_similarity = round(ratio * 100, 1)`. Suggestions are strictly advisory (never auto-merge) and displayed only to authorized viewers (owner/handler) while the matched case remains public.

```mermaid
flowchart LR
  Intake["New or Edited Complaint"] --> Public{"Is Complaint Public?"}
  Public -->|No| Skip["Skip Duplicate Detection (No Link Stored)"]
  Public -->|Yes| Pool["Fetch up to 50 Recent Open Public Same-Category Cases"]
  Pool --> Sim["Normalize & Compute Symmetric SequenceMatcher Ratio (autojunk=False)"]
  Sim --> Check{"Best Ratio >= 0.68?"}
  Check -->|Yes| Store["Store possible_duplicate_of and Similarity % (Advisory Only)"]
  Check -->|No| Skip
```

---

## 3. Wilson Score Community Ranking

Implemented in `scoring.py:39-48`, registered as a deterministic SQLite UDF in `database.py:20`, and executed in SQL at `complaints_router.py:265`.

### Mathematical Formula
For $u$ upvotes, $d$ downvotes, $n = u + d$, $\hat{p} = \frac{u}{n}$, and $z = 1.96$ (95% two-sided normal interval):

$$W(u, d) = \begin{cases} 0.0 & \text{if } n = 0 \\[6pt] \max\!\left(0.0,\; \dfrac{\hat{p} + \dfrac{z^2}{2n} - z \sqrt{\dfrac{\hat{p}(1 - \hat{p}) + \dfrac{z^2}{4n}}{n}}}{1 + \dfrac{z^2}{n}}\right) & \text{if } n > 0 \end{cases}$$

### SQL-Level Ordering & Pagination
`GET /api/complaints?sort=community` executes directly in SQLite prior to `OFFSET`/`LIMIT`:

```sql
ORDER BY wilson_score(upvotes, downvotes) DESC, complaints.created_at DESC, complaints.id DESC
```

This prevents small-sample distortion (e.g., `1+/0-` outranking `90+/10-`) and guarantees deterministic cross-page ordering even under identical scores and timestamps.

```mermaid
flowchart LR
  Votes["Scalar Subqueries Count Upvotes (u) & Downvotes (d) from votes"] --> Zero{"n = u + d == 0?"}
  Zero -->|Yes| Score0["Return 0.0"]
  Zero -->|No| Bound["Evaluate SQLite UDF wilson_score(u, d) with z = 1.96"]
  Score0 --> Sort["ORDER BY wilson_score DESC, created_at DESC, id DESC"]
  Bound --> Sort
  Sort --> Page["Apply SQL LIMIT / OFFSET Pagination"]
```

---

## 4. Quantitative Benchmark Results (Live-Verified)

Reproduced via `backend/.venv/Scripts/python.exe evaluate_algorithms.py` against `backend/evaluation/fixtures.json`:

### 4.1 Priority Scoring (`18 / 18` — `100.0%` Exact)
All **18 / 18** fixtures matched exact integer scores and band labels across band cutoffs (`34`/`35`, `59`/`60`, `79`/`80`), whitespace/case normalization, multi-tier precedence, safety floors, whole-word non-matches (`"Firewall"`), and `100` saturation.

### 4.2 Duplicate Detection Sensitivity & Confusion Matrix (16 Labeled Pairs: 8 True, 8 False)

| Threshold | TP | FP | TN | FN | Accuracy | Precision | Recall | F1 Score | Operating Characteristic |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `0.55` (Inherited CivicTrack) | 6 | 4 | 4 | 2 | `0.625` | `0.600` | `0.750` | `0.667` | Higher false-positive noise on templated faults (`n2`, `n8`). |
| **`0.68` (Implemented SWSC)** | **5** | **2** | **6** | **3** | **`0.688`** | **`0.714`** | **`0.625`** | **`0.667`** | **Optimal trade-off:** improves precision over `0.55` while preserving peak `F1`, cleanly separating `n2` (`0.6667`) from `d8` (`0.6822`). |
| `0.78` (Strict) | 4 | 2 | 6 | 4 | `0.625` | `0.667` | `0.500` | `0.571` | Drops recall (`d8`) without eliminating template FPs (`n1`, `n4`). |

**Complete Per-Pair Similarity Scores at `0.68`:**

| Pair ID | Expected | Computed Similarity | Outcome at `0.68` | Diagnostic Explanation |
| :---: | :---: | :---: | :---: | :--- |
| `d1` | Duplicate | `0.9573` | **TP** | Minor wording variation on Room B204 fan. |
| `d2` | Duplicate | `1.0000` | **TP** | Uppercase and punctuation normalized identically. |
| `d3` | Duplicate | `0.8905` | **TP** | Near-identical library Wi-Fi description. |
| `d4` | Duplicate | `0.8065` | **TP** | Tense/ordinal variation on west stairwell tap leak. |
| `d5` | Duplicate | `0.5649` | **FN** | Clause inversion (*"login page shows a blank screen"* vs. *"blank screen appears on... login page"*). |
| `d6` | Duplicate | `0.2617` | **FN** | Full lexical paraphrase (*"Seat missing from library study table three"* vs. *"workstation three... nowhere to sit"*). |
| `d7` | Duplicate | `0.3133` | **FN** | Synonym paraphrase (*"Exposed electrical cable in the entrance stairway"* vs. *"Bare wire hangs by the lobby steps"*). |
| `d8` | Duplicate | `0.6822` | **TP** | Reordered sentences clearing the `0.68` threshold. |
| `n1` | Distinct | `0.9649` | **FP** | Identical template differing only by room number (`B204` vs. `B401`). |
| `n2` | Distinct | `0.6667` | **TN** | Same room/projector with distinct fault (`flickers` vs. `missing remote`); rejected at `0.68`. |
| `n3` | Distinct | `0.2957` | **TN** | Unrelated library issues. |
| `n4` | Distinct | `0.7850` | **FP** | Parallel phrasing (`beside the west/east stairwell on floor 2/3`) despite different faults (tap vs. lock). |
| `n5` | Distinct | `0.1849` | **TN** | Unrelated portal issues. |
| `n6` | Distinct | `0.2400` | **TN** | Unrelated facility issues. |
| `n7` | Distinct | `0.3261` | **TN** | Unrelated safety vs. attendance reports. |
| `n8` | Distinct | `0.6047` | **TN** | Same Lab A12 template with different fault; rejected at `0.68`. |

### 4.3 Wilson Score Ranking (`10 / 10` Within `0.00001`)

| Fixture Name | Upvotes ($u$) | Downvotes ($d$) | Positive Share ($\hat{p}$) | Computed Score | Reference Value |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `zero` | `0` | `0` | — | `0.00000` | `0.00000` |
| `all_negative` | `0` | `10` | `0.000` | `0.00000` | `0.00000` |
| `one_positive` | `1` | `0` | `1.000` | `0.20654` | `0.20654` |
| `mixed` | `2` | `1` | `0.667` | `0.20765` | `0.20765` |
| `balanced` | `10` | `10` | `0.500` | `0.29929` | `0.29930` |
| `two_positive` | `2` | `0` | `1.000` | `0.34237` | `0.34237` |
| `same_distribution` | `2` | `0` | `1.000` | `0.34237` | `0.34237` |
| `scaled_balance` | `50` | `50` | `0.500` | `0.40383` | `0.40383` |
| `many_positive` | `10` | `2` | `0.833` | `0.55196` | `0.55196` |
| `high_support` | `90` | `10` | `0.900` | `0.82563` | `0.82563` |

---

## 5. Known Algorithmic Limitations

1. **Priority Lexical Limitations:** Fixed English word-boundary lists cannot interpret negation (`"no fire"`), quoted language, typos, or Nepali/Romanized Nepali descriptions.
2. **Surface Character Similarity Trade-offs:** `SequenceMatcher` detects character overlap rather than semantic meaning—missing paraphrases (`d6`, `d7`) and over-scoring identical templates with different room numbers (`n1`). The 50-case window can also miss older open duplicates during sustained surges.
3. **Synthetic Evaluation Scope & Voting Bias:** Fixtures are handcrafted and small (18 priority, 16 duplicate, 10 Wilson); metrics describe only this dataset. Self-registration without enrollment checks and voluntary participation limit the statistical strength of community rankings in real-world deployment.
