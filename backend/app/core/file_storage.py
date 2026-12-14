from io import BytesIO
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile, status
from PIL import Image, UnidentifiedImageError
from PIL.Image import DecompressionBombError


MAX_IMAGE_SIZE = 10 * 1024 * 1024
MAX_IMAGE_PIXELS = 40_000_000
ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
}


def validate_image(upload: UploadFile) -> tuple[bytes, str]:
    if upload.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Only JPEG and PNG dental images are supported",
        )

    content = upload.file.read(MAX_IMAGE_SIZE + 1)
    if len(content) > MAX_IMAGE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image exceeds the 10 MB upload limit",
        )
    if not content:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Uploaded file is empty",
        )

    try:
        with Image.open(BytesIO(content)) as image:
            image.verify()
        with Image.open(BytesIO(content)) as image:
            expected_format = "JPEG" if upload.content_type == "image/jpeg" else "PNG"
            if image.format != expected_format:
                raise HTTPException(
                    status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                    detail="The image content does not match its declared file type",
                )
            if image.width * image.height > MAX_IMAGE_PIXELS:
                raise HTTPException(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    detail="Image dimensions exceed the supported limit",
                )
    except (UnidentifiedImageError, DecompressionBombError) as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="The file content is not a valid image",
        ) from exc

    extension = ALLOWED_IMAGE_TYPES[upload.content_type]
    return content, extension


def save_assessment_image(
    module: str,
    assessment_id: int,
    content: bytes,
    extension: str,
) -> str:
    root = Path(__file__).resolve().parents[2] / "uploads" / module
    root.mkdir(parents=True, exist_ok=True)
    filename = f"{assessment_id}_{uuid4().hex}{extension}"
    destination = root / filename
    destination.write_bytes(content)
    return str(destination.resolve())


def remove_saved_image(path: str | None) -> None:
    if path is None:
        return
    candidate = Path(path).resolve()
    root = (Path(__file__).resolve().parents[2] / "uploads").resolve()
    if candidate.is_relative_to(root) and candidate.is_file():
        candidate.unlink()
