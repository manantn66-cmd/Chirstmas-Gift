import io
import json
import os
import tempfile

from fastapi.testclient import TestClient
from PIL import Image

from app.database import init_db
from app.main import app


def _make_sample_png() -> bytes:
    img = Image.new("RGB", (600, 400), color=(200, 40, 60))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_full_gift_flow_with_photos():
    with tempfile.TemporaryDirectory() as tmpdir:
        os.environ["GIFT_DB_PATH"] = os.path.join(tmpdir, "test_gifts.db")
        init_db()

        with TestClient(app) as client:
            # 1. Health & HTML pages load
            assert client.get("/api/health").status_code == 200
            assert client.get("/").status_code == 200
            assert client.get("/create").status_code == 200

            # 2. Questions endpoint returns 6 questions with "Other" as last option
            q_res = client.get("/api/questions")
            assert q_res.status_code == 200
            questions = q_res.json()
            assert len(questions) == 6
            for q in questions:
                assert q["options"][-1] == "Other"

            # 3. Create gift with a mix of curated + custom "Other" answers and 2 photos
            answers = [
                {"question_key": "bond", "selected_option": "Best Friend", "custom_text": ""},
                {"question_key": "admire", "selected_option": "Other", "custom_text": "Your midnight coding pep talks"},
                {"question_key": "memory", "selected_option": "Late-night talks", "custom_text": ""},
                {"question_key": "vibe", "selected_option": "Pure sunshine", "custom_text": ""},
                {"question_key": "wish", "selected_option": "Adventures & travel", "custom_text": ""},
                {"question_key": "spirit", "selected_option": "Sparkle like fairy lights", "custom_text": ""},
            ]
            png_bytes = _make_sample_png()
            create_res = client.post(
                "/api/gifts",
                data={
                    "sender_name": "Dishant",
                    "recipient_name": "Aarav",
                    "answers_json": json.dumps(answers),
                    "extra_message": "Can't wait for our next trip!",
                },
                files=[
                    ("photos", ("one.png", png_bytes, "image/png")),
                    ("photos", ("two.png", png_bytes, "image/png")),
                ],
            )
            assert create_res.status_code == 201, create_res.text
            created = create_res.json()
            assert created["photo_count"] == 2
            assert "wa.me/?text=" in created["whatsapp_url"]
            gift_id = created["gift_id"]

            # 4. Receiver page serves HTML
            assert client.get(f"/gift/{gift_id}").status_code == 200

            # 5. Fetch gift details & verify custom answer message rendered
            detail_res = client.get(f"/api/gifts/{gift_id}")
            assert detail_res.status_code == 200
            detail = detail_res.json()
            assert detail["sender_name"] == "Dishant"
            assert detail["recipient_name"] == "Aarav"
            assert len(detail["messages"]) == 6
            assert "Your midnight coding pep talks" in detail["messages"][1]["generated_message"]
            assert len(detail["photos"]) == 2

            # 6. Verify compressed photo serves from SQLite as JPEG
            photo_res = client.get(detail["photos"][0]["url"])
            assert photo_res.status_code == 200
            assert photo_res.headers["content-type"] == "image/jpeg"
            assert len(photo_res.content) > 0

            # 7. Missing gift returns 404
            assert client.get("/api/gifts/nonexistent").status_code == 404
