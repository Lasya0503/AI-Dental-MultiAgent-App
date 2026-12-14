from datetime import date, datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class PatientProfileUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=100)
    date_of_birth: date | None = None
    phone: str | None = Field(default=None, max_length=30)
    blood_group: str | None = Field(default=None, max_length=10)
    address: str | None = Field(default=None, max_length=2000)


class PatientProfileResponse(BaseModel):
    id: int
    user_id: int
    date_of_birth: date | None
    phone: str | None
    blood_group: str | None
    address: str | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class MedicalHistoryUpdate(BaseModel):
    allergies: str | None = Field(default=None, max_length=5000)
    medications: str | None = Field(default=None, max_length=5000)
    conditions: str | None = Field(default=None, max_length=5000)
    dental_history: str | None = Field(default=None, max_length=5000)


class MedicalHistoryResponse(BaseModel):
    id: int
    patient_id: int
    allergies: str | None
    medications: str | None
    conditions: str | None
    dental_history: str | None
    updated_by: int | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DoctorApplicationRequest(BaseModel):
    registration_number: str = Field(min_length=2, max_length=100)
    specialization: str = Field(min_length=2, max_length=150)


class DoctorApplicationResponse(BaseModel):
    user_id: int
    full_name: str
    email: EmailStr
    registration_number: str | None
    specialization: str | None
    approved_at: datetime | None


class AssignmentRequest(BaseModel):
    doctor_id: int
    patient_id: int


class DoctorPatientResponse(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


class ClinicalReviewRequest(BaseModel):
    findings: dict[str, str] = Field(default_factory=dict)
    doctor_notes: str = Field(min_length=1, max_length=5000)


class ReportCreateRequest(BaseModel):
    patient_id: int
    assessment_id: int | None = None
    title: str = Field(min_length=1, max_length=200)
    content: dict[str, Any] = Field(default_factory=dict)


class ReportResponse(BaseModel):
    id: int
    patient_id: int
    assessment_id: int | None
    created_by: int
    title: str
    report_status: str
    content_json: dict[str, Any] | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
