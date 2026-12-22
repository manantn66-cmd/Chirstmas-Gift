from __future__ import annotations

from typing import List, Optional
from pydantic import BaseModel, Field


class QuestionOption(BaseModel):
    key: str
    prompt: str
    interaction: str
    title: str
    options: List[str]


class GiftAnswerItem(BaseModel):
    question_key: str
    selected_option: str
    custom_text: Optional[str] = None


class GiftMessageOut(BaseModel):
    step_order: int
    interaction_type: str
    title: str
    question_prompt: str
    answer_text: str
    generated_message: str


class GiftPhotoOut(BaseModel):
    id: int
    url: str
    sort_order: int


class GiftCreateResponse(BaseModel):
    gift_id: str
    share_path: str
    share_url: str
    whatsapp_url: str
    recipient_name: str
    sender_name: str
    photo_count: int
    is_local_url: bool = False


class GiftDetailResponse(BaseModel):
    gift_id: str
    sender_name: str
    recipient_name: str
    extra_message: str
    created_at: str
    messages: List[GiftMessageOut] = Field(default_factory=list)
    photos: List[GiftPhotoOut] = Field(default_factory=list)
