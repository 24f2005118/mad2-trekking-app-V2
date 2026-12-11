from flask import Flask, request, make_response
import redis
from config import Config
from models import db
from extensions import cache
from flask_jwt_extended import JWTManager

jwt = JWTManager()


def add_cors_headers(response):
    response.headers['Access-Control-Allow-Origin']  = '*'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS'
    return response


def handle_options_requests():
    if request.method == 'OPTIONS':
        response = make_response()
        response.headers['Access-Control-Allow-Origin']  = '*'
        response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
        response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS'
        return response


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    db.init_app(app)
    jwt.init_app(app)

    try:
        r = redis.from_url(app.config["CACHE_REDIS_URL"], socket_connect_timeout=1)
        r.ping()
    except Exception:
        print("Redis not reachable - falling back to SimpleCache")
        app.config["CACHE_TYPE"] = "SimpleCache"

    cache.init_app(app)
    app.before_request(handle_options_requests)
    app.after_request(add_cors_headers)

    from routes.auth_routes    import auth_bp
    from routes.admin_routes   import admin_bp
    from routes.staff_routes   import staff_bp
    from routes.trekker_routes import trekker_bp
    from routes.export_routes  import export_bp
    app.register_blueprint(auth_bp,    url_prefix='/api')
    app.register_blueprint(admin_bp,   url_prefix='/api/admin')
    app.register_blueprint(staff_bp,   url_prefix='/api/staff')
    app.register_blueprint(trekker_bp, url_prefix='/api/trekker')
    app.register_blueprint(export_bp,  url_prefix='/api')

    with app.app_context():
        db.create_all()

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(debug=True)
