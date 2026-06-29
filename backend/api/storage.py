"""S3-compatible object storage helper.

Prefers MinIO when MINIO_* env vars are configured; otherwise falls back to
the local filesystem under MEDIA_ROOT so development works without MinIO.
"""
import os
import logging
from django.conf import settings

logger = logging.getLogger(__name__)

_client = None
_client_failed = False


def is_minio_configured():
    return bool(
        getattr(settings, "MINIO_ENDPOINT", "")
        and getattr(settings, "MINIO_ACCESS_KEY", "")
        and getattr(settings, "MINIO_SECRET_KEY", "")
    )


def _get_client():
    """Return a cached boto3 S3 client for MinIO, or None on failure."""
    global _client, _client_failed
    if _client is not None or _client_failed:
        return _client
    if not is_minio_configured():
        _client_failed = True
        return None
    try:
        import boto3

        secure = str(getattr(settings, "MINIO_SECURE", "false")).lower() in ("1", "true", "yes")
        endpoint = settings.MINIO_ENDPOINT
        if not endpoint.startswith("http"):
            endpoint = ("https://" if secure else "http://") + endpoint
        _client = boto3.client(
            "s3",
            endpoint_url=endpoint,
            aws_access_key_id=settings.MINIO_ACCESS_KEY,
            aws_secret_access_key=settings.MINIO_SECRET_KEY,
            region_name="us-east-1",
        )
        # Ensure bucket exists.
        bucket = settings.MINIO_BUCKET
        existing = [b["Name"] for b in _client.list_buckets().get("Buckets", [])]
        if bucket not in existing:
            _client.create_bucket(Bucket=bucket)
    except Exception as exc:  # pragma: no cover - defensive
        logger.warning("MinIO init failed, falling back to local storage: %s", exc)
        _client_failed = True
        _client = None
    return _client


def _local_path(key):
    path = os.path.join(settings.MEDIA_ROOT, key)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    return path


def put_object(key, fileobj, content_type="application/octet-stream"):
    """Store file bytes under `key`. Returns the storage backend used."""
    client = _get_client()
    if client is not None:
        fileobj.seek(0)
        client.upload_fileobj(
            fileobj,
            settings.MINIO_BUCKET,
            key,
            ExtraArgs={"ContentType": content_type},
        )
        return "minio"
    # Local fallback
    fileobj.seek(0)
    with open(_local_path(key), "wb") as fh:
        fh.write(fileobj.read())
    return "local"


def get_presigned_url(key, expires=3600):
    """Return a URL to download `key` (presigned for MinIO, /media/ for local)."""
    client = _get_client()
    if client is not None:
        return client.generate_presigned_url(
            "get_object",
            Params={"Bucket": settings.MINIO_BUCKET, "Key": key},
            ExpiresIn=expires,
        )
    return settings.MEDIA_URL.rstrip("/") + "/" + key


def delete_object(key):
    client = _get_client()
    if client is not None:
        try:
            client.delete_object(Bucket=settings.MINIO_BUCKET, Key=key)
        except Exception as exc:  # pragma: no cover
            logger.warning("MinIO delete failed for %s: %s", key, exc)
        return
    path = os.path.join(settings.MEDIA_ROOT, key)
    if os.path.exists(path):
        os.remove(path)
