"""
utils/metrics.py
================
Pure-Python metric calculations (support, confidence, lift, conviction).
Used for validation and standalone computation without mlxtend.
"""


def support(itemset: list, transactions: list[list]) -> float:
    """Fraction of transactions containing all items in itemset."""
    if not transactions:
        return 0.0
    count = sum(1 for t in transactions if all(i in t for i in itemset))
    return count / len(transactions)


def confidence(antecedent: list, consequent: list, transactions: list[list]) -> float:
    """P(consequent | antecedent) = support(A∪C) / support(A)."""
    sup_ant = support(antecedent, transactions)
    if sup_ant == 0:
        return 0.0
    sup_both = support(antecedent + consequent, transactions)
    return sup_both / sup_ant


def lift(antecedent: list, consequent: list, transactions: list[list]) -> float:
    """confidence(A→C) / support(C)."""
    sup_con = support(consequent, transactions)
    if sup_con == 0:
        return 0.0
    conf = confidence(antecedent, consequent, transactions)
    return conf / sup_con


def conviction(antecedent: list, consequent: list, transactions: list[list]) -> float:
    """(1 - support(C)) / (1 - confidence(A→C))."""
    conf = confidence(antecedent, consequent, transactions)
    if conf == 1.0:
        return float("inf")
    sup_con = support(consequent, transactions)
    return (1 - sup_con) / (1 - conf)


def rule_metrics(antecedent: list, consequent: list, transactions: list[list]) -> dict:
    """Return all four metrics for a given rule."""
    sup  = support(antecedent + consequent, transactions)
    conf = confidence(antecedent, consequent, transactions)
    lft  = lift(antecedent, consequent, transactions)
    conv = conviction(antecedent, consequent, transactions)
    return {
        "support":    round(sup,  4),
        "confidence": round(conf, 4),
        "lift":       round(lft,  4),
        "conviction": round(conv, 4) if conv != float("inf") else 9999,
    }
