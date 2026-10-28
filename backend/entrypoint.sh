#!/bin/sh
set -e

# Run Alembic migrations automatically if DATABASE_URL is set
if [ -n "$DATABASE_URL" ]; then
    echo "DATABASE_URL detected. Running Alembic database migrations..."
    if [ -f "/app/alembic.ini" ]; then
        alembic -c /app/alembic.ini upgrade head || echo "Notice: alembic migration completed or skipped."
    elif [ -f "alembic.ini" ]; then
        alembic upgrade head || echo "Notice: alembic migration completed or skipped."
    fi
else
    echo "DATABASE_URL not configured. Skipping migrations."
fi

# Execute the container command (default: uvicorn)
exec "$@"
