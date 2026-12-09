# tasks/jobs.py
# Contains all Celery background tasks:
#   1. send_daily_reminders      - emails trekkers whose trek starts within 2 days
#   2. send_monthly_admin_report - emails an HTML summary report to all admins
#   3. export_trekker_history_csv - writes a trekker's booking history to CSV

import os
import csv
import smtplib
from datetime import date, datetime, timedelta
from email.mime.text import MIMEText
from tasks.celery_app import celery
from config import Config


def get_flask_app():
    """Creates a Flask app instance so tasks can use SQLAlchemy inside app_context()."""
    from app import create_app
    return create_app()


def send_email(to_email, subject, body, is_html=False):
    """
    Sends an email using SMTP to MailHog (localhost:1025).
    If MailHog is not running, falls back to printing the email in the console.
    """
    subtype = "html" if is_html else "plain"
    msg = MIMEText(body, subtype)
    msg["Subject"] = subject
    msg["From"] = Config.MAIL_SENDER
    msg["To"] = to_email

    try:
        server = smtplib.SMTP(Config.MAIL_SERVER, Config.MAIL_PORT, timeout=5)
        server.sendmail(Config.MAIL_SENDER, [to_email], msg.as_string())
        server.quit()
        print(f"[EMAIL SENT via MailHog] To: {to_email} | Subject: {subject}")
    except Exception as err:
        print(f"[EMAIL FALLBACK - Console] Could not reach SMTP ({err})")
        print(f"  To     : {to_email}")
        print(f"  Subject: {subject}")
        print(f"  Body   :\n{body}\n")


@celery.task
def send_daily_reminders():
    """
    Daily scheduled job:
    Finds all treks starting within the next 2 days (today through today + 2 days)
    and sends a reminder email to every trekker with an active 'Booked' booking.
    """
    from models import Trek, Booking

    flask_app = get_flask_app()
    with flask_app.app_context():
        today = date.today()
        two_days_later = today + timedelta(days=2)

        upcoming_treks = Trek.query.filter(
            Trek.start_date >= today,
            Trek.start_date <= two_days_later,
            Trek.status.notin_(["Completed", "Cancelled"])
        ).all()

        reminders_sent = 0
        for trek in upcoming_treks:
            bookings = Booking.query.filter_by(trek_id=trek.id, booking_status="Booked").all()
            for booking in bookings:
                trekker = booking.trekker
                if not trekker:
                    continue

                subject = f"Reminder: Your trek '{trek.name}' starts on {trek.start_date}"
                body = (
                    f"Hi {trekker.name},\n\n"
                    f"This is a friendly reminder that your upcoming trek '{trek.name}' "
                    f"at {trek.location} starts on {trek.start_date}.\n"
                    f"Duration: {trek.duration_days} day(s) | Difficulty: {trek.difficulty}\n\n"
                    f"Please be prepared and arrive on time.\n"
                    f"- Trek App Team"
                )
                send_email(trekker.email, subject, body, is_html=False)
                reminders_sent = reminders_sent + 1

        return f"Sent {reminders_sent} reminder(s)."


@celery.task
def send_monthly_admin_report():
    """
    Monthly scheduled job:
    Builds an HTML report with treks conducted, total participants, and popular treks,
    and emails it to every admin user.
    """
    from models import User, Trek, Booking

    flask_app = get_flask_app()
    with flask_app.app_context():
        treks_conducted = Trek.query.filter_by(status="Completed").count()
        total_treks = Trek.query.count()
        total_participants = Booking.query.filter(Booking.booking_status != "Cancelled").count()

        # Find top 5 popular treks by non-cancelled booking count
        all_treks = Trek.query.all()
        trek_counts = []
        for trek in all_treks:
            count = Booking.query.filter(
                Booking.trek_id == trek.id,
                Booking.booking_status != "Cancelled"
            ).count()
            trek_counts.append({"name": trek.name, "location": trek.location, "count": count})

        trek_counts.sort(key=lambda item: item["count"], reverse=True)
        popular_treks = trek_counts[:5]

        rows_html = ""
        for item in popular_treks:
            rows_html += f"<tr><td>{item['name']}</td><td>{item['location']}</td><td>{item['count']}</td></tr>"
        if not rows_html:
            rows_html = "<tr><td colspan='3'>No treks recorded yet.</td></tr>"

        html_body = f"""
        <html>
        <body style="font-family: Arial, sans-serif;">
            <h2>Monthly Trekking Activity Report</h2>
            <p><strong>Generated on:</strong> {date.today().isoformat()}</p>
            <ul>
                <li><strong>Total Treks Conducted (Completed):</strong> {treks_conducted}</li>
                <li><strong>Total Treks in System:</strong> {total_treks}</li>
                <li><strong>Total Active/Completed Participants:</strong> {total_participants}</li>
            </ul>
            <h3>Popular Treks</h3>
            <table border="1" cellpadding="6" cellspacing="0">
                <thead>
                    <tr><th>Trek Name</th><th>Location</th><th>Participants</th></tr>
                </thead>
                <tbody>
                    {rows_html}
                </tbody>
            </table>
        </body>
        </html>
        """

        admins = User.query.filter_by(role="admin", is_active=True).all()
        for admin in admins:
            send_email(
                admin.email,
                f"Monthly Trekking Report - {date.today().strftime('%B %Y')}",
                html_body,
                is_html=True
            )

        return f"Monthly report sent to {len(admins)} admin(s)."


@celery.task
def export_trekker_history_csv(user_id):
    """
    User-triggered background job:
    Exports all bookings for the given user_id to a CSV file in backend/exports/
    and creates a Notification row when finished.
    """
    from models import db, Booking, Notification

    flask_app = get_flask_app()
    with flask_app.app_context():
        exports_dir = os.path.join(Config.BASE_DIR if hasattr(Config, "BASE_DIR") else os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "exports")
        os.makedirs(exports_dir, exist_ok=True)

        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"trek_history_user_{user_id}_{timestamp}.csv"
        filepath = os.path.join(exports_dir, filename)

        bookings = Booking.query.filter_by(user_id=user_id).order_by(Booking.id.desc()).all()

        with open(filepath, mode="w", newline="", encoding="utf-8") as csv_file:
            writer = csv.writer(csv_file)
            writer.writerow([
                "Booking ID", "Trek Name", "Location", "Difficulty",
                "Start Date", "Duration (Days)", "Price", "Trek Status",
                "Booking Date", "Booking Status", "Payment Status"
            ])

            for booking in bookings:
                trek = booking.trek
                writer.writerow([
                    booking.id,
                    trek.name if trek else "Unknown",
                    trek.location if trek else "",
                    trek.difficulty if trek else "",
                    trek.start_date.isoformat() if trek else "",
                    trek.duration_days if trek else 0,
                    trek.price if trek else 0,
                    trek.status if trek else "Unknown",
                    booking.booking_date.isoformat(),
                    booking.booking_status,
                    booking.payment_status
                ])

        notification = Notification(
            user_id    = user_id,
            message    = f"Your CSV export ({filename}) is ready to download.",
            is_read    = False,
            created_at = datetime.now()
        )
        db.session.add(notification)
        db.session.commit()

        return {
            "filename": filename,
            "message": f"Exported {len(bookings)} record(s) to {filename}."
        }
