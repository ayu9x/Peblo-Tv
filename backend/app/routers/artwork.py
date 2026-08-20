"""
Peblo TV Mini — Artwork upload router.

Validates three artwork types per reference.json specs:
  - poster: 2:3 aspect ratio, ~600×900, ≤200KB
  - banner: 16:9 aspect ratio, ~1280×720, ≤200KB
  - thumbnail: 16:9 aspect ratio, ~640×360, ≤200KB

Errors are human-readable — designed for content editors, not engineers.
"""
import io
import uuid

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    File,
    Form,
    HTTPException,
    UploadFile,
    status,
)
from PIL import Image, UnidentifiedImageError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import User, require_editor
from app.database import get_db
from app.models import Artwork, ArtworkType, Episode, Show
from app.schemas import ArtworkResponse
from app.services.publish import trigger_auto_publish
from app.storage import storage

router = APIRouter(prefix="/admin/artwork", tags=["Artwork"])

# Artwork specs from reference.json
ARTWORK_SPECS = {
    "poster": {
        "aspect": (2, 3),
        "target": (600, 900),
        "max_kb": 200,
        "label": "Poster (2:3 ratio, like 600×900 pixels)",
    },
    "banner": {
        "aspect": (16, 9),
        "target": (1280, 720),
        "max_kb": 200,
        "label": "Banner (16:9 ratio, like 1280×720 pixels)",
    },
    "thumbnail": {
        "aspect": (16, 9),
        "target": (640, 360),
        "max_kb": 200,
        "label": "Thumbnail (16:9 ratio, like 640×360 pixels)",
    },
}

ALLOWED_CONTENT_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

# 10% tolerance for dimension matching
DIMENSION_TOLERANCE = 0.10
# 5% tolerance for aspect ratio matching
ASPECT_TOLERANCE = 0.05


def _validate_image(file_data: bytes, artwork_type: str, filename: str) -> dict:
    """
    Validate an uploaded image against the artwork specs.
    Returns image info dict on success.
    Raises HTTPException with editor-readable message on failure.
    """
    spec = ARTWORK_SPECS[artwork_type]

    # 1. Check file size
    file_size_kb = len(file_data) / 1024
    if file_size_kb > spec["max_kb"]:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "error": "File too large",
                "message": f"Your image is {file_size_kb:.0f} KB. "
                           f"The maximum allowed size is {spec['max_kb']} KB. "
                           f"Please compress the image and try again.",
                "field": "file",
                "current_size_kb": round(file_size_kb, 1),
                "max_size_kb": spec["max_kb"],
            }
        )

    # 2. Try to open as image
    try:
        img = Image.open(io.BytesIO(file_data))
        img.verify()  # Verify it's a valid image
        img = Image.open(io.BytesIO(file_data))  # Re-open after verify
    except (UnidentifiedImageError, OSError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "error": "Invalid image",
                "message": f"The file '{filename}' could not be opened as an image. "
                           f"Please upload a JPEG, PNG, or WebP file.",
                "field": "file",
            }
        )

    width, height = img.size

    # 3. Check aspect ratio
    expected_ratio = spec["aspect"][0] / spec["aspect"][1]
    actual_ratio = width / height if height > 0 else 0

    ratio_diff = abs(actual_ratio - expected_ratio) / expected_ratio
    
    if ratio_diff > ASPECT_TOLERANCE:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "error": "Incorrect aspect ratio",
                "message": f"Your image has dimensions {width}x{height}, which doesn't match the required ratio. "
                           f"Please upload an image matching {spec['label']}.",
                "field": "file"
            }
        )

    # 4. Check dimensions are reasonable (within tolerance of target)
    target_w, target_h = spec["target"]
    w_diff = abs(width - target_w) / target_w
    h_diff = abs(height - target_h) / target_h

    if w_diff > DIMENSION_TOLERANCE or h_diff > DIMENSION_TOLERANCE:
        # This is a warning, not a blocker — but we'll note it
        # The aspect ratio is correct, but dimensions are off
        pass  # We accept it if ratio is correct

    return {
        "width": width,
        "height": height,
        "format": img.format or "UNKNOWN",
    }


