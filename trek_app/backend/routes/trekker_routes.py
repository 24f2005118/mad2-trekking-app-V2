from datetime import date
from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity
from models import db, User, Trek, Booking
from helpers import role_required, clear_trek_cache
from extensions import cache

trekker_bp = Blueprint("trekker", __name__)


@trekker_bp.route("/profile", methods=["GET"])
@role_required("trekker")
def get_profile():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    return jsonify({
        "id":    user.id,
        "name":  user.name,
        "email": user.email,
        "phone": user.phone or "",
        "role":  user.role
    }), 200


@trekker_bp.route("/profile", methods=["PUT"])
@role_required("trekker")
def update_profile():
    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    data = request.get_json()
    if not data:
        return jsonify({"error": "Request body must be JSON"}), 400

    name  = data.get("name", "").strip()
    phone = data.get("phone", "").strip()

    if not name:
        return jsonify({"error": "Name is required"}), 400

    user.name  = name
    user.phone = phone if phone else None
    db.session.commit()

    return jsonify({
        "message": "Profile updated successfully",
        "name":    user.name,
        "phone":   user.phone or ""
    }), 200


@trekker_bp.route("/treks", methods=["GET"])
@role_required("trekker")
def get_open_treks():
    """Returns open treks matching optional filters, cached for 60 seconds per filter combination."""
    difficulty = request.args.get("difficulty", "").strip()
    location   = request.args.get("location", "").strip()
    duration   = request.args.get("duration", "").strip()
    search     = request.args.get("search", "").strip()
    if not search:
        search = request.args.get("q", "").strip()

    # Include all filter params in the cache key so filtered results never mix with
    # unfiltered results. Open treks are identical for every trekker.
    cache_key = f"open_treks:{difficulty}:{location}:{duration}:{search}"
    cached_data = cache.get(cache_key)
    if cached_data is not None:
        print(f"CACHE HIT: {cache_key}")
        return jsonify(cached_data), 200

    print(f"CACHE MISS: {cache_key}")
    query = Trek.query.filter_by(status="Open")

    if difficulty:
        if difficulty not in ["Easy", "Moderate", "Hard"]:
            return jsonify({"error": "Difficulty must be Easy, Moderate, or Hard"}), 400
        query = query.filter(Trek.difficulty == difficulty)

    if location:
        query = query.filter(Trek.location.ilike(f"%{location}%"))

    if duration:
        try:
            max_days = int(duration)
        except ValueError:
            return jsonify({"error": "Duration must be a number of days"}), 400
        if max_days < 1:
            return jsonify({"error": "Duration must be at least 1 day"}), 400
        query = query.filter(Trek.duration_days <= max_days)

    if search:
        query = query.filter(
            (Trek.name.ilike(f"%{search}%")) | (Trek.location.ilike(f"%{search}%"))
        )

    treks = query.order_by(Trek.start_date.asc()).all()

    result = []
    for trek in treks:
        result.append({
            "id":              trek.id,
            "name":            trek.name,
            "location":        trek.location,
            "difficulty":      trek.difficulty,
            "duration_days":   trek.duration_days,
            "start_date":      trek.start_date.isoformat(),
            "total_slots":     trek.total_slots,
            "available_slots": trek.available_slots,
            "status":          trek.status,
            "price":           trek.price,
            "description":     trek.description
        })

    cache.set(cache_key, result, timeout=60)
    return jsonify(result), 200


