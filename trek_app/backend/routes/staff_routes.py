from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity
from models import db, Trek, Booking
from helpers import role_required, is_valid_status_transition, clear_trek_cache

staff_bp = Blueprint("staff", __name__)


def get_assigned_trek(trek_id):
    current_user_id = int(get_jwt_identity())
    trek = db.session.get(Trek, trek_id)

    if trek is None:
        return None, (jsonify({"error": "Trek not found"}), 404)

    if trek.assigned_staff_id != current_user_id:
        return None, (jsonify({"error": "Access denied. This trek is not assigned to you."}), 403)

    return trek, None


def get_registered_count(trek_id):
    return Booking.query.filter(
        Booking.trek_id == trek_id,
        Booking.booking_status != "Cancelled"
    ).count()


@staff_bp.route("/treks", methods=["GET"])
@role_required("staff")
def get_my_treks():
    current_user_id = int(get_jwt_identity())
    treks = Trek.query.filter_by(assigned_staff_id=current_user_id).order_by(Trek.start_date.asc()).all()

    result = []
    for trek in treks:
        result.append({
            "id":               trek.id,
            "name":             trek.name,
            "location":         trek.location,
            "difficulty":       trek.difficulty,
            "duration_days":    trek.duration_days,
            "start_date":       trek.start_date.isoformat(),
            "total_slots":      trek.total_slots,
            "available_slots":  trek.available_slots,
            "status":           trek.status,
            "price":            trek.price,
            "registered_count": get_registered_count(trek.id)
        })

    return jsonify(result), 200


@staff_bp.route("/treks/<int:trek_id>/slots", methods=["PUT"])
@role_required("staff")
def update_slots(trek_id):
    trek, error_response = get_assigned_trek(trek_id)
    if error_response:
        return error_response

    data = request.get_json()
    if not data or "available_slots" not in data:
        return jsonify({"error": "available_slots is required"}), 400

    try:
        new_slots = int(data["available_slots"])
    except (ValueError, TypeError):
        return jsonify({"error": "available_slots must be a whole number"}), 400

    if new_slots < 0:
        return jsonify({"error": "available_slots cannot be negative"}), 400

    if new_slots > trek.total_slots:
        return jsonify({"error": f"Available slots cannot exceed total slots ({trek.total_slots})"}), 400

    booked_count = get_registered_count(trek.id)
    if new_slots < booked_count:
        return jsonify({"error": f"Available slots cannot be less than booked users ({booked_count})"}), 400

    trek.available_slots = new_slots
    db.session.commit()
    clear_trek_cache()

    return jsonify({
        "message": "Available slots updated successfully",
        "available_slots": trek.available_slots
    }), 200


@staff_bp.route("/treks/<int:trek_id>/open-close", methods=["PUT"])
@role_required("staff")
def open_or_close_trek(trek_id):
    trek, error_response = get_assigned_trek(trek_id)
    if error_response:
        return error_response

    data = request.get_json()
    if not data:
        return jsonify({"error": "Request body must be JSON"}), 400

    new_status = data.get("status", "").strip()
    if new_status not in ["Open", "Closed"]:
        return jsonify({"error": "Status must be 'Open' or 'Closed'"}), 400

    if not is_valid_status_transition(trek.status, new_status):
        return jsonify({"error": f"Invalid status transition from '{trek.status}' to '{new_status}'"}), 400

    trek.status = new_status
    db.session.commit()
    clear_trek_cache()

    return jsonify({
        "message": f"Trek status updated to {new_status}",
        "status": trek.status
    }), 200


@staff_bp.route("/treks/<int:trek_id>/progress", methods=["PUT"])
@role_required("staff")
def update_trek_progress(trek_id):
    trek, error_response = get_assigned_trek(trek_id)
    if error_response:
        return error_response

    data = request.get_json()
    if not data:
        return jsonify({"error": "Request body must be JSON"}), 400

    new_status = data.get("status", "").strip()
    if new_status not in ["Started", "Ongoing", "Completed"]:
        return jsonify({"error": "Status must be 'Started', 'Ongoing', or 'Completed'"}), 400

    if not is_valid_status_transition(trek.status, new_status):
        return jsonify({"error": f"Invalid status transition from '{trek.status}' to '{new_status}'"}), 400

    trek.status = new_status

    if new_status == "Completed":
        booked_entries = Booking.query.filter_by(trek_id=trek.id, booking_status="Booked").all()
        for booking in booked_entries:
            booking.booking_status = "Completed"

    db.session.commit()
    clear_trek_cache()

    return jsonify({
        "message": f"Trek marked as {new_status}",
        "status": trek.status
    }), 200


@staff_bp.route("/treks/<int:trek_id>/participants", methods=["GET"])
@role_required("staff")
def get_participants(trek_id):
    trek, error_response = get_assigned_trek(trek_id)
    if error_response:
        return error_response

    bookings = Booking.query.filter_by(trek_id=trek.id).order_by(Booking.id.asc()).all()

    participants = []
    for booking in bookings:
        trekker = booking.trekker
        participants.append({
            "booking_id":     booking.id,
            "user_id":        booking.user_id,
            "name":           trekker.name  if trekker else "Unknown",
            "email":          trekker.email if trekker else "",
            "phone":          trekker.phone if trekker and trekker.phone else "-",
            "booking_date":   booking.booking_date.isoformat(),
            "booking_status": booking.booking_status,
            "payment_status": booking.payment_status
        })

    return jsonify(participants), 200
