from pydantic import BaseModel
from datetime import datetime
from typing import Any

class DocumentOut(BaseModel):
    id: int
    filename: str
    file_type: str
    size_bytes: int
    created_at: datetime
    class Config:
        from_attributes = True

class AskRequest(BaseModel):
    question: str
    document_ids: list[int] = []
    session_id: int | None = None

class SourceOut(BaseModel):
    document_id: int
    filename: str
    page: int
    excerpt: str
    score: float

class AskResponse(BaseModel):
    answer: str
    session_id: int
    sources: list[SourceOut]

class SessionOut(BaseModel):
    id: int
    title: str
    created_at: datetime
    class Config:
        from_attributes = True
