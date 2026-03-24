"""
app.py — SmartCart Lite: Market Basket Analysis Dashboard
=========================================================
Entry point for the Flask application.

Run:
    pip install -r requirements.txt
    python app.py

Then open: http://localhost:5000
"""
import os
from flask import Flask, render_template, jsonify
from flask_cors import CORS

from config    import Config
from api.routes import api_bp


def create_app() -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)

    # ── Extensions ────────────────────────────────────────────
    CORS(app)

    # ── Ensure directories exist ──────────────────────────────
    for path in [Config.UPLOAD_FOLDER, Config.DATA_RAW,
                 Config.DATA_PROCESSED, Config.DATA_RESULTS]:
        os.makedirs(path, exist_ok=True)

    # ── Register API blueprint ────────────────────────────────
    app.register_blueprint(api_bp)

    # ── Page routes ───────────────────────────────────────────
    @app.route("/")
    def index():
        return render_template("index.html")

    @app.route("/upload")
    def upload_page():
        return render_template("upload.html")

    @app.route("/eda")
    def eda_page():
        return render_template("eda.html")

    @app.route("/rules")
    def rules_page():
        return render_template("rules.html")

    @app.route("/recommendations")
    def recommendations_page():
        return render_template("recommendations.html")

    # ── Global error handlers ─────────────────────────────────
    @app.errorhandler(413)
    def too_large(e):
        return jsonify({"error": "File too large. Max 16 MB."}), 413

    @app.errorhandler(404)
    def not_found(e):
        return render_template("index.html"), 404

    return app


app = create_app()

if __name__ == "__main__":
    app.run(debug=Config.DEBUG, host="0.0.0.0", port=5000)
