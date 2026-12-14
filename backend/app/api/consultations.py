from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.auth import get_current_user, require_roles
from app.core.assignments import doctor_is_assigned
from app.database.connection import get_db
from app.models.clinical import ConsultationMessage, ConsultationSession
from app.models.clinical_tables import DoctorPatientAssignment
from app.models.user import User
from app.schemas.consultations import (
    ConsultationResponse,
    CreateConsultationRequest,
    CreateMessageRequest,
    MessageResponse,
    SharedStateUpdate,
)
from app.services.audit import add_audit_entry


router = APIRouter(prefix="/api/consultations", tags=["Consultations"])


def owned_session(db: Session, session_id: int, user: User) -> ConsultationSession:
    consultation = db.get(ConsultationSession, session_id)
    if consultation is None:
        raise HTTPException(status_code=404, detail="Consultation not found")
    if user.role == "patient" and consultation.patient_id != user.id:
        raise HTTPException(status_code=403, detail="Access to this consultation is forbidden")
    if user.role == "doctor" and not doctor_is_assigned(db, user.id, consultation.patient_id):
        raise HTTPException(status_code=403, detail="Access to this consultation is forbidden")
    if user.role not in {"patient", "doctor", "admin"}:
        raise HTTPException(status_code=403, detail="Access to this consultation is forbidden")
    return consultation


@router.post("", status_code=status.HTTP_201_CREATED)
def create_consultation(
    payload: CreateConsultationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("patient")),
):
    consultation = ConsultationSession(
        patient_id=current_user.id,
        title=payload.title,
        status="active",
    )
    db.add(consultation)
    db.commit()
    db.refresh(consultation)
    return {
        "status": "success",
        "data": ConsultationResponse.model_validate(consultation),
    }


@router.get("")
def list_consultations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(ConsultationSession)
    if current_user.role == "patient":
        query = query.where(ConsultationSession.patient_id == current_user.id)
    elif current_user.role == "doctor":
        patient_ids = select(DoctorPatientAssignment.patient_id).where(
            DoctorPatientAssignment.doctor_id == current_user.id,
            DoctorPatientAssignment.status == "active",
        )
        query = query.where(ConsultationSession.patient_id.in_(patient_ids))
    elif current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Role is not authorized")
    query = query.order_by(ConsultationSession.created_at.desc())
    consultations = db.scalars(query).all()
    return {
        "status": "success",
        "data": [
            ConsultationResponse.model_validate(item)
            for item in consultations
        ],
    }


@router.get("/{consultation_id}")
def get_consultation(
    consultation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    consultation = owned_session(db, consultation_id, current_user)
    messages = db.scalars(
        select(ConsultationMessage)
        .where(ConsultationMessage.session_id == consultation_id)
        .order_by(ConsultationMessage.created_at.asc())
    ).all()
    return {
        "status": "success",
        "data": ConsultationResponse.model_validate(consultation),
        "messages": [
            MessageResponse.model_validate(message)
            for message in messages
        ],
    }


@router.post("/{consultation_id}/messages", status_code=status.HTTP_201_CREATED)
def add_message(
    consultation_id: int,
    payload: CreateMessageRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    owned_session(db, consultation_id, current_user)
    message = ConsultationMessage(
        session_id=consultation_id,
        sender_id=current_user.id,
        content=payload.content,
    )
    db.add(message)
    db.commit()
    db.refresh(message)
    return {
        "status": "success",
        "data": MessageResponse.model_validate(message),
    }


@router.put("/{consultation_id}/state")
def update_shared_state(
    consultation_id: int,
    payload: SharedStateUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    consultation = owned_session(db, consultation_id, current_user)
    allowed_keys = {
        "patient_context",
        "medical_history",
        "symptoms",
        "dental_image_references",
        "oral_image_references",
        "model_findings",
        "segmentation_results",
        "risk_assessments",
        "clinical_recommendations",
        "missing_information",
        "workflow_status",
        "report_references",
    }
    if not set(payload.state).issubset(allowed_keys):
        raise HTTPException(status_code=422, detail="Shared state contains unsupported fields")
    consultation.shared_state = payload.state
    add_audit_entry(
        db,
        current_user.id,
        "consultation_state_updated",
        "consultation",
        consultation.id,
    )
    db.commit()
    db.refresh(consultation)
    return {
        "status": "success",
        "data": {
            "id": consultation.id,
            "shared_state": consultation.shared_state,
        },
    }
