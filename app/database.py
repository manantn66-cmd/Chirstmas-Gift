from __future__ import annotations

import os
import secrets
import sqlite3
import string
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional, Tuple

from app.messages import seed_templates

DEFAULT_DB_PATH = os.environ.get("GIFT_DB_PATH", "gifts.db")
_ID_ALPHABET = string.ascii_lowercase + string.digits


def get_db_path() -> str:
    return os.environ.get("GIFT_DB_PATH", DEFAULT_DB_PATH)


def get_connection(db_path: Optional[str] = None) -> sqlite3.Connection:
    path = db_path or get_db_path()
    parent = Path(path).parent
    if str(parent) not in ("", "."):
        parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db(db_path: Optional[str] = None) -> None:
    conn = get_connection(db_path)
    try:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS message_templates (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                question_key TEXT NOT NULL,
                option_value TEXT NOT NULL,
                template_text TEXT NOT NULL,
                UNIQUE(question_key, option_value)
            );

            CREATE TABLE IF NOT EXISTS gifts (
                id TEXT PRIMARY KEY,
                sender_name TEXT NOT NULL,
                recipient_name TEXT NOT NULL,
                extra_message TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS gift_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                gift_id TEXT NOT NULL,
                step_order INTEGER NOT NULL,
                interaction_type TEXT NOT NULL,
                title TEXT NOT NULL,
                question_prompt TEXT NOT NULL,
                answer_text TEXT NOT NULL,
                generated_message TEXT NOT NULL,
                FOREIGN KEY(gift_id) REFERENCES gifts(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS gift_photos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                gift_id TEXT NOT NULL,
                photo_data BLOB NOT NULL,
                mime_type TEXT NOT NULL,
                sort_order INTEGER NOT NULL,
                FOREIGN KEY(gift_id) REFERENCES gifts(id) ON DELETE CASCADE
            );
            """
        )
        seed_templates(conn)
    finally:
        conn.close()


def generate_unique_gift_id(conn: sqlite3.Connection, length: int = 8) -> str:
    for _ in range(20):
        candidate = "".join(secrets.choice(_ID_ALPHABET) for _ in range(length))
        exists = conn.execute("SELECT 1 FROM gifts WHERE id = ?", (candidate,)).fetchone()
        if not exists:
            return candidate
    return secrets.token_hex(6)


def save_gift(
    conn: sqlite3.Connection,
    sender_name: str,
    recipient_name: str,
    extra_message: str,
    messages: List[dict],
    photos: List[Tuple[bytes, str]],
) -> str:
    gift_id = generate_unique_gift_id(conn)
    created_at = datetime.now(timezone.utc).isoformat()

    conn.execute(
        """
        INSERT INTO gifts (id, sender_name, recipient_name, extra_message, created_at)
        VALUES (?, ?, ?, ?, ?)
        """,
        (gift_id, sender_name, recipient_name, extra_message, created_at),
    )

    conn.executemany(
        """
        INSERT INTO gift_messages
            (gift_id, step_order, interaction_type, title, question_prompt, answer_text, generated_message)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        [
            (
                gift_id,
                m["step_order"],
                m["interaction_type"],
                m["title"],
                m["question_prompt"],
                m["answer_text"],
                m["generated_message"],
            )
            for m in messages
        ],
    )

    if photos:
        conn.executemany(
            """
            INSERT INTO gift_photos (gift_id, photo_data, mime_type, sort_order)
            VALUES (?, ?, ?, ?)
            """,
            [
                (gift_id, data, mime_type, idx)
                for idx, (data, mime_type) in enumerate(photos, start=1)
            ],
        )

    conn.commit()
    return gift_id


def fetch_gift(conn: sqlite3.Connection, gift_id: str) -> Optional[dict]:
    gift_row = conn.execute(
        "SELECT id, sender_name, recipient_name, extra_message, created_at FROM gifts WHERE id = ?",
        (gift_id,),
    ).fetchone()
    if not gift_row:
        return None

    msg_rows = conn.execute(
        """
        SELECT step_order, interaction_type, title, question_prompt, answer_text, generated_message
        FROM gift_messages
        WHERE gift_id = ?
        ORDER BY step_order ASC
        """,
        (gift_id,),
    ).fetchall()

    photo_rows = conn.execute(
        """
        SELECT id, sort_order
        FROM gift_photos
        WHERE gift_id = ?
        ORDER BY sort_order ASC
        """,
        (gift_id,),
    ).fetchall()

    return {
        "gift_id": gift_row["id"],
        "sender_name": gift_row["sender_name"],
        "recipient_name": gift_row["recipient_name"],
        "extra_message": gift_row["extra_message"],
        "created_at": gift_row["created_at"],
        "messages": [dict(r) for r in msg_rows],
        "photos": [
            {"id": r["id"], "url": f"/api/photos/{r['id']}", "sort_order": r["sort_order"]}
            for r in photo_rows
        ],
    }


def fetch_photo(conn: sqlite3.Connection, photo_id: int) -> Optional[Tuple[bytes, str]]:
    row = conn.execute(
        "SELECT photo_data, mime_type FROM gift_photos WHERE id = ?",
        (photo_id,),
    ).fetchone()
    if not row:
        return None
    return row["photo_data"], row["mime_type"]
