from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.assignments import doctor_is_assigned
from app.core.auth import get_current_user, require_roles
from app.database.connection import get_db
from app.models.clinical import Assessment
from app.models.clinical_tables import ClinicalFinding
from app.models.user import User
from app.schemas.clinical import ClinicalReviewRequest
from app.services.audit import add_audit_entry


router = APIRouter(prefix="/api/doctor", tags=["Clinical Review"])


@router.put("/assessments/{assessment_id}/review")
def review_assessment(
    assessment_id: int,
    payload: ClinicalReviewRequest,
    db: Session = Depends(get_db),
    doctor: User = Depends(require_roles("doctor")),
):
    assessment = db.get(Assessment, assessment_id)
    if assessment is None:
        raise HTTPException(status_code=404, detail="Assessment not found")
    if not doctor_is_assigned(db, doctor.id, assessment.patient_id):
        raise HTTPException(status_code=403, detail="You are not assigned to this patient")

    finding = db.scalar(
        select(ClinicalFinding).where(ClinicalFinding.assessment_id == assessment.id)
    )
    if finding is None:
        finding = ClinicalFinding(
            assessment_id=assessment.id,
            reviewer_id=doctor.id,
        )
        db.add(finding)
    finding.reviewer_id = doctor.id
    finding.finding_status = "reviewed"
    finding.findings_json = payload.findings
    finding.doctor_notes = payload.doctor_notes.strip()
    assessment.status = "reviewed"
    add_audit_entry(
        db,
        doctor.id,
        "assessment_clinically_reviewed",
        "assessment",
        assessment.id,
    )
    db.commit()
    db.refresh(finding)
    return {
        "status": "success",
        "data": {
            "id": finding.id,
            "assessment_id": finding.assessment_id,
            "reviewer_id": finding.reviewer_id,
            "finding_status": finding.finding_status,
            "findings": finding.findings_json,
            "doctor_notes": finding.doctor_notes,
            "created_at": finding.created_at,
        },
    }


@router.get("/assessments/{assessment_id}/review")
def get_assessment_review(
    assessment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    assessment = db.get(Assessment, assessment_id)
    if assessment is None:
        raise HTTPException(status_code=404, detail="Assessment not found")
    if current_user.role == "patient" and assessment.patient_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access to this review is forbidden")
    if current_user.role == "doctor" and not doctor_is_assigned(
        db, current_user.id, assessment.patient_id
    ):
        raise HTTPException(status_code=403, detail="Access to this review is forbidden")
    if current_user.role not in {"patient", "doctor", "admin"}:
        raise HTTPException(status_code=403, detail="Role is not authorized")
    finding = db.scalar(
        select(ClinicalFinding).where(ClinicalFinding.assessment_id == assessment.id)
    )
    if finding is None:
        return {"status": "success", "data": None}
    return {
        "status": "success",
        "data": {
            "id": finding.id,
            "assessment_id": finding.assessment_id,
            "reviewer_id": finding.reviewer_id,
            "finding_status": finding.finding_status,
            "findings": finding.findings_json,
            "doctor_notes": finding.doctor_notes,
            "created_at": finding.created_at,
        },
    }
