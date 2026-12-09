# tasks/celery_app.py
# Configures the Celery instance with Redis as both broker and result backend.
# Also defines the Celery Beat schedule for periodic daily and monthly jobs.

from celery import Celery
from celery.schedules import crontab
from config import Config

# Create the Celery application and point it to Redis
celery = Celery(
    "trek_app",
    broker=Config.CELERY_BROKER_URL,
    backend=Config.CELERY_RESULT_BACKEND,
    include=["tasks.jobs"]
)

# Use IST timezone for scheduled jobs
celery.conf.timezone = "Asia/Kolkata"

# Periodic tasks run automatically by Celery Beat
celery.conf.beat_schedule = {
    "daily-trek-reminders": {
        "task": "tasks.jobs.send_daily_reminders",
        "schedule": crontab(hour=8, minute=0),
    },
    "monthly-admin-report": {
        "task": "tasks.jobs.send_monthly_admin_report",
        "schedule": crontab(day_of_month=1, hour=9, minute=0),
    },
}
