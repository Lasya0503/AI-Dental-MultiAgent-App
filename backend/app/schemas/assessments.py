from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class CreateAssessmentRequest(BaseModel):
    assessment_type: str = Field(pattern="^(dental|oral_screening)$")


class AssessmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    patient_id: int
    assessment_type: str
    status: str
    model_status: str
    created_at: datetime
