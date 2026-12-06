# Algorithms and evaluation

Run `python evaluate_algorithms.py` from `backend`. The script imports the application functions and reads [synthetic labeled fixtures](../backend/evaluation/fixtures.json). The HTTP suite checks that API workflows use the same rules. The fixtures are handcrafted and small. Results describe this dataset.

## Weighted priority scoring

Let `w` be the category weight. Match terms in normalized complaint title and description, using word boundaries. Take the strongest matching tier and apply its boost `b` and floor `f`.

`score = min(100, max(f, w + b))`

| Highest tier | Boost | Minimum score |
| --- | ---: | ---: |
| Critical, e.g. live wire or fire | 28 | 80 |
| High, e.g. danger or power outage | 16 | 60 |
| Medium, e.g. noise or parking | 6 | 0 |
| No match | 0 | 0 |

Priority bands are low 0–34, medium 35–59, high 60–79, critical 80–100. Campus Safety starts at 56, so a live wire case scores 84. Library Services starts at 18, so an ordinary missing chair scores 18. Votes have no effect on priority. SLA targets are 24, 72, 168 and 336 hours for critical through low. The dashboard counts expired unresolved targets. The system has no active escalation.

**Measured** 18/18 fixtures matched score and band. They cover cutoffs, precedence, normalization, floors and saturation. Live API and browser tests confirmed that a downvote leaves the urgent case at 84/100. Fixed English terms can miss descriptions and can trigger on negation or quoted language.

```mermaid
flowchart LR
  Input["Category weight and text"] --> Match["Normalize text and choose strongest keyword tier"]
  Match --> Score["Apply boost, safety floor and 100 cap"]
  Score --> Band["Map score to priority band"]
  Band --> Queue["Use score in operational queue"]
```

## Duplicate complaint detection

For public intake and eligible public edits, consider the latest 50 open public cases of the same category, excluding the edited case. Normalize case, spacing and punctuation, then compare the combined title and description. Python's `SequenceMatcher` compares the normalized character sequences with automatic junk detection disabled. The implementation orders the input pair consistently. If `M` is the matching-character total and `T` the combined sequence length, the ratio is `2M/T`. The highest ratio at least 0.68 becomes a suggestion. Equal candidate ratios prefer the newer candidate, then the higher ID. Restricted records never enter this comparison. [Python difflib reference](https://docs.python.org/3.12/library/difflib.html#difflib.SequenceMatcher)

| Threshold | TP | FP | TN | FN | Precision | Recall | F1 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0.55 | 6 | 4 | 4 | 2 | 0.600 | 0.750 | 0.667 |
| 0.68 (implemented) | 5 | 2 | 6 | 3 | 0.714 | 0.625 | 0.667 |
| 0.78 | 4 | 2 | 6 | 4 | 0.667 | 0.500 | 0.571 |

Eight pairs are labeled duplicates and eight are distinct. Precision is `TP/(TP+FP)`, recall is `TP/(TP+FN)`, and F1 is their harmonic mean. At 0.68, templated reports in different rooms or with different faults caused false positives (`n1`, `n4`). Reworded portal, seating and wiring reports caused false negatives (`d5`, `d6`, `d7`). The threshold favors precision over the inherited 0.55 on these fixtures while preserving this sample's F1. Suggestions never merge cases automatically.

```mermaid
flowchart LR
  Intake["New or edited complaint"] --> Public{"Public?"}
  Public -->|No| Skip["Skip similarity"]
  Public -->|Yes| Candidates["Collect up to 50 recent open public same-category candidates"]
  Candidates --> Score["Normalize and score each text pair"]
  Score --> Threshold{"Best ratio at least 0.68?"}
  Threshold -->|Yes| Suggest["Store candidate ID and percent"]
  Threshold -->|No| Skip
```

## Wilson Score community ranking

For `u` upvotes, `d` downvotes, `n = u + d`, `p = u/n`, and `z = 1.96`, use the lower endpoint of the two-sided 95% Wilson interval:

```text
(p + z²/(2n) − z × √(p(1−p)/n + z²/(4n²))) / (1 + z²/n)
```

Zero votes return 0. The implementation also clips tiny negative floating-point errors to 0. Sorting compares full score descending, then creation time descending, then ID descending. SQL applies this order before pagination. [NIST Wilson interval](https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm)

**Measured** 10/10 cases were within 0.00001 of reference values. Results included 0/0 = 0.00000, 0 up and 10 down = 0.00000, 1 up and 0 down = 0.20654, 2 up and 0 down = 0.34237, 10 up and 10 down = 0.29929, and 90 up and 10 down = 0.82563. Live pagination checks covered ordering and an identical-time, identical-score ID tie. An account can hold at most one vote per report. Self-registration and voluntary voting limit the strength of community conclusions.

```mermaid
flowchart LR
  Votes["Count upvotes and downvotes per case"] --> Empty{"No votes?"}
  Empty -->|Yes| Zero["Score zero"]
  Empty -->|No| Bound["Compute Wilson lower bound"]
  Zero --> Order["Sort by score, creation time, and ID"]
  Bound --> Order
  Order --> Page["Apply pagination"]
```
