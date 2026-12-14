from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.auth import get_current_user, require_roles
from app.core.assignments import doctor_is_assigned
from app.core.assignments import assignment_table_exists
from app.models.clinical_tables import DoctorPatientAssignment
from app.database.connection import get_db
from app.models.clinical import Assessment
from app.models.user import User
from app.schemas.assessments import (
    AssessmentResponse,
    CreateAssessmentRequest,
)
from app.services.audit import add_audit_entry


router = APIRouter(prefix="/api/assessments", tags=["Assessments"])


@router.post("", status_code=status.HTTP_201_CREATED)
def create_assessment(
    payload: CreateAssessmentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("patient")),
):
    assessment = Assessment(
        patient_id=current_user.id,
        assessment_type=payload.assessment_type,
        status="prepared",
        model_status="integration_pending",
    )
    db.add(assessment)
    db.flush()
    add_audit_entry(
        db,
        current_user.id,
        "assessment_prepared",
        "assessment",
        assessment.id,
    )
    db.commit()
    db.refresh(assessment)
    return {
        "status": "success",
        "data": AssessmentResponse.model_validate(assessment),
    }


@router.get("")
def list_assessments(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role == "patient":
        assessment_query = select(Assessment).where(
            Assessment.patient_id == current_user.id
        )
    elif current_user.role == "doctor":
        if not assignment_table_exists(db):
            assessment_query = select(Assessment).where(Assessment.id == -1)
        else:
            patient_ids = db.scalars(
                select(DoctorPatientAssignment.patient_id).where(
                    DoctorPatientAssignment.doctor_id == current_user.id,
                    DoctorPatientAssignment.status == "active",
                )
            ).all()
            assessment_query = select(Assessment).where(
                Assessment.patient_id.in_(patient_ids)
            ) if patient_ids else select(Assessment).where(Assessment.id == -1)
    elif current_user.role == "admin":
        assessment_query = select(Assessment)
    else:
        raise HTTPException(status_code=403, detail="Role is not authorized")
    assessment_query = assessment_query.order_by(Assessment.created_at.desc())
    assessments = db.scalars(assessment_query).all()
    return {
        "status": "success",
        "data": [
            AssessmentResponse.model_validate(item)
            for item in assessments
        ],
    }


@router.get("/{assessment_id}")
def get_assessment(
    assessment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    assessment = db.get(Assessment, assessment_id)
    if assessment is None:
        raise HTTPException(status_code=404, detail="Assessment not found")
    if current_user.role == "patient" and assessment.patient_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access to this assessment is forbidden")
    if current_user.role == "doctor" and not doctor_is_assigned(db, current_user.id, assessment.patient_id):
        raise HTTPException(status_code=403, detail="Access to this assessment is forbidden")
    return {
        "status": "success",
        "data": AssessmentResponse.model_validate(assessment),
    }
