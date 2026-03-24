"""
api/routes.py
=============
All REST API endpoints for SmartCart Lite.
Registered as a Blueprint and mounted at /api in app.py.
"""
import io
import csv
import json
import os

from flask import Blueprint, request, jsonify, send_file, current_app, session

from utils.file_handler   import allowed_file, save_upload
from utils.eda            import compute_eda
from models.preprocessing import (load_transactions_from_csv,
                                   load_transactions_from_text,
                                   clean_transactions,
                                   get_dataset_stats)
from models.apriori_model  import run_apriori, get_recommendations
from config                import Config

api_bp = Blueprint("api", __name__, url_prefix="/api")

# ── in-memory store (per-server-process) ──────────────────────────────────────
_store: dict = {
    "transactions": [],
    "rules":        [],
    "itemsets":     [],
}


# ──────────────────────────────────────────────────────────────────────────────
# 1. Upload CSV
# ──────────────────────────────────────────────────────────────────────────────
@api_bp.route("/upload", methods=["POST"])
def upload_csv():
    if "file" not in request.files:
        return jsonify({"error": "No file part in request"}), 400

    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "No file selected"}), 400
    if not allowed_file(file.filename):
        return jsonify({"error": "Invalid file type. Only .csv and .txt allowed."}), 400

    try:
        path = save_upload(file, Config.UPLOAD_FOLDER)
        txns = load_transactions_from_csv(path)
        txns = clean_transactions(txns)
        _store["transactions"] = txns
        _store["rules"] = []
        _store["itemsets"] = []
        stats = get_dataset_stats(txns)
        return jsonify({"success": True, "stats": stats,
                        "preview": txns[:10],
                        "total":   len(txns)})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ──────────────────────────────────────────────────────────────────────────────
# 2. Manual text input
# ──────────────────────────────────────────────────────────────────────────────
@api_bp.route("/manual", methods=["POST"])
def manual_input():
    data = request.get_json(force=True)
    raw  = data.get("text", "").strip()
    if not raw:
        return jsonify({"error": "No transaction text provided"}), 400

    try:
        txns = load_transactions_from_text(raw)
        txns = clean_transactions(txns)
        if not txns:
            return jsonify({"error": "No valid transactions found"}), 400
        _store["transactions"] = txns
        _store["rules"] = []
        _store["itemsets"] = []
        stats = get_dataset_stats(txns)
        return jsonify({"success": True, "stats": stats,
                        "preview": txns[:10], "total": len(txns)})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ──────────────────────────────────────────────────────────────────────────────
# 3. Load sample data
# ──────────────────────────────────────────────────────────────────────────────
@api_bp.route("/sample", methods=["POST"])
def load_sample():
    sample_path = os.path.join(Config.UPLOAD_FOLDER, "sample.csv")
    txns = load_transactions_from_csv(sample_path)
    txns = clean_transactions(txns)
    _store["transactions"] = txns
    _store["rules"] = []
    _store["itemsets"] = []
    stats = get_dataset_stats(txns)
    return jsonify({"success": True, "stats": stats,
                    "preview": txns[:10], "total": len(txns)})


# ──────────────────────────────────────────────────────────────────────────────
# 4. EDA
# ──────────────────────────────────────────────────────────────────────────────
@api_bp.route("/eda", methods=["GET"])
def eda():
    txns = _store["transactions"]
    if not txns:
        return jsonify({"error": "No dataset loaded. Upload data first."}), 400
    try:
        result = compute_eda(txns, top_n=Config.TOP_N_ITEMS)
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ──────────────────────────────────────────────────────────────────────────────
# 5. Run Apriori
# ──────────────────────────────────────────────────────────────────────────────
@api_bp.route("/apriori", methods=["POST"])
def apriori_route():
    txns = _store["transactions"]
    if not txns:
        return jsonify({"error": "No dataset loaded."}), 400

    data       = request.get_json(force=True) or {}
    min_sup    = float(data.get("min_support",    Config.DEFAULT_MIN_SUPPORT))
    min_conf   = float(data.get("min_confidence", Config.DEFAULT_MIN_CONFIDENCE))
    min_lift   = float(data.get("min_lift",        Config.DEFAULT_MIN_LIFT))

    try:
        result = run_apriori(txns, min_sup, min_conf, min_lift)
        if "error" in result:
            return jsonify(result), 400
        _store["rules"]    = result["association_rules"]
        _store["itemsets"] = result["frequent_itemsets"]
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ──────────────────────────────────────────────────────────────────────────────
# 6. Recommendations
# ──────────────────────────────────────────────────────────────────────────────
@api_bp.route("/recommend", methods=["POST"])
def recommend():
    rules = _store["rules"]
    if not rules:
        return jsonify({"error": "Run Apriori analysis first."}), 400

    data = request.get_json(force=True)
    item = data.get("item", "").strip().title()
    if not item:
        return jsonify({"error": "No item specified"}), 400

    recs = get_recommendations(item, rules, top_n=10)
    return jsonify({"item": item, "recommendations": recs})


# ──────────────────────────────────────────────────────────────────────────────
# 7. Export rules CSV
# ──────────────────────────────────────────────────────────────────────────────
@api_bp.route("/export/rules", methods=["GET"])
def export_rules():
    rules = _store["rules"]
    if not rules:
        return jsonify({"error": "No rules to export."}), 400

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Antecedents", "Consequents",
                     "Support", "Confidence", "Lift", "Conviction"])
    for r in rules:
        writer.writerow([
            " + ".join(r["antecedents"]),
            " + ".join(r["consequents"]),
            r["support"], r["confidence"], r["lift"], r["conviction"],
        ])
    output.seek(0)
    return send_file(
        io.BytesIO(output.getvalue().encode()),
        mimetype="text/csv",
        as_attachment=True,
        download_name="association_rules.csv",
    )


# ──────────────────────────────────────────────────────────────────────────────
# 8. Export EDA summary CSV
# ──────────────────────────────────────────────────────────────────────────────
@api_bp.route("/export/eda", methods=["GET"])
def export_eda():
    txns = _store["transactions"]
    if not txns:
        return jsonify({"error": "No dataset loaded."}), 400

    from models.preprocessing import get_dataset_stats
    stats = get_dataset_stats(txns)
    freq  = stats.get("item_frequencies", {})

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Item", "Frequency", "Support"])
    for item, cnt in freq.items():
        writer.writerow([item, cnt, round(cnt / len(txns), 4)])
    output.seek(0)
    return send_file(
        io.BytesIO(output.getvalue().encode()),
        mimetype="text/csv",
        as_attachment=True,
        download_name="eda_summary.csv",
    )


# ──────────────────────────────────────────────────────────────────────────────
# 9. Status / items list
# ──────────────────────────────────────────────────────────────────────────────
@api_bp.route("/status", methods=["GET"])
def status():
    txns  = _store["transactions"]
    items = sorted({i for t in txns for i in t}) if txns else []
    return jsonify({
        "loaded":      bool(txns),
        "transactions": len(txns),
        "items":        items,
        "rules_ready":  bool(_store["rules"]),
    })
