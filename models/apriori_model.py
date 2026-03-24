"""
models/apriori_model.py
=======================
Apriori frequent-itemset mining and association rule generation
using mlxtend. Provides a clean interface consumed by API routes.
"""
import pandas as pd
from mlxtend.frequent_patterns import apriori, association_rules
from models.preprocessing import encode_transactions, clean_transactions


def run_apriori(
    transactions: list[list[str]],
    min_support: float    = 0.20,
    min_confidence: float = 0.50,
    min_lift: float       = 1.0,
) -> dict:
    """
    Run the full Apriori pipeline.

    Parameters
    ----------
    transactions   : list of item lists
    min_support    : minimum support threshold (0-1)
    min_confidence : minimum confidence threshold (0-1)
    min_lift       : minimum lift threshold

    Returns
    -------
    dict with keys:
        frequent_itemsets  – list of dicts {itemset, support, length}
        association_rules  – list of dicts {antecedents, consequents,
                             support, confidence, lift, conviction}
        summary            – high-level counts
    """
    cleaned = clean_transactions(transactions)
    if not cleaned:
        return {"error": "No valid transactions after cleaning."}

    df, _ = encode_transactions(cleaned)

    # ── Frequent itemsets ──────────────────────────────────────
    freq_items = apriori(
        df,
        min_support=min_support,
        use_colnames=True,
        max_len=6,
    )
    freq_items["length"] = freq_items["itemsets"].apply(len)
    freq_items_sorted = freq_items.sort_values("support", ascending=False)

    itemsets_out = []
    for _, row in freq_items_sorted.iterrows():
        itemsets_out.append({
            "itemset":  sorted(list(row["itemsets"])),
            "support":  round(float(row["support"]), 4),
            "length":   int(row["length"]),
            "count":    int(round(row["support"] * len(cleaned))),
        })

    # ── Association rules ──────────────────────────────────────
    rules_out = []
    if len(freq_items) > 0 and freq_items["length"].max() > 1:
        rules_df = association_rules(
            freq_items,
            metric="confidence",
            min_threshold=min_confidence,
        )
        rules_df = rules_df[rules_df["lift"] >= min_lift]
        rules_df = rules_df.sort_values("confidence", ascending=False)

        for _, row in rules_df.iterrows():
            ant = sorted(list(row["antecedents"]))
            con = sorted(list(row["consequents"]))
            rules_out.append({
                "antecedents": ant,
                "consequents": con,
                "support":    round(float(row["support"]),    4),
                "confidence": round(float(row["confidence"]), 4),
                "lift":       round(float(row["lift"]),       4),
                "conviction": round(float(row["conviction"]) if row["conviction"] != float("inf") else 9999.0, 4),
                "rule_str":   f"{' + '.join(ant)} → {' + '.join(con)}",
            })

    return {
        "frequent_itemsets": itemsets_out,
        "association_rules": rules_out,
        "summary": {
            "total_transactions":   len(cleaned),
            "frequent_itemsets":    len(itemsets_out),
            "association_rules":    len(rules_out),
            "min_support":          min_support,
            "min_confidence":       min_confidence,
            "min_lift":             min_lift,
        },
    }


def get_recommendations(
    item: str,
    rules: list[dict],
    top_n: int = 10,
) -> list[dict]:
    """
    Given an item name and a pre-computed rules list, return the
    top-N consequents sorted by confidence descending.
    """
    recs = []
    seen = set()
    for rule in sorted(rules, key=lambda r: -r["confidence"]):
        if item in rule["antecedents"]:
            for c in rule["consequents"]:
                if c not in seen and c != item:
                    seen.add(c)
                    recs.append({
                        "item":       c,
                        "confidence": rule["confidence"],
                        "lift":       rule["lift"],
                        "support":    rule["support"],
                        "rule":       rule["rule_str"],
                    })
        if len(recs) >= top_n:
            break
    return recs
