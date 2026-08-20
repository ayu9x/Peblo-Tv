"""
Peblo TV Mini — Storage abstraction.

Abstract base class with two implementations:
  - LocalStorage: saves to local disk (for development)
  - R2Storage: Cloudflare R2 via S3-compatible API (for production)

To switch from local disk to R2, change STORAGE_BACKEND=r2 in .env
and set the R2_* credentials. No code changes needed.
"""
import os
import aiofiles
from abc import ABC, abstractmethod
from typing import Optional
from app.config import settings


class StorageBackend(ABC):
    """
    Abstract storage interface.
    All storage operations go through this — swapping backends
    is a single env var change.
    """

    @abstractmethod
    async def put(self, key: str, data: bytes, content_type: str) -> str:
        """
        Store data at the given key.
        Returns the storage path/URL.
        """
        ...

    @abstractmethod
    async def get(self, key: str) -> Optional[bytes]:
        """Retrieve data for the given key. Returns None if not found."""
        ...

    @abstractmethod
    async def delete(self, key: str) -> None:
        """Delete the object at the given key."""
        ...

    @abstractmethod
    def get_url(self, key: str) -> str:
        """Get the public/internal URL for a stored object."""
        ...

    @abstractmethod
    async def exists(self, key: str) -> bool:
        """Check if an object exists at the given key."""
        ...


class LocalStorage(StorageBackend):
    """
    Local disk storage for development.
    Files are stored under STORAGE_PATH with subdirectories for organization.
    """

    def __init__(self, base_path: str):
        self.base_path = base_path
        os.makedirs(base_path, exist_ok=True)

    def _full_path(self, key: str) -> str:
        path = os.path.join(self.base_path, key)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        return path

    async def put(self, key: str, data: bytes, content_type: str) -> str:
        path = self._full_path(key)
        async with aiofiles.open(path, "wb") as f:
            await f.write(data)
        return key

    async def get(self, key: str) -> Optional[bytes]:
        path = self._full_path(key)
        if not os.path.exists(path):
            return None
        async with aiofiles.open(path, "rb") as f:
            return await f.read()

    async def delete(self, key: str) -> None:
        path = self._full_path(key)
        if os.path.exists(path):
            os.remove(path)

    def get_url(self, key: str) -> str:
        if key.startswith("http://") or key.startswith("https://"):
            return key
        return f"/storage/{key}"

    async def exists(self, key: str) -> bool:
        return os.path.exists(self._full_path(key))


class R2Storage(StorageBackend):
    """
    Cloudflare R2 storage (S3-compatible) for production.

    To use:
      1. Set STORAGE_BACKEND=r2 in .env
      2. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET
      3. That's it — same interface, different backend.

    Uses boto3's S3 client with Cloudflare's S3-compatible endpoint.
    """

    def __init__(self):
        import boto3
        self.bucket = settings.R2_BUCKET
        self.client = boto3.client(
            "s3",
            endpoint_url=settings.R2_ENDPOINT_URL or
                f"https://{settings.R2_ACCOUNT_ID}.r2.cloudflarestorage.com",
            aws_access_key_id=settings.R2_ACCESS_KEY_ID,
            aws_secret_access_key=settings.R2_SECRET_ACCESS_KEY,
            region_name="auto",
        )

    async def put(self, key: str, data: bytes, content_type: str) -> str:
        self.client.put_object(
            Bucket=self.bucket,
            Key=key,
            Body=data,
            ContentType=content_type,
        )
        return key

    async def get(self, key: str) -> Optional[bytes]:
        try:
            response = self.client.get_object(Bucket=self.bucket, Key=key)
            return response["Body"].read()
        except self.client.exceptions.NoSuchKey:
            return None

    async def delete(self, key: str) -> None:
        self.client.delete_object(Bucket=self.bucket, Key=key)

    def get_url(self, key: str) -> str:
        # In production, you'd use a custom domain or signed URL
        return f"https://{self.bucket}.r2.dev/{key}"

    async def exists(self, key: str) -> bool:
        try:
            self.client.head_object(Bucket=self.bucket, Key=key)
            return True
        except Exception:
            return False


def get_storage() -> StorageBackend:
    """
    Factory function that returns the configured storage backend.
    Controlled by STORAGE_BACKEND env var.
    """
    if settings.STORAGE_BACKEND == "r2":
        return R2Storage()
    else:
        return LocalStorage(settings.STORAGE_PATH)


# Singleton storage instance
storage = get_storage()
