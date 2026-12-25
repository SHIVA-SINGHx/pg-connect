"""Cloudflare R2 storage and optimization for listing images."""

import io
import uuid
import warnings
from dataclasses import dataclass
from urllib.parse import quote, urlsplit

import boto3
import structlog
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError
from PIL import Image, ImageOps, UnidentifiedImageError

from app.core.config import Settings, get_settings

logger = structlog.get_logger()

MAX_LISTING_IMAGE_COUNT = 8
MAX_LISTING_IMAGE_BYTES = 10 * 1024 * 1024
MAX_LISTING_IMAGE_BATCH_BYTES = 30 * 1024 * 1024
MAX_LISTING_IMAGE_PIXELS = 30_000_000
MAX_LISTING_IMAGE_DIMENSIONS = (1920, 1440)
SUPPORTED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP"}


class InvalidListingImageError(ValueError):
    """Raised when an uploaded file is not a supported safe image."""


class R2NotConfiguredError(RuntimeError):
    """Raised when required Cloudflare R2 settings are missing or invalid."""


class R2UploadError(RuntimeError):
    """Raised when Cloudflare R2 rejects an image upload."""


@dataclass(frozen=True)
class UploadedListingImage:
    storage_path: str
    size_bytes: int


def optimize_listing_image(image_data: bytes) -> bytes:
    """Validate an image and return a resized, metadata-free WebP version."""
    if not image_data or len(image_data) > MAX_LISTING_IMAGE_BYTES:
        raise InvalidListingImageError("Image must be non-empty and no larger than 10 MB.")

    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(image_data)) as source:
                if source.format not in SUPPORTED_IMAGE_FORMATS:
                    raise InvalidListingImageError("Use a JPEG, PNG, or WebP image.")
                if getattr(source, "is_animated", False) or getattr(source, "n_frames", 1) > 1:
                    raise InvalidListingImageError("Animated images are not supported.")
                if source.width * source.height > MAX_LISTING_IMAGE_PIXELS:
                    raise InvalidListingImageError("Image dimensions are too large.")
                source.verify()

            with Image.open(io.BytesIO(image_data)) as source:
                source.load()
                image = ImageOps.exif_transpose(source)
                has_transparency = image.mode in {"RGBA", "LA"} or "transparency" in image.info
                image = image.convert("RGBA" if has_transparency else "RGB")
                image.thumbnail(MAX_LISTING_IMAGE_DIMENSIONS, Image.Resampling.LANCZOS)

                optimized = io.BytesIO()
                image.save(optimized, format="WEBP", quality=82, method=6, exif=b"")
                return optimized.getvalue()
    except InvalidListingImageError:
        raise
    except (
        Image.DecompressionBombError,
        Image.DecompressionBombWarning,
        UnidentifiedImageError,
        OSError,
        ValueError,
    ) as exc:
        raise InvalidListingImageError("The uploaded file is not a valid supported image.") from exc


def _validate_settings(settings: Settings) -> tuple[str, str]:
    required = (
        settings.r2_account_id,
        settings.r2_access_key_id,
        settings.r2_secret_access_key,
        settings.r2_bucket_name,
        settings.r2_public_url,
    )
    if not all(value.strip() for value in required):
        raise R2NotConfiguredError("Cloudflare R2 settings are incomplete.")

    public_url = urlsplit(settings.r2_public_url)
    if public_url.scheme != "https" or not public_url.netloc or public_url.query or public_url.fragment:
        raise R2NotConfiguredError("R2_PUBLIC_URL must be an HTTPS public bucket URL.")

    endpoint_url = f"https://{settings.r2_account_id}.r2.cloudflarestorage.com"
    return endpoint_url, settings.r2_public_url.rstrip("/")


def upload_listing_images(
    image_data: list[bytes],
    owner_id: uuid.UUID,
    settings: Settings | None = None,
) -> list[UploadedListingImage]:
    """Optimize and upload a batch of owner images, cleaning up partial uploads on failure."""
    if not image_data:
        return []
    if len(image_data) > MAX_LISTING_IMAGE_COUNT:
        raise InvalidListingImageError("Upload no more than 8 images at a time.")

    optimized_images = [optimize_listing_image(data) for data in image_data]
    storage_settings = settings or get_settings()
    endpoint_url, public_url = _validate_settings(storage_settings)
    uploaded_keys: list[str] = []
    client = None

    try:
        client = boto3.client(
            "s3",
            endpoint_url=endpoint_url,
            aws_access_key_id=storage_settings.r2_access_key_id,
            aws_secret_access_key=storage_settings.r2_secret_access_key,
            region_name="auto",
            config=Config(
                signature_version="s3v4",
                connect_timeout=5,
                read_timeout=20,
                retries={"max_attempts": 2},
            ),
        )

        uploaded_images = []
        for image in optimized_images:
            key = f"pg-listings/{owner_id}/{uuid.uuid4().hex}.webp"
            client.put_object(
                Bucket=storage_settings.r2_bucket_name,
                Key=key,
                Body=image,
                ContentType="image/webp",
                CacheControl="public, max-age=31536000, immutable",
            )
            uploaded_keys.append(key)
            uploaded_images.append(
                UploadedListingImage(
                    storage_path=f"{public_url}/{quote(key, safe='/')}",
                    size_bytes=len(image),
                )
            )
        return uploaded_images
    except (BotoCoreError, ClientError) as exc:
        if client is not None and uploaded_keys:
            try:
                response = client.delete_objects(
                    Bucket=storage_settings.r2_bucket_name,
                    Delete={"Objects": [{"Key": key} for key in uploaded_keys], "Quiet": True},
                )
                if response.get("Errors"):
                    logger.error("r2_upload_cleanup_failed", failed_objects=len(response["Errors"]))
            except (BotoCoreError, ClientError) as cleanup_error:
                logger.error(
                    "r2_upload_cleanup_failed",
                    error_type=type(cleanup_error).__name__,
                )

        logger.error("r2_image_upload_failed", error_type=type(exc).__name__)
        raise R2UploadError("Cloudflare R2 image upload failed.") from exc
