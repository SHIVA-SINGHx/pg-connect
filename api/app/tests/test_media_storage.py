import io
import uuid

import pytest
from botocore.exceptions import ClientError
from httpx import ASGITransport, AsyncClient
from PIL import Image

from app.core.config import Settings
from app.main import create_app
from app.services.media_storage import (
    InvalidListingImageError,
    R2UploadError,
    optimize_listing_image,
    upload_listing_images,
)


def make_png(size: tuple[int, int] = (2400, 1600)) -> bytes:
    image = Image.new("RGB", size, color=(30, 120, 200))
    data = io.BytesIO()
    image.save(data, format="PNG")
    return data.getvalue()


def test_listing_image_is_resized_and_converted_to_webp():
    original = make_png()

    optimized = optimize_listing_image(original)

    with Image.open(io.BytesIO(optimized)) as image:
        assert image.format == "WEBP"
        assert image.size == (1920, 1280)
    assert len(optimized) < len(original)


def test_rejects_non_image_upload():
    with pytest.raises(InvalidListingImageError):
        optimize_listing_image(b"not an image")


def test_strips_exif_metadata():
    image = Image.new("RGB", (32, 32), color=(30, 120, 200))
    exif = Image.Exif()
    exif[270] = "private metadata"
    original = io.BytesIO()
    image.save(original, format="JPEG", exif=exif)

    optimized = optimize_listing_image(original.getvalue())

    with Image.open(io.BytesIO(optimized)) as result:
        assert not result.getexif()


@pytest.mark.asyncio
async def test_listing_image_upload_requires_owner_authentication():
    app = create_app()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/v1/owner/media/images",
            files=[("files", ("photo.png", b"not an image", "image/png"))],
        )

    assert response.status_code == 401


def test_r2_upload_stores_only_optimized_webp(monkeypatch):
    class FakeR2Client:
        def __init__(self):
            self.uploads = []

        def put_object(self, **kwargs):
            self.uploads.append(kwargs)

    fake_client = FakeR2Client()
    monkeypatch.setattr(
        "app.services.media_storage.boto3.client",
        lambda *_args, **_kwargs: fake_client,
    )
    settings = Settings(
        r2_account_id="a" * 32,
        r2_access_key_id="test-access-key",
        r2_secret_access_key="test-secret-key",
        r2_bucket_name="listing-images",
        r2_public_url="https://images.example.test",
    )

    uploaded = upload_listing_images([make_png()], uuid.uuid4(), settings)

    assert len(uploaded) == 1
    assert uploaded[0].storage_path.startswith("https://images.example.test/pg-listings/")
    assert uploaded[0].storage_path.endswith(".webp")
    assert fake_client.uploads[0]["ContentType"] == "image/webp"
    assert fake_client.uploads[0]["CacheControl"] == "public, max-age=31536000, immutable"
    with Image.open(io.BytesIO(fake_client.uploads[0]["Body"])) as image:
        assert image.format == "WEBP"


def test_r2_upload_cleans_up_partial_batch(monkeypatch):
    class FakeR2Client:
        def __init__(self):
            self.upload_count = 0
            self.deleted = None

        def put_object(self, **_kwargs):
            self.upload_count += 1
            if self.upload_count == 2:
                raise ClientError(
                    {"Error": {"Code": "AccessDenied", "Message": "Upload rejected"}},
                    "PutObject",
                )

        def delete_objects(self, **kwargs):
            self.deleted = kwargs["Delete"]["Objects"]
            return {}

    fake_client = FakeR2Client()
    monkeypatch.setattr(
        "app.services.media_storage.boto3.client",
        lambda *_args, **_kwargs: fake_client,
    )
    settings = Settings(
        r2_account_id="a" * 32,
        r2_access_key_id="test-access-key",
        r2_secret_access_key="test-secret-key",
        r2_bucket_name="listing-images",
        r2_public_url="https://images.example.test",
    )

    with pytest.raises(R2UploadError):
        upload_listing_images([make_png(), make_png()], uuid.uuid4(), settings)

    assert len(fake_client.deleted) == 1
