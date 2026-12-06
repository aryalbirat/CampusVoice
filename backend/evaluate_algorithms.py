"""Reproduce the synthetic evaluation with the exact functions used by the API."""
import json
import math
from pathlib import Path

from app.scoring import DUPLICATE_THRESHOLD, score_priority, sequence_similarity, wilson_score

FIXTURES = Path(__file__).parent / "evaluation" / "fixtures.json"


def main():
    fixtures = json.loads(FIXTURES.read_text(encoding="utf-8"))
    failures = []
    for text, weight, expected_score, expected_label in fixtures["priority"]:
        actual = score_priority(text, weight)
        if actual != (expected_score, expected_label):
            failures.append(f"{text}: {actual} expected {(expected_score, expected_label)}")
    print(f'Priority: {len(fixtures["priority"]) - len(failures)}/{len(fixtures["priority"])} exact score and label')

    pairs = [(key, expected, sequence_similarity(left, right)) for key, expected, left, right in fixtures["duplicates"]]
    for threshold in (0.55, DUPLICATE_THRESHOLD, 0.78):
        tp = sum(expected and score >= threshold for _, expected, score in pairs)
        fp = sum(not expected and score >= threshold for _, expected, score in pairs)
        fn = sum(expected and score < threshold for _, expected, score in pairs)
        tn = len(pairs) - tp - fp - fn
        precision = tp / (tp + fp) if tp + fp else 0
        recall = tp / (tp + fn) if tp + fn else 0
        f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0
        print(f"Duplicate threshold {threshold:.2f}: TP={tp} FP={fp} TN={tn} FN={fn} "
              f"precision={precision:.3f} recall={recall:.3f} F1={f1:.3f}")
    for key, expected, score in pairs:
        predicted = score >= DUPLICATE_THRESHOLD
        if expected != predicted:
            print(f"  {'FP' if predicted else 'FN'} {key}: similarity={score:.3f}")

    passed = 0
    for name, up, down, expected in fixtures["wilson"]:
        actual = wilson_score(up, down)
        print(f"  Wilson {name} ({up}+/{down}-): {actual:.5f}")
        if math.isclose(actual, expected, rel_tol=0, abs_tol=0.00001):
            passed += 1
        else:
            failures.append(f"Wilson {name}: {actual:.5f} expected {expected:.5f}")
    print(f'Wilson: {passed}/{len(fixtures["wilson"])} within 0.00001 of reference values')
    if failures:
        raise SystemExit("\n".join(failures))


if __name__ == "__main__":
    main()
