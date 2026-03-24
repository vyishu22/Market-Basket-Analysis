"""
utils/eda.py
============
Exploratory Data Analysis helpers that return JSON-serialisable dicts
ready to be consumed by the frontend Charts.
"""
import numpy as np
from models.preprocessing import get_dataset_stats


def compute_eda(transactions: list[list[str]], top_n: int = 15) -> dict:
    """
    Full EDA payload for the dashboard.

    Returns a dict with:
        stats           – summary statistics
        top_items       – {labels, counts, supports}
        basket_dist     – {labels, counts}
        item_trend      – {labels, counts}   (all items sorted by freq)
        cooccurrence    – {items, matrix}    (top_n × top_n co-occurrence)
    """
    stats = get_dataset_stats(transactions)
    if not stats:
        return {"error": "Empty dataset"}

    freq   = stats["item_frequencies"]
    n_txn  = stats["total_transactions"]

    # ── Top items ──────────────────────────────────────────────
    top_pairs  = list(freq.items())[:top_n]
    top_labels = [p[0] for p in top_pairs]
    top_counts = [p[1] for p in top_pairs]

    # ── Basket size distribution ───────────────────────────────
    bdist       = stats["basket_distribution"]
    dist_labels = list(bdist.keys())
    dist_counts = list(bdist.values())

    # ── Item trend (all items by frequency) ───────────────────
    trend_labels = [p[0] for p in list(freq.items())[:20]]
    trend_counts = [p[1] for p in list(freq.items())[:20]]

    # ── Co-occurrence matrix ───────────────────────────────────
    items_for_heat = top_labels[:10]
    co_matrix = []
    for a in items_for_heat:
        row = []
        for b in items_for_heat:
            count = sum(1 for t in transactions if a in t and b in t)
            row.append(count)
        co_matrix.append(row)

    return {
        "stats":       stats,
        "top_items":   {"labels": top_labels, "counts": top_counts,
                        "supports": [round(c / n_txn, 4) for c in top_counts]},
        "basket_dist": {"labels": dist_labels, "counts": dist_counts},
        "item_trend":  {"labels": trend_labels, "counts": trend_counts},
        "cooccurrence":{"items": items_for_heat, "matrix": co_matrix},
    }
