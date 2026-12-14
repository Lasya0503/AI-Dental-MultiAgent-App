from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.assignments import assignment_table_exists
from app.core.auth import require_roles
from app.database.connection import get_db
from app.models.clinical import Assessment
from app.models.clinical_tables import DoctorPatientAssignment, DoctorProfile
from app.models.user import User
from app.schemas.assessments import AssessmentResponse
from app.schemas.auth import UserResponse
from app.schemas.clinical import (
    AssignmentRequest,
    DoctorApplicationRequest,
    DoctorApplicationResponse,
    DoctorPatientResponse,
)
from app.services.audit import add_audit_entry


router = APIRouter(tags=["Doctor and Administration"])


@router.get("/api/admin/users")
def list_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    users = db.scalars(select(User).order_by(User.created_at.desc())).all()
    return {
        "status": "success",
        "data": [UserResponse.model_validate(user) for user in users],
    }


@router.patch("/api/admin/users/{user_id}")
def update_user_status(
    user_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    if "is_active" not in payload or not isinstance(payload["is_active"], bool):
        raise HTTPException(status_code=422, detail="is_active must be a boolean")
    if user.id == current_user.id and not payload["is_active"]:
        raise HTTPException(status_code=422, detail="Administrators cannot deactivate their own account")
    user.is_active = payload["is_active"]
    add_audit_entry(db, current_user.id, "user_status_changed", "user", user.id)
    db.commit()
    db.refresh(user)
    return {"status": "success", "data": UserResponse.model_validate(user)}


@router.post("/api/doctors/apply", status_code=status.HTTP_201_CREATED)
def apply_as_doctor(
    payload: DoctorApplicationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("patient")),
):
    existing = db.scalar(
        select(DoctorProfile).where(DoctorProfile.user_id == current_user.id)
    )
    if existing is not None:
        raise HTTPException(status_code=409, detail="A doctor application already exists")
    profile = DoctorProfile(
        user_id=current_user.id,
        registration_number=payload.registration_number.strip(),
        specialization=payload.specialization.strip(),
    )
    db.add(profile)
    add_audit_entry(db, current_user.id, "doctor_application_submitted", "doctor_profile", current_user.id)
    db.commit()
    return {"status": "success", "message": "Application submitted for administrator review"}


