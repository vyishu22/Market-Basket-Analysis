"""
config.py — Application configuration for SmartCart Lite
"""
import os

BASE_DIR = os.path.abspath(os.path.dirname(__file__))

class Config:
    # Flask
    SECRET_KEY = os.environ.get("SECRET_KEY", "smartcart-dev-secret-2024")
    DEBUG = os.environ.get("FLASK_DEBUG", "True") == "True"

    # File uploads
    UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
    DATA_RAW      = os.path.join(BASE_DIR, "data", "raw")
    DATA_PROCESSED= os.path.join(BASE_DIR, "data", "processed")
    DATA_RESULTS  = os.path.join(BASE_DIR, "data", "results")
    ALLOWED_EXTENSIONS = {"csv", "txt"}
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024   # 16 MB

    # Apriori defaults
    DEFAULT_MIN_SUPPORT    = 0.20
    DEFAULT_MIN_CONFIDENCE = 0.50
    DEFAULT_MIN_LIFT       = 1.0

    # EDA
    TOP_N_ITEMS = 15
