from functools import wraps
from flask import jsonify
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
from models import User
from extensions import cache

ALLOWED_TREK_TRANSITIONS = {
    "Pending":   ["Approved"],
    "Approved":  ["Open"],
    "Open":      ["Closed"],
    "Closed":    ["Open", "Started", "Completed"],
    "Started":   ["Ongoing", "Completed"],
    "Ongoing":   ["Completed"],
    "Completed": []
}


def is_valid_status_transition(current_status, new_status):
    """Checks whether changing a trek's status from current_status to new_status is allowed."""
    if current_status == new_status:
        return True
    allowed = ALLOWED_TREK_TRANSITIONS.get(current_status, [])
    return new_status in allowed


def clear_trek_cache():
    """Deletes cached trek listings, admin trek list, and admin stats when data changes."""
    cache.delete("admin_treks")
    cache.delete("admin_stats")
    cache.clear()


def role_required(required_role):
    """Decorator that verifies JWT and checks that the active user has the required role."""
    def decorator(route_function):
        @wraps(route_function)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            user_id = int(get_jwt_identity())
            user = User.query.get(user_id)

            if user is None:
                return jsonify({"error": "User not found"}), 403

            if not user.is_active:
                return jsonify({"error": "Your account has been deactivated. Contact the admin."}), 403

            if user.role != required_role:
                return jsonify({"error": "Access denied. You do not have permission for this action."}), 403

            return route_function(*args, **kwargs)

        return wrapper
    return decorator
