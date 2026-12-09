# routes/export_routes.py
# Routes for triggering CSV export, checking background task status,
# downloading the generated CSV file, and reading user notifications.

import os
from flask import Blueprint, jsonify, send_from_directory
from flask_jwt_extended import get_jwt_identity
from celery.result import AsyncResult
from helpers import role_required
from models import Notification
from tasks.celery_app import celery
from tasks.jobs import export_trekker_history_csv

export_bp = Blueprint("export", __name__)

EXPORTS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "exports")


@export_bp.route("/export", methods=["POST"])
@role_required("trekker")
def start_export():
    """Starts the Celery CSV export job for the logged-in trekker and returns the task_id."""
    user_id = int(get_jwt_identity())
    task = export_trekker_history_csv.delay(user_id)

    return jsonify({
        "task_id": task.id,
        "message": "CSV export started"
    }), 202


@export_bp.route("/export/status/<string:task_id>", methods=["GET"])
@role_required("trekker")
def get_export_status(task_id):
    """Checks the current state of a Celery export task and returns the download URL when ready."""
    result = AsyncResult(task_id, app=celery)

    if result.state == "PENDING":
        return jsonify({"task_id": task_id, "state": "PENDING"}), 200

    if result.state == "SUCCESS":
        task_data = result.result or {}
        filename = task_data.get("filename", "")
        return jsonify({
            "task_id":      task_id,
            "state":        "SUCCESS",
            "filename":     filename,
            "download_url": f"/api/export/download/{filename}",
            "notification": task_data.get("message", "CSV export is ready to download.")
        }), 200

    if result.state == "FAILURE":
        return jsonify({
            "task_id": task_id,
            "state":   "FAILURE",
            "error":   str(result.info)
        }), 500

    return jsonify({"task_id": task_id, "state": result.state}), 200


@export_bp.route("/export/download/<string:filename>", methods=["GET"])
@role_required("trekker")
def download_export(filename):
    """Serves the generated CSV file if it belongs to the logged-in trekker."""
    user_id = int(get_jwt_identity())
    safe_name = os.path.basename(filename)
    expected_prefix = f"trek_history_user_{user_id}_"

    if not safe_name.startswith(expected_prefix) or not safe_name.endswith(".csv"):
        return jsonify({"error": "Access denied or invalid file name"}), 403

    filepath = os.path.join(EXPORTS_DIR, safe_name)
    if not os.path.exists(filepath):
        return jsonify({"error": "Export file not found"}), 404

    return send_from_directory(EXPORTS_DIR, safe_name, as_attachment=True)


@export_bp.route("/notifications", methods=["GET"])
@role_required("trekker")
def get_notifications():
    """Returns the latest notifications for the logged-in trekker."""
    user_id = int(get_jwt_identity())
    notes = Notification.query.filter_by(user_id=user_id).order_by(Notification.id.desc()).limit(10).all()

    result = []
    for n in notes:
        result.append({
            "id":         n.id,
            "message":    n.message,
            "is_read":    n.is_read,
            "created_at": n.created_at.isoformat()
        })

    return jsonify(result), 200
