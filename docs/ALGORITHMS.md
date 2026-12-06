# Algorithms and intelligent features

CivicTrack implements explainable heuristics. The backend entry points `score_priority()` and `find_possible_duplicate()` are present and called on complaint creation. Source evidence and isolated test results appear below. [Verification](TESTING_AND_VERIFICATION.md)

## Weighted priority scoring

**Purpose and inputs.** Triage a report using its concatenated title and description `t`, selected category weight `B` and existing upvote count `v`. Output is an integer score and label. The database stores both. Creation passes `v=0`, a successful upvote recalculates both, and the seed uses its synthetic count. The browser preview runs on input changes with category weight or fallback 30 and no vote term. Its helper default when called without a base argument is 40. [Python](../backend/app/utils.py#L40), [create handler](../backend/app/routers/complaints_router.py#L52), [vote handler](../backend/app/routers/complaints_router.py#L137), [preview](../frontend/src/utils/priorityPreview.js#L22)

**Mathematics.** `S = max(0, min(100, B + K(lower(t)) + min(v, 12)))`. The keyword term `K` selects the first matching band in the order below. Multiple words in the same or lower bands add zero extra points. Thresholds are inclusive at their lower bound.

| Keyword tier | Add | Example substrings |
| --- | ---: | --- |
| Critical | 28 | `fire`, `gas leak`, `electrocut`, `flood`, `attack`, `child` |
| High | 16 | `urgent`, `power outage`, `harassment`, `open manhole` |
| Medium | 6 | `noise`, `streetlight`, `garbage`, `damaged road` |
| None | 0 | No keyword substring |

| Score | Label |
| --- | --- |
| 0–34 | `low` |
| 35–59 | `medium` |
| 60–79 | `high` |
| 80–100 | `critical` |

Full banks are at [utils.py](../backend/app/utils.py#L8). Seed category bases span 16–48. Base weight represents category policy. There is no independent severity field, age term, semantic context, per-user weighting or sensitivity classification.

```text
text = lowercase(title + " " + description)
boost = 28 if any critical substring matches
        else 16 if any high substring matches
        else 6 if any medium substring matches
        else 0
score = clamp(category_weight + boost + min(upvotes, 12), 0, 100)
label = map_score_using_thresholds(score)
return score, label
```

**Worked example.** A Public Safety weight of 48 with “fire” and zero votes yields `48 + 28 = 76`, high. Four votes yield `80`, critical. With a weight of 16, “fire” yields `44`, medium, and even twelve votes yield `56`. “Harassment” with base 48 yields `64`, high. A critical keyword alone never reaches critical from the bundled category weights on submission. A report can score higher without votes than a popular neutral report, but no hard urgency floor, private handling or separate escalation guarantees safety.

**Complexity.** For report length `L`, `K` keywords and maximum keyword length `W`, a conservative substring-search bound is `O(KLW)`. With fixed short banks the work grows roughly linearly in `L`. Lowercasing takes `O(L)` extra space. The preview may scan the winning bank a second time to identify the visible substring.

**Advantages and limits.** The calculation is deterministic and explainable. It can overreact to negation or incidental substrings and miss synonyms, spelling variants and campus terminology. The score is an ordering heuristic. It has no probability interpretation or calibration. There are two keyword implementations to keep in sync.

**Evaluation and viva.** Fifteen Python assertions covered label boundaries, cap, clamp, keyword precedence and sample risks. Six browser-helper assertions exercised direct JS output. Evaluate on synthetic, independently labelled campus cases with a confusion matrix, per-class precision/recall and a specific urgent false-negative review. Test original and vote-adjusted labels and compare frontend/backend on zero-vote inputs. In a viva, compute 48 + 28, then explain the missing urgency floor.

## Duplicate detection by string sequence similarity

**Purpose and inputs.** Flag likely duplicates on new submission. Lowercase the concatenated title, one space and description. Fetch at most 50 complaints in the same category in `pending`, `acknowledged` or `in_progress`, sorted newest first. The limit is count-based with no date cutoff. No location, reporter or visibility check is applied. Status and category eligibility come from the query. [Detector](../backend/app/utils.py#L74), [integration](../backend/app/routers/complaints_router.py#L53)

**Mathematics.** Python `difflib.SequenceMatcher(None, candidate, existing).ratio()` compares character sequences by matching blocks. `ratio = 2M/(len(candidate) + len(existing))`, where `M` is the number of matched characters in the blocks. Default `autojunk` behavior applies for longer sequences. Comparison order may affect the result. The highest ratio at or above `0.55` is accepted. Strict `>` when updating the best match retains the first result in a tie, normally the more recent case. Equal timestamps have no secondary ordering. Return `(id, round(ratio × 100, 1))` or `(None, 0.0)`.

```text
candidates = newest 50 same-category open complaints
best_id = null
best_ratio = 0
for complaint in candidates:
    ratio = SequenceMatcher(lower(new_text), lower(existing_text)).ratio()
    if ratio > best_ratio:
        best_ratio, best_id = ratio, complaint.id
if best_id exists and best_ratio >= 0.55:
    return best_id, round(100 * best_ratio, 1)
return null, 0.0
```

**Worked example.** “aaaa bbbb” versus “aaaa cccc” shares five ordered characters including the space, yielding `2 × 5 / 18 = 0.555…` or `55.6%`. An eligible pair is flagged. The new report is still saved. Its FK identifies the candidate, the initial timeline note contains the percentage and detail shows a warning. No merge, automatic rejection or pre-submit duplicate screen exists.

**Complexity.** `SequenceMatcher` has quadratic worst-case behavior for similarly sized strings. With `k≤50` and each string bounded by length `L`, comparison work is conservatively `O(k L²)`. Retained candidate text takes `O(kL)` space and each matcher uses additional linear-sized indexes and match data. Query scanning/sorting depends on database size and indexes. Text sizes are currently unbounded.

**Advantages and limits.** Works without a training corpus and catches near-identical phrasing. It can match unrelated complaints sharing boilerplate, miss rephrasing and cross-category/location duplicates, or miss reports outside the recent open set. The declared `STOPWORDS` constant is unused. TF-IDF, cosine, Jaccard, tokenization, stemming and keyword-only matching are absent from the detector.

**Evaluation and viva.** Six assertions executed the detector with a deterministic query double covering exact match, threshold sides, exclusion, tie and cap. Use real SQLite tests once packages are available. For a campus evaluation, label synthetic pairs, include near-miss and cross-location negatives, measure precision/recall/F1 across thresholds and report memory and latency on longer descriptions. Explain that `55.6%` is sequence similarity, while precision measures whether flagged cases really duplicate something.

## Community counting and ranking

**Inputs, output and procedure.** For each upvote, read the complaint and compute `h = SHA256(client_host + "-" + complaint_id)`. If `(complaint_id, h)` already exists, reject. Otherwise insert an `Upvote` and update `v ← v + 1` and `S(v)`. Persist in one commit. “Most backed” orders by `v DESC` with no secondary sort. Default priority orders by `S DESC` then newest. Newest and oldest are chronological. This is scalar counting and ordering. There is no downvote, net score, Wilson bound, vote weighting by user or age decay. [Vote and list handlers](../backend/app/routers/complaints_router.py#L92)

```text
fingerprint = hash(host + "-" + complaint_id)
if an existing vote matches complaint and fingerprint: reject
insert fingerprint vote
increment stored count and recompute priority
commit
```

**Worked example and complexity.** A complaint with 5 recorded backs reaches 6 after a new accepted vote. Its vote term rises from 5 to 6. A post-cap count of 12 can become 13 while the vote term stays 12. Fingerprint work is linear in key length, while the indexed lookup depends on database size. Storage grows one row per accepted vote. Sorting by an unindexed count takes a scan and ordinarily sorting work on the relevant result set. The duplicate check misses simultaneous inserts, distinct campus users can share one host, and seeded counters have no corresponding historical vote rows.

**Evaluation and viva.** Verify first/duplicate vote, shared-network behavior and restart persistence in an isolated API. For the future user-keyed vote, add switching, removal and concurrent integrity checks. In a viva, distinguish a popularity count from statistical ranking and explain why the current key represents network address rather than an account.

## SLA and analytics calculations

**Deadline rule.** `deadline = created_at + H(current_priority)`, with `H` equal to 24/72/168/336 hours for critical/high/medium/low respectively. Unknown priority falls back to 168. Breach means current UTC time is strictly after the deadline and the state is neither resolved nor rejected. The system evaluates this on analytics reads. It stores neither deadline nor breach event, and it sends no escalation. [SLA helpers](../backend/app/utils.py#L104), [analytics](../backend/app/routers/analytics_router.py#L12)

```text
if status is resolved or rejected: return false
return utc_now > creation_utc + sla_hours(current_priority)

durations = [(resolved_at - created_at) / 3600 seconds
             for currently resolved rows with a resolved_at]
average_resolution_hours = round(mean(durations), 1) or null for no rows
for each of the 14 UTC dates up to today:
    filed = count rows whose created_at date equals that date
    resolved = count rows whose resolved_at date equals that date
```

**Worked example.** A high case filed confirmed at 10:00 UTC on December 1 is due at 10:00 UTC on December 4. At exactly that time it is within SLA. One second later it is breached if open. A case with base 48 and “fire” can cross from high to critical after four backs, moving the computed deadline to December 2. Two distinct currently resolved cases taking 24 and 36 hours yield a 30.0-hour mean.

**Complexity and limits.** Breach is `O(1)` per complaint. Analytics materializes all `N` reports, counts fields, and revisits them across 14 days. It takes `O(14N)` time and `O(N)` retained complaint/duration data, with additional category relationship fetches possible. Counts represent current overdue open cases only. A reopened row's stale resolution date can inflate the trend, while resolved/rejected history never contributes to the overdue KPI. No calendar/holiday schedule or department timing policy exists.

**Evaluation and viva.** Seven isolated SLA assertions passed, including deadline equality, terminal exclusions and high/medium deadline differences. Add synthetic API tests for reopen, repeated resolve and fixed UTC trend dates. Explain that an overdue metric identifies work for staff but performs no action.

## Reference allocation

`generate_reference_code()` formats UTC year/month as `CX-YYMM-DDDD`, where `DDDD` is four random decimal digits. It queries for collisions and retries. For December 2026, if `CX-2612-1234` exists and `9999` is drawn next, the helper returns `CX-2612-9999`. The database has a unique reference index. Assuming independent uniform draws and `n<10000` occupied monthly codes, expected draws are `1/(1 - n/10000)`, each with one lookup. Storage overhead is constant in the helper. Capacity is 10,000 per month, exhaustion never terminates and concurrent check-then-insert collisions may still fail at commit. The code is a tracking identifier across listings and details. It should not be used for authorization. One isolated collision/retry assertion passed using controlled draws. A viva answer should explain the difference between random proposal and uniqueness enforced by the database. [Generator](../backend/app/utils.py#L30), [reference column](../backend/app/models.py#L56)

## Workflow diagrams

### 9. Priority calculation

```mermaid
flowchart TD
  A["Title, description, base weight and upvote count"] --> B["Lowercase combined text"]
  B --> C{"Any critical substring?"}
  C -->|Yes| X["Boost 28"]
  C -->|No| D{"Any high substring?"}
  D -->|Yes| Y["Boost 16"]
  D -->|No| E{"Any medium substring?"}
  E -->|Yes| Z["Boost 6"]
  E -->|No| N["Boost 0"]
  X --> S["Add base and min of votes and 12"]
  Y --> S
  Z --> S
  N --> S
  S --> P["Clamp to 0–100 and label at 35, 60 and 80"]
  P --> R["Save score and label"]
```

### 10. Duplicate detection

```mermaid
flowchart TD
  A["New title, description and category"] --> B["Get up to 50 newest open complaints in same category"]
  B --> C["Lowercase and compare each text with SequenceMatcher"]
  C --> D{"Best ratio ≥ 0.55?"}
  D -->|Yes| E["Save duplicate ID and put percentage in initial note"]
  D -->|No| F["Save complaint without duplicate link"]
  E --> G["Detail displays a warning"]
```
