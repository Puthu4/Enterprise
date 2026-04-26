"""
guardrails.py — Lightweight hallucination detection and toxicity filtering.

• Hallucination check: scores answer against retrieved context using token-overlap.
• Toxicity check: keyword-based filter (swap in a real classifier for production).
"""

import re
from typing import Tuple

# ---------------------------------------------------------------------------
# Toxicity word list (extend or replace with a real ML classifier)
# ---------------------------------------------------------------------------
_TOXIC_PATTERNS = [
    r"\b(kill|hate|stupid|idiot|moron|dumb|loser|racist|sexist)\b",
]
_TOXIC_RE = re.compile("|".join(_TOXIC_PATTERNS), re.IGNORECASE)

# ---------------------------------------------------------------------------
# Hallucination threshold  (0 = total mismatch, 1 = perfect overlap)
# ---------------------------------------------------------------------------
HALLUCINATION_THRESHOLD = 0.10  # flag if token overlap < 10 %


def _token_overlap(text_a: str, text_b: str) -> float:
    """Return Jaccard-like token overlap between two texts."""
    tokens_a = set(re.findall(r"\w+", text_a.lower()))
    tokens_b = set(re.findall(r"\w+", text_b.lower()))
    if not tokens_a or not tokens_b:
        return 0.0
    return len(tokens_a & tokens_b) / len(tokens_a | tokens_b)


def check_hallucination(answer: str, context: str) -> Tuple[bool, float]:
    """
    Returns (is_flagged, score).
    is_flagged = True when the answer appears unsupported by the context.
    """
    score = _token_overlap(answer, context)
    is_flagged = score < HALLUCINATION_THRESHOLD
    return is_flagged, round(score, 4)


def check_toxicity(text: str) -> bool:
    """Returns True if the text contains toxic patterns."""
    return bool(_TOXIC_RE.search(text))


def run_guardrails(answer: str, context: str) -> dict:
    """
    Run all guardrail checks and return a summary dict.

    Keys:
        answer          — possibly redacted answer
        flagged_hallucination — bool
        flagged_toxicity      — bool
        hallucination_score   — float
    """
    is_toxic = check_toxicity(answer)
    is_hallucination, h_score = check_hallucination(answer, context)

    safe_answer = answer
    if is_toxic:
        safe_answer = "[Response removed due to policy violation.]"
    elif is_hallucination:
        safe_answer = (
            answer
            + "\n\n⚠️ Note: This answer may not be fully supported by the source documents."
        )

    return {
        "answer": safe_answer,
        "flagged_hallucination": is_hallucination,
        "flagged_toxicity": is_toxic,
        "hallucination_score": h_score,
    }
