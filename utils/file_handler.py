"""
utils/file_handler.py
=====================
File upload validation and safe path utilities.
"""
import os
import uuid
from werkzeug.utils import secure_filename
from config import Config


def allowed_file(filename: str) -> bool:
    """Return True if the file extension is in the allowed set."""
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower() in Config.ALLOWED_EXTENSIONS
    )


def save_upload(file_obj, folder: str = None) -> str:
    """
    Save an uploaded FileStorage object to disk with a unique name.
    Returns the absolute path to the saved file.
    """
    folder = folder or Config.UPLOAD_FOLDER
    os.makedirs(folder, exist_ok=True)

    ext      = file_obj.filename.rsplit(".", 1)[-1].lower()
    unique   = f"{uuid.uuid4().hex[:8]}_{secure_filename(file_obj.filename)}"
    filepath = os.path.join(folder, unique)
    file_obj.save(filepath)
    return filepath


def list_uploads(folder: str = None) -> list[dict]:
    """Return metadata for all files in the upload folder."""
    folder = folder or Config.UPLOAD_FOLDER
    files  = []
    if not os.path.isdir(folder):
        return files
    for fname in sorted(os.listdir(folder)):
        fpath = os.path.join(folder, fname)
        if os.path.isfile(fpath):
            files.append({
                "name":     fname,
                "path":     fpath,
                "size_kb":  round(os.path.getsize(fpath) / 1024, 1),
            })
    return files