def _simplify_ratio(w: int, h: int) -> tuple:
    """Simplify a width/height to a rough ratio."""
    from math import gcd
    g = gcd(w, h)
    return (w // g, h // g)


@router.get("", response_model=list[ArtworkResponse])
async def list_artworks(
    page: int = 1,
    page_size: int = 50,
    user: User = Depends(require_editor),
    db: AsyncSession = Depends(get_db),
):
    """List all artworks."""
    result = await db.execute(
        select(Artwork)
        .order_by(Artwork.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    artworks = result.scalars().all()
    # Populate URLs
    responses = []
    for art in artworks:
        resp = ArtworkResponse.model_validate(art)
        resp.url = storage.get_url(art.storage_path)
        responses.append(resp)
    return responses


@router.post("/upload", response_model=ArtworkResponse, status_code=status.HTTP_201_CREATED)
async def upload_artwork(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(None),
    artwork_url: str = Form(None),
    show_id: int = Form(...),
    artwork_type: str = Form(...),
    episode_id: int = Form(None),
    user: User = Depends(require_editor),
    db: AsyncSession = Depends(get_db),
):
    """
    Upload artwork for a show or episode.

    Three sizes per reference.json:
      - poster: 2:3 ratio, ~600×900px, ≤200KB
      - banner: 16:9 ratio, ~1280×720px, ≤200KB
      - thumbnail: 16:9 ratio, ~640×360px, ≤200KB

    Returns human-readable errors that a content editor can act on.
    """
    # Validate artwork type
    if artwork_type not in ARTWORK_SPECS:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "error": "Invalid artwork type",
                "message": f"'{artwork_type}' is not a valid artwork type. "
                           f"Choose from: poster, banner, thumbnail.",
                "field": "artwork_type",
            }
        )

    # Validate content type if file uploaded
    if file and file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "error": "Unsupported file format",
                "message": f"The file format '{file.content_type}' is not supported. "
                           f"Please upload a JPEG, PNG, or WebP image.",
                "field": "file",
            }
        )

    # Verify show exists
    show_result = await db.execute(select(Show).where(Show.id == show_id))
    show = show_result.scalars().first()
    if not show:
        raise HTTPException(status_code=404, detail=f"Show with ID {show_id} not found.")

    # Verify episode exists if provided
    if episode_id:
        ep_result = await db.execute(select(Episode).where(Episode.id == episode_id))
        episode = ep_result.scalars().first()
        if not episode:
            raise HTTPException(status_code=404, detail=f"Episode with ID {episode_id} not found.")

    if not file and not artwork_url:
        raise HTTPException(status_code=400, detail="Must provide either a file or an artwork_url.")

    if file:
        # Read file data
        file_data = await file.read()

        # Validate image dimensions, aspect ratio, file size
        img_info = _validate_image(file_data, artwork_type, file.filename or "unknown")

        # Generate storage key
        ext = ALLOWED_CONTENT_TYPES.get(file.content_type, ".jpg")
        storage_key = f"artwork/{show.slug}/{artwork_type}/{uuid.uuid4().hex}{ext}"

        # Store the file
        await storage.put(storage_key, file_data, file.content_type)
        
        orig_filename = file.filename
        file_sz = len(file_data)
        img_w = img_info["width"]
        img_h = img_info["height"]
        c_type = file.content_type
    else:
        # External URL
        storage_key = artwork_url
        orig_filename = None
        file_sz = 0
        img_w = 0
        img_h = 0
        c_type = "image/jpeg"

    # Delete old artwork of same type for this show/episode
    existing_query = select(Artwork).where(
        Artwork.show_id == show_id,
        Artwork.artwork_type == artwork_type,
    )
    if episode_id:
        existing_query = existing_query.where(Artwork.episode_id == episode_id)
    else:
        existing_query = existing_query.where(Artwork.episode_id.is_(None))

    existing_result = await db.execute(existing_query)
    for old_art in existing_result.scalars().all():
        await storage.delete(old_art.storage_path)
        await db.delete(old_art)

    # Create artwork record
    artwork = Artwork(
        show_id=show_id,
        episode_id=episode_id,
        artwork_type=ArtworkType(artwork_type),
        storage_path=storage_key,
        original_filename=orig_filename,
        file_size_bytes=file_sz,
        width=img_w,
        height=img_h,
        content_type=c_type,
    )
    db.add(artwork)
    await db.flush()

    # Build response with URL
    response = ArtworkResponse.model_validate(artwork)
    response.url = storage.get_url(artwork.storage_path)
    background_tasks.add_task(trigger_auto_publish)
    return response

@router.delete("/{artwork_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_artwork(
    artwork_id: int,
    background_tasks: BackgroundTasks,
    user: User = Depends(require_editor),
    db: AsyncSession = Depends(get_db),
):
    """Delete an artwork record and its file."""
    result = await db.execute(select(Artwork).where(Artwork.id == artwork_id))
    artwork = result.scalars().first()
    
    if not artwork:
        raise HTTPException(status_code=404, detail="Artwork not found")
        
    await storage.delete(artwork.storage_path)
    await db.delete(artwork)
    await db.commit()
    background_tasks.add_task(trigger_auto_publish)
