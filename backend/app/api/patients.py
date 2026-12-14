from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.assignments import doctor_is_assigned
from app.core.auth import get_current_user, require_roles
from app.database.connection import get_db
from app.models.clinical_tables import MedicalHistory, PatientProfile
from app.models.user import User
from app.schemas.auth import UserResponse
from app.schemas.clinical import (
    MedicalHistoryResponse,
    MedicalHistoryUpdate,
    PatientProfileResponse,
    PatientProfileUpdate,
)
from app.services.audit import add_audit_entry


router = APIRouter(prefix="/api/patients", tags=["Patients"])


def _patient_or_404(db: Session, patient_id: int) -> User:
    patient = db.get(User, patient_id)
    if patient is None or patient.role != "patient":
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


def _authorize_patient_record(db: Session, actor: User, patient_id: int) -> None:
    if actor.role == "admin":
        return
    if actor.role == "patient" and actor.id == patient_id:
        return
    if actor.role == "doctor" and doctor_is_assigned(db, actor.id, patient_id):
        return
    raise HTTPException(status_code=403, detail="Access to this patient record is forbidden")


@router.get("/me")
def get_patient(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("patient")),
):
    profile = db.scalar(select(PatientProfile).where(PatientProfile.user_id == current_user.id))
    return {
        "status": "success",
        "data": {
            "user": UserResponse.model_validate(current_user),
            "profile": PatientProfileResponse.model_validate(profile) if profile else None,
        },
    }


@router.put("/me")
def update_patient(
    payload: PatientProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("patient")),
):
    values = payload.model_dump(exclude_unset=True)
    full_name = values.pop("full_name", None)
    if full_name is not None:
        current_user.full_name = full_name.strip()

    profile = db.scalar(select(PatientProfile).where(PatientProfile.user_id == current_user.id))
    if profile is None:
        profile = PatientProfile(user_id=current_user.id)
        db.add(profile)
    for field, value in values.items():
        setattr(profile, field, value.strip() if isinstance(value, str) else value)
    add_audit_entry(db, current_user.id, "patient_profile_updated", "patient_profile", current_user.id)
    db.commit()
    db.refresh(current_user)
    db.refresh(profile)
    return {
        "status": "success",
        "data": {
            "user": UserResponse.model_validate(current_user),
            "profile": PatientProfileResponse.model_validate(profile),
        },
    }


@router.get("/me/medical-history")
def get_own_medical_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("patient")),
):
    history = db.scalar(select(MedicalHistory).where(MedicalHistory.patient_id == current_user.id))
    return {
        "status": "success",
        "data": MedicalHistoryResponse.model_validate(history) if history else None,
    }


@router.put("/me/medical-history")
def update_own_medical_history(
    payload: MedicalHistoryUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("patient")),
):
    history = db.scalar(select(MedicalHistory).where(MedicalHistory.patient_id == current_user.id))
    if history is None:
        history = MedicalHistory(patient_id=current_user.id, updated_by=current_user.id)
        db.add(history)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(history, field, value.strip() if isinstance(value, str) else value)
    history.updated_by = current_user.id
    add_audit_entry(db, current_user.id, "medical_history_updated", "medical_history", current_user.id)
    db.commit()
    db.refresh(history)
    return {"status": "success", "data": MedicalHistoryResponse.model_validate(history)}


@router.get("/{patient_id}/medical-history")
def get_medical_history(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _patient_or_404(db, patient_id)
    _authorize_patient_record(db, current_user, patient_id)
    history = db.scalar(select(MedicalHistory).where(MedicalHistory.patient_id == patient_id))
    return {
        "status": "success",
        "data": MedicalHistoryResponse.model_validate(history) if history else None,
    }


@router.get("/{patient_id}")
def get_patient_record(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _patient_or_404(db, patient_id)
    _authorize_patient_record(db, current_user, patient_id)
    user = db.get(User, patient_id)
    profile = db.scalar(select(PatientProfile).where(PatientProfile.user_id == patient_id))
    return {
        "status": "success",
        "data": {
            "user": UserResponse.model_validate(user),
            "profile": PatientProfileResponse.model_validate(profile) if profile else None,
        },
    }