@router.get("/api/admin/doctors/pending")
def pending_doctor_applications(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    rows = db.execute(
        select(DoctorProfile, User)
        .join(User, User.id == DoctorProfile.user_id)
        .where(User.role == "patient", DoctorProfile.approved_at.is_(None))
        .order_by(DoctorProfile.created_at.asc())
    ).all()
    return {
        "status": "success",
        "data": [
            DoctorApplicationResponse(
                user_id=user.id,
                full_name=user.full_name,
                email=user.email,
                registration_number=profile.registration_number,
                specialization=profile.specialization,
                approved_at=profile.approved_at,
            )
            for profile, user in rows
        ],
    }


@router.post("/api/admin/doctors/{user_id}/approve")
def approve_doctor(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    user = db.get(User, user_id)
    profile = db.scalar(select(DoctorProfile).where(DoctorProfile.user_id == user_id))
    if user is None or profile is None or user.role != "patient":
        raise HTTPException(status_code=404, detail="Pending doctor application not found")
    user.role = "doctor"
    profile.approved_by = current_user.id
    profile.approved_at = datetime.now(timezone.utc)
    add_audit_entry(db, current_user.id, "doctor_application_approved", "user", user.id)
    db.commit()
    return {"status": "success", "data": UserResponse.model_validate(user)}


@router.post("/api/admin/assignments", status_code=status.HTTP_201_CREATED)
def assign_patient(
    payload: AssignmentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    doctor = db.get(User, payload.doctor_id)
    patient = db.get(User, payload.patient_id)
    profile = db.scalar(select(DoctorProfile).where(DoctorProfile.user_id == payload.doctor_id))
    if (
        doctor is None
        or doctor.role != "doctor"
        or not doctor.is_active
        or profile is None
        or profile.approved_at is None
    ):
        raise HTTPException(status_code=422, detail="Doctor must be active and administrator-approved")
    if patient is None or patient.role != "patient" or not patient.is_active:
        raise HTTPException(status_code=422, detail="Patient account is unavailable")

    assignment = db.scalar(
        select(DoctorPatientAssignment).where(
            DoctorPatientAssignment.doctor_id == doctor.id,
            DoctorPatientAssignment.patient_id == patient.id,
        )
    )
    if assignment is None:
        assignment = DoctorPatientAssignment(
            doctor_id=doctor.id,
            patient_id=patient.id,
            assigned_by=current_user.id,
            status="active",
        )
        db.add(assignment)
    elif assignment.status != "active":
        assignment.status = "active"
        assignment.assigned_by = current_user.id
    else:
        raise HTTPException(status_code=409, detail="Doctor is already assigned to this patient")
    db.flush()
    add_audit_entry(db, current_user.id, "doctor_patient_assigned", "assignment", assignment.id)
    db.commit()
    db.refresh(assignment)
    return {
        "status": "success",
        "data": {
            "id": assignment.id,
            "doctor_id": assignment.doctor_id,
            "patient_id": assignment.patient_id,
            "status": assignment.status,
        },
    }


@router.get("/api/admin/assignments")
def list_assignments(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    rows = db.scalars(
        select(DoctorPatientAssignment).order_by(DoctorPatientAssignment.created_at.desc())
    ).all()
    return {
        "status": "success",
        "data": [
            {
                "id": item.id,
                "doctor_id": item.doctor_id,
                "patient_id": item.patient_id,
                "status": item.status,
            }
            for item in rows
        ],
    }


@router.patch("/api/admin/assignments/{assignment_id}/revoke")
def revoke_assignment(
    assignment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    assignment = db.get(DoctorPatientAssignment, assignment_id)
    if assignment is None:
        raise HTTPException(status_code=404, detail="Assignment not found")
    assignment.status = "revoked"
    add_audit_entry(db, current_user.id, "doctor_patient_assignment_revoked", "assignment", assignment.id)
    db.commit()
    return {"status": "success", "data": {"id": assignment.id, "status": assignment.status}}


@router.get("/api/doctor/patients")
def list_doctor_patients(
    search: str | None = Query(default=None, max_length=255),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("doctor")),
):
    if not assignment_table_exists(db):
        return {"status": "success", "data": []}
    query = (
        select(User)
        .join(DoctorPatientAssignment, DoctorPatientAssignment.patient_id == User.id)
        .where(
            DoctorPatientAssignment.doctor_id == current_user.id,
            DoctorPatientAssignment.status == "active",
            User.role == "patient",
        )
    )
    if search:
        query = query.where(
            (User.full_name.ilike(f"%{search}%"))
            | (User.email.ilike(f"%{search}%"))
        )
    patients = db.scalars(query.order_by(User.full_name.asc())).all()
    return {
        "status": "success",
        "data": [DoctorPatientResponse.model_validate(patient) for patient in patients],
    }


@router.get("/api/doctor/assessments")
def list_doctor_assessments(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("doctor")),
):
    if not assignment_table_exists(db):
        return {"status": "success", "data": []}
    patient_ids = db.scalars(
        select(DoctorPatientAssignment.patient_id).where(
            DoctorPatientAssignment.doctor_id == current_user.id,
            DoctorPatientAssignment.status == "active",
        )
    ).all()
    if not patient_ids:
        return {"status": "success", "data": []}
    assessments = db.scalars(
        select(Assessment)
        .where(Assessment.patient_id.in_(patient_ids))
        .order_by(Assessment.created_at.desc())
    ).all()
    return {
        "status": "success",
        "data": [AssessmentResponse.model_validate(item) for item in assessments],
    }
