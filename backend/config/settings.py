import os
from pathlib import Path
from datetime import timedelta
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / '.env')

# Langfuse (self-hosted) — read from .env, never hardcode secrets.
LANGFUSE_PUBLIC_KEY = os.getenv('LANGFUSE_PUBLIC_KEY', '')
LANGFUSE_SECRET_KEY = os.getenv('LANGFUSE_SECRET_KEY', '')
LANGFUSE_BASE_URL = os.getenv('LANGFUSE_BASE_URL', '')

# MinIO / S3-compatible object storage — falls back to local MEDIA_ROOT if unset.
MINIO_ENDPOINT = os.getenv('MINIO_ENDPOINT', '')
MINIO_ACCESS_KEY = os.getenv('MINIO_ACCESS_KEY', '')
MINIO_SECRET_KEY = os.getenv('MINIO_SECRET_KEY', '')
MINIO_BUCKET = os.getenv('MINIO_BUCKET', 'ai-portal')
MINIO_SECURE = os.getenv('MINIO_SECURE', 'false')

# Local media (used when MinIO is not configured).
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

# Tickets — autonomous Claude agent execution (run by the run_ticket_worker
# management command). Runs only happen when ANTHROPIC_API_KEY is set; the
# board works fully without it (runs just fail with a clear message).
ANTHROPIC_API_KEY = os.getenv('ANTHROPIC_API_KEY', '')
# Repo the agent clones into a throwaway sandbox per run (defaults to this app).
TICKET_SANDBOX_REPO = os.getenv('TICKET_SANDBOX_REPO', str(BASE_DIR.parent))
# Where per-run sandbox clones are created (gitignored).
TICKET_SANDBOX_ROOT = os.getenv('TICKET_SANDBOX_ROOT', str(BASE_DIR / 'sandboxes'))
TICKET_AGENT_MODEL = os.getenv('TICKET_AGENT_MODEL', 'claude-sonnet-4-6')
TICKET_MAX_TURNS = int(os.getenv('TICKET_MAX_TURNS', '30'))
TICKET_RUN_TIMEOUT = int(os.getenv('TICKET_RUN_TIMEOUT', '1800'))

# Workflow execution engine (run by the run_workflow_worker management command).
# AI nodes call Claude only when ANTHROPIC_API_KEY is set; without it the run
# still completes and AI nodes are reported as "skipped".
WORKFLOW_AGENT_MODEL = os.getenv('WORKFLOW_AGENT_MODEL', 'claude-sonnet-4-5')
WORKFLOW_MAX_AI_TOKENS = int(os.getenv('WORKFLOW_MAX_AI_TOKENS', '1024'))
WORKFLOW_RUN_TIMEOUT = int(os.getenv('WORKFLOW_RUN_TIMEOUT', '600'))

# Allow large file uploads (50 MB in-memory threshold).
FILE_UPLOAD_MAX_MEMORY_SIZE = 50 * 1024 * 1024
DATA_UPLOAD_MAX_MEMORY_SIZE = 50 * 1024 * 1024

SECRET_KEY = 'django-insecure-ai-portal-demo-secret-key-change-in-production'

DEBUG = True

ALLOWED_HOSTS = ['*']

INSTALLED_APPS = [
    'django.contrib.contenttypes',
    'django.contrib.auth',
    'django.contrib.staticfiles',
    'rest_framework',
    'rest_framework_simplejwt',
    'corsheaders',
    'api',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.common.CommonMiddleware',
]

ROOT_URLCONF = 'config.urls'

# SQLite path is env-configurable so containers can point it at a mounted volume.
SQLITE_PATH = os.getenv('SQLITE_PATH', str(BASE_DIR / 'db.sqlite3'))

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': SQLITE_PATH,
        # Larger busy-timeout so the ticket worker + dev server can write
        # concurrently without "database is locked" errors.
        'OPTIONS': {'timeout': 20},
    }
}

CORS_ALLOWED_ORIGINS = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
]

CORS_ALLOW_ALL_ORIGINS = True

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.AllowAny',
    ),
}

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(hours=8),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
}

STATIC_URL = '/static/'
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'
