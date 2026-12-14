from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class CreateConsultationRequest(BaseModel):
    title: str = Field(default="New consultation", min_length=1, max_length=200)


class ConsultationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    patient_id: int
    title: str
    status: str
    created_at: datetime
    shared_state: dict[str, Any] | None = None


class CreateMessageRequest(BaseModel):
    content: str = Field(min_length=1, max_length=4000)


class SharedStateUpdate(BaseModel):
    state: dict[str, Any]


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    session_id: int
    sender_id: int
    content: str
    created_at: datetime