@trekker_bp.route("/treks/<int:trek_id>/book", methods=["POST"])
@role_required("trekker")
def book_trek(trek_id):
    user_id = int(get_jwt_identity())
    trek = db.session.get(Trek, trek_id)

    if trek is None:
        return jsonify({"error": "Trek not found"}), 404

    if trek.status != "Open":
        return jsonify({"error": "This trek is not open for booking"}), 400

    if trek.available_slots <= 0:
        return jsonify({"error": "No available slots left for this trek"}), 400

    existing_booking = Booking.query.filter_by(user_id=user_id, trek_id=trek_id).first()

    if existing_booking:
        if existing_booking.booking_status != "Cancelled":
            return jsonify({"error": "You have already booked this trek"}), 409

        existing_booking.booking_status = "Booked"
        existing_booking.booking_date   = date.today()
        existing_booking.payment_status = "Pending"
        booking_id = existing_booking.id
    else:
        new_booking = Booking(
            user_id        = user_id,
            trek_id        = trek_id,
            booking_date   = date.today(),
            booking_status = "Booked",
            payment_status = "Pending"
        )
        db.session.add(new_booking)
        db.session.flush()
        booking_id = new_booking.id

    trek.available_slots = trek.available_slots - 1
    db.session.commit()
    clear_trek_cache()

    return jsonify({
        "message":         "Trek booked successfully",
        "booking_id":      booking_id,
        "available_slots": trek.available_slots
    }), 201


@trekker_bp.route("/bookings", methods=["GET"])
@role_required("trekker")
def get_my_bookings():
    user_id = int(get_jwt_identity())
    bookings = Booking.query.filter_by(user_id=user_id).order_by(Booking.id.desc()).all()

    result = []
    for booking in bookings:
        trek = booking.trek
        result.append({
            "id":             booking.id,
            "trek_id":        booking.trek_id,
            "trek_name":      trek.name if trek else "Unknown",
            "location":       trek.location if trek else "",
            "difficulty":     trek.difficulty if trek else "",
            "start_date":     trek.start_date.isoformat() if trek else "",
            "duration_days":  trek.duration_days if trek else 0,
            "price":          trek.price if trek else 0,
            "trek_status":    trek.status if trek else "Unknown",
            "booking_date":   booking.booking_date.isoformat(),
            "booking_status": booking.booking_status,
            "payment_status": booking.payment_status
        })

    return jsonify(result), 200


@trekker_bp.route("/bookings/<int:booking_id>/cancel", methods=["PUT"])
@role_required("trekker")
def cancel_booking(booking_id):
    user_id = int(get_jwt_identity())
    booking = db.session.get(Booking, booking_id)

    if booking is None or booking.user_id != user_id:
        return jsonify({"error": "Booking not found"}), 404

    if booking.booking_status != "Booked":
        return jsonify({"error": "Only active bookings can be cancelled"}), 400

    trek = booking.trek
    if trek and trek.status in ["Started", "Ongoing", "Completed"]:
        return jsonify({"error": "Cannot cancel booking after the trek has started"}), 400

    booking.booking_status = "Cancelled"
    if trek:
        if trek.available_slots < trek.total_slots:
            trek.available_slots = trek.available_slots + 1

    db.session.commit()
    clear_trek_cache()

    return jsonify({
        "message":        "Booking cancelled successfully",
        "booking_status": booking.booking_status
    }), 200


@trekker_bp.route("/history", methods=["GET"])
@role_required("trekker")
def get_trekking_history():
    user_id = int(get_jwt_identity())
    status_filter = request.args.get("status", "").strip()

    query = Booking.query.filter_by(user_id=user_id)
    if status_filter:
        query = query.filter_by(booking_status=status_filter)

    bookings = query.order_by(Booking.id.desc()).all()

    result = []
    for booking in bookings:
        trek = booking.trek
        result.append({
            "id":             booking.id,
            "trek_id":        booking.trek_id,
            "trek_name":      trek.name if trek else "Unknown",
            "location":       trek.location if trek else "",
            "difficulty":     trek.difficulty if trek else "",
            "start_date":     trek.start_date.isoformat() if trek else "",
            "duration_days":  trek.duration_days if trek else 0,
            "price":          trek.price if trek else 0,
            "trek_status":    trek.status if trek else "Unknown",
            "booking_date":   booking.booking_date.isoformat(),
            "booking_status": booking.booking_status,
            "payment_status": booking.payment_status
        })

    return jsonify(result), 200
