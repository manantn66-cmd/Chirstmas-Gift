from __future__ import annotations

import io
import json
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import List, Optional
from urllib.parse import quote, urlparse

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from PIL import Image, ImageOps

from app.database import fetch_gift, fetch_photo, get_connection, init_db, save_gift
from app.messages import QUESTIONS, generate_personalized_message
from app.models import (
    GiftCreateResponse,
    GiftDetailResponse,
    QuestionOption,
)

BASE_DIR = Path(__file__).resolve().parent.parent
STATIC_DIR = BASE_DIR / "static"
MAX_IMAGE_DIMENSION = 1200
JPEG_QUALITY = 78


def resolve_public_base_url(request: Request) -> tuple[str, bool]:
    """
    Determine the best public URL for WhatsApp/share links.
    Priority:
      1. PUBLIC_BASE_URL env var (manual override)
      2. RENDER_EXTERNAL_URL env var (auto-set by Render)
      3. Reverse-proxy headers (X-Forwarded-Proto + X-Forwarded-Host)
      4. request.base_url
    Returns (base_url_without_trailing_slash, is_local_url).
    """
    env_url = (
        os.environ.get("PUBLIC_BASE_URL", "").strip()
        or os.environ.get("RENDER_EXTERNAL_URL", "").strip()
    )
    if env_url:
        base = env_url.rstrip("/")
    else:
        proto = request.headers.get("x-forwarded-proto", "").split(",")[0].strip()
        host = request.headers.get("x-forwarded-host", "").split(",")[0].strip()
        if proto and host:
            base = f"{proto}://{host}".rstrip("/")
        else:
            base = str(request.base_url).rstrip("/")

    hostname = (urlparse(base).hostname or "").lower()
    is_local = hostname in ("localhost", "127.0.0.1", "0.0.0.0", "::1")
    return base, is_local


def compress_image_to_jpeg(raw_bytes: bytes) -> bytes:
    """Open uploaded image bytes, auto-orient, resize if large, and return compressed JPEG."""
    with Image.open(io.BytesIO(raw_bytes)) as img:
        img = ImageOps.exif_transpose(img)
        if img.mode in ("RGBA", "LA", "P"):
            background = Image.new("RGB", img.size, (255, 255, 255))
            rgba = img.convert("RGBA")
            background.paste(rgba, mask=rgba.split()[-1])
            img = background
        elif img.mode != "RGB":
            img = img.convert("RGB")

        img.thumbnail((MAX_IMAGE_DIMENSION, MAX_IMAGE_DIMENSION), Image.Resampling.LANCZOS)
        out = io.BytesIO()
        img.save(out, format="JPEG", quality=JPEG_QUALITY, optimize=True)
        return out.getvalue()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="MerryMoments — Luxury Christmas Gift Experience",
    version="2.0.0",
    lifespan=lifespan,
)

if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


# ---------------- API Routes ----------------

@app.get("/api/health")
def health_check():
    return {"status": "ok"}


@app.get("/api/questions", response_model=List[QuestionOption])
def list_questions():
    return QUESTIONS


@app.post("/api/gifts", response_model=GiftCreateResponse, status_code=201)
async def create_gift(
    request: Request,
    sender_name: str = Form(...),
    recipient_name: str = Form(...),
    answers_json: str = Form(...),
    extra_message: str = Form(""),
    photos: Optional[List[UploadFile]] = File(None),
):
    sender = sender_name.strip()
    recipient = recipient_name.strip()
    if not sender or not recipient:
        raise HTTPException(status_code=400, detail="Both your name and the recipient's name are required.")

    try:
        raw_answers = json.loads(answers_json)
        if not isinstance(raw_answers, list):
            raise ValueError("answers_json must be a list")
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid answers payload: {exc}") from exc

    answer_by_key = {}
    for item in raw_answers:
        if isinstance(item, dict) and item.get("question_key"):
            answer_by_key[item["question_key"]] = item

    stored_photos: List[tuple[bytes, str]] = []
    if photos:
        for upload in photos:
            if not upload.filename:
                continue
            raw_bytes = await upload.read()
            if not raw_bytes:
                continue
            try:
                compressed = compress_image_to_jpeg(raw_bytes)
            except Exception as exc:
                raise HTTPException(
                    status_code=400,
                    detail=f"Could not process image '{upload.filename}'. Please upload valid image files.",
                ) from exc
            stored_photos.append((compressed, "image/jpeg"))

    conn = get_connection()
    try:
        init_db()
        built_messages: List[dict] = []
        for idx, q in enumerate(QUESTIONS, start=1):
            key = q["key"]
            entry = answer_by_key.get(key, {})
            selected = str(entry.get("selected_option", "")).strip()
            custom_text = str(entry.get("custom_text", "") or "").strip()
            if not selected:
                selected = q["options"][0]
            answer_text, rendered = generate_personalized_message(
                conn=conn,
                question_key=key,
                selected_option=selected,
                custom_text=custom_text,
                recipient_name=recipient,
                sender_name=sender,
            )
            built_messages.append(
                {
                    "step_order": idx,
                    "interaction_type": q["interaction"],
                    "title": q["title"],
                    "question_prompt": q["prompt"],
                    "answer_text": answer_text,
                    "generated_message": rendered,
                }
            )

        gift_id = save_gift(
            conn=conn,
            sender_name=sender,
            recipient_name=recipient,
            extra_message=extra_message.strip(),
            messages=built_messages,
            photos=stored_photos,
        )
    finally:
        conn.close()

    base_url, is_local_url = resolve_public_base_url(request)
    share_path = f"/gift/{gift_id}"
    share_url = f"{base_url}{share_path}"
    wa_text = (
        f"Happy Christmas {recipient}! 🎄\n"
        f"{sender} prepared a special Christmas gift just for you.\n"
        f"Open it here: {share_url}"
    )
    whatsapp_url = f"https://wa.me/?text={quote(wa_text, safe='')}"

    return GiftCreateResponse(
        gift_id=gift_id,
        share_path=share_path,
        share_url=share_url,
        whatsapp_url=whatsapp_url,
        recipient_name=recipient,
        sender_name=sender,
        photo_count=len(stored_photos),
        is_local_url=is_local_url,
    )


@app.get("/api/gifts/{gift_id}", response_model=GiftDetailResponse)
def get_gift_details(gift_id: str):
    conn = get_connection()
    try:
        gift = fetch_gift(conn, gift_id)
    finally:
        conn.close()
    if not gift:
        raise HTTPException(status_code=404, detail="Christmas gift not found.")
    return gift


@app.get("/api/photos/{photo_id}")
def get_photo(photo_id: int):
    conn = get_connection()
    try:
        result = fetch_photo(conn, photo_id)
    finally:
        conn.close()
    if not result:
        raise HTTPException(status_code=404, detail="Photo not found.")
    data, mime_type = result
    return Response(
        content=data,
        media_type=mime_type,
        headers={"Cache-Control": "public, max-age=86400"},
    )


# ---------------- HTML Page Routes ----------------

@app.get("/")
def serve_landing():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/create")
def serve_create():
    return FileResponse(STATIC_DIR / "create.html")


@app.get("/gift/{gift_id}")
def serve_gift(gift_id: str):
    return FileResponse(STATIC_DIR / "gift.html")
