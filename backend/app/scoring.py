import math
import re
from difflib import SequenceMatcher

KEYWORD_TIERS = (
    (28, 80, ("fire", "explosion", "collapse", "gas leak", "electrocution", "unconscious",
              "sparking wire", "live wire", "flooding", "structural crack", "sewage overflow",
              "attack", "bleeding", "trapped", "life threatening", "life-threatening")),
    (16, 60, ("danger", "dangerous", "urgent", "emergency", "leak", "broken pipe",
              "power outage", "harassment", "theft", "robbery", "injury", "hazard")),
    (6, 0, ("noise", "garbage", "littering", "parking", "water supply", "overflowing bin")),
)
PATTERNS = [
    (boost, floor, re.compile(r"\b(?:" + "|".join(map(re.escape, terms)) + r")\b"))
    for boost, floor, terms in KEYWORD_TIERS
]
PRIORITY_BANDS = ((80, "critical"), (60, "high"), (35, "medium"), (0, "low"))
DUPLICATE_THRESHOLD = 0.68


def score_priority(text: str, category_base_weight: int) -> tuple[int, str]:
    normalized = " ".join(text.casefold().split())
    boost, floor = next(((boost, floor) for boost, floor, pattern in PATTERNS if pattern.search(normalized)), (0, 0))
    score = min(100, max(floor, category_base_weight + boost))
    return score, next(label for minimum, label in PRIORITY_BANDS if score >= minimum)


def normalize(text: str) -> str:
    return " ".join(re.findall(r"[^\W_]+", text.casefold()))


def sequence_similarity(left: str, right: str) -> float:
    first, second = sorted((normalize(left), normalize(right)))
    if not first or not second:
        return 0.0
    return SequenceMatcher(None, first, second, autojunk=False).ratio()


def wilson_score(upvotes: int, downvotes: int) -> float:
    total = upvotes + downvotes
    if not total:
        return 0.0
    share = upvotes / total
    z = 1.96
    z_squared = z * z
    center = share + z_squared / (2 * total)
    margin = z * math.sqrt((share * (1 - share) + z_squared / (4 * total)) / total)
    return max(0.0, (center - margin) / (1 + z_squared / total))
