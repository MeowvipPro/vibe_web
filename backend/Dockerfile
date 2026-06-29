# syntax=docker/dockerfile:1
FROM python:3.11-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    DJANGO_SETTINGS_MODULE=config.settings \
    SQLITE_PATH=/app/data/db.sqlite3

WORKDIR /app

# Install dependencies first for better layer caching.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# App source.
COPY . .

# Persisted data (SQLite DB + local media fallback) live here.
RUN mkdir -p /app/media /app/data
VOLUME ["/app/media", "/app/data"]

EXPOSE 8000

# Apply migrations + seed demo prompts, then serve with gunicorn.
CMD ["sh", "-c", "python manage.py migrate --noinput && python manage.py seed_prompts && gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers 3 --timeout 120"]
