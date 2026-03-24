"""
models/preprocessing.py
========================
Data cleaning, normalization, and one-hot encoding pipeline.
"""
import pandas as pd
import numpy as np
from mlxtend.preprocessing import TransactionEncoder


def load_transactions_from_csv(filepath: str) -> list[list[str]]:
    """
    Read a CSV where each row is a transaction.
    Items are separated by commas; headers are auto-detected and skipped.
    Returns a list of lists of item strings.
    """
    transactions = []
    with open(filepath, "r", encoding="utf-8-sig") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            items = [i.strip() for i in line.split(",") if i.strip()]
            if items:
                transactions.append(items)
    return transactions


def load_transactions_from_text(raw_text: str) -> list[list[str]]:
    """
    Parse manually entered text.
    Each line is one transaction; items separated by commas.
    """
    transactions = []
    for line in raw_text.strip().splitlines():
        items = [i.strip() for i in line.split(",") if i.strip()]
        if items:
            transactions.append(items)
    return transactions


def clean_transactions(transactions: list[list[str]]) -> list[list[str]]:
    """
    Normalize item names: strip whitespace, title-case, deduplicate per row.
    Remove completely empty transactions.
    """
    cleaned = []
    for txn in transactions:
        items = list(dict.fromkeys(
            item.strip().title() for item in txn if item.strip()
        ))
        if items:
            cleaned.append(items)
    return cleaned


def encode_transactions(transactions: list[list[str]]):
    """
    One-hot encode transactions using mlxtend TransactionEncoder.
    Returns (DataFrame, encoder).
    """
    te = TransactionEncoder()
    te_array = te.fit(transactions).transform(transactions)
    df = pd.DataFrame(te_array, columns=te.columns_)
    return df, te


def get_dataset_stats(transactions: list[list[str]]) -> dict:
    """
    Compute summary statistics from a transaction list.
    """
    if not transactions:
        return {}

    all_items = [item for txn in transactions for item in txn]
    basket_sizes = [len(txn) for txn in transactions]
    freq = {}
    for item in all_items:
        freq[item] = freq.get(item, 0) + 1

    top_item = max(freq, key=freq.get) if freq else "N/A"

    return {
        "total_transactions": len(transactions),
        "unique_items":       len(freq),
        "total_items_sold":   len(all_items),
        "avg_basket_size":    round(float(np.mean(basket_sizes)), 2),
        "max_basket_size":    int(max(basket_sizes)),
        "min_basket_size":    int(min(basket_sizes)),
        "most_frequent_item": top_item,
        "top_item_count":     freq.get(top_item, 0),
        "item_frequencies":   dict(sorted(freq.items(), key=lambda x: -x[1])),
        "basket_distribution": {str(k): basket_sizes.count(k)
                                for k in sorted(set(basket_sizes))},
    }
