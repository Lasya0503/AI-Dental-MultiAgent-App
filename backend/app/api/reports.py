from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.assignments import doctor_is_assigned
from app.core.auth import get_current_user, require_roles
from app.database.connection import get_db
from app.models.clinical import Assessment
from app.models.clinical_tables import Report
from app.models.user import User
from app.schemas.clinical import ReportCreateRequest, ReportResponse
from app.services.audit import add_audit_entry


router = APIRouter(prefix="/api/reports", tags=["Reports"])


def _can_access_report(db: Session, user: User, report: Report) -> bool:
    if user.role == "admin":
        return True
    if user.role == "patient":
        return report.patient_id == user.id
    if user.role == "doctor":
        return doctor_is_assigned(db, user.id, report.patient_id)
    return False


@router.post("", status_code=status.HTTP_201_CREATED)
def create_report(
    payload: ReportCreateRequest,
    db: Session = Depends(get_db),
    clinician: User = Depends(require_roles("doctor", "admin")),
):
    patient = db.get(User, payload.patient_id)
    if patient is None or patient.role != "patient":
        raise HTTPException(status_code=404, detail="Patient not found")
    if clinician.role == "doctor" and not doctor_is_assigned(
        db, clinician.id, patient.id
    ):
        raise HTTPException(status_code=403, detail="You are not assigned to this patient")
    if payload.assessment_id is not None:
        assessment = db.get(Assessment, payload.assessment_id)
        if assessment is None or assessment.patient_id != patient.id:
            raise HTTPException(
                status_code=422,
                detail="Assessment does not belong to this patient",
            )
    report = Report(
        patient_id=patient.id,
        assessment_id=payload.assessment_id,
        created_by=clinician.id,
        title=payload.title.strip(),
        report_status="draft",
        content_json=payload.content,
    )
    db.add(report)
    db.flush()
    add_audit_entry(db, clinician.id, "clinical_report_created", "report", report.id)
    db.commit()
    db.refresh(report)
    return {"status": "success", "data": ReportResponse.model_validate(report)}


@router.get("")
def list_reports(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Report)
    if current_user.role == "patient":
        query = query.where(Report.patient_id == current_user.id)
    elif current_user.role == "doctor":
        from app.models.clinical_tables import DoctorPatientAssignment

        patient_ids = select(DoctorPatientAssignment.patient_id).where(
            DoctorPatientAssignment.doctor_id == current_user.id,
            DoctorPatientAssignment.status == "active",
        )
        query = query.where(Report.patient_id.in_(patient_ids))
    elif current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Role is not authorized")
    reports = db.scalars(query.order_by(Report.created_at.desc())).all()
    return {
        "status": "success",
        "data": [ReportResponse.model_validate(item) for item in reports],
    }


@router.get("/{report_id}")
def get_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    report = db.get(Report, report_id)
    if report is None:
        raise HTTPException(status_code=404, detail="Report not found")
    if not _can_access_report(db, current_user, report):
        raise HTTPException(status_code=403, detail="Access to this report is forbidden")
    return {"status": "success", "data": ReportResponse.model_validate(report)}


@router.patch("/{report_id}/status")
def update_report_status(
    report_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    clinician: User = Depends(require_roles("doctor", "admin")),
):
    report = db.get(Report, report_id)
    if report is None:
        raise HTTPException(status_code=404, detail="Report not found")
    if clinician.role == "doctor" and not doctor_is_assigned(
        db, clinician.id, report.patient_id
    ):
        raise HTTPException(status_code=403, detail="You are not assigned to this patient")
    report_status = payload.get("report_status")
    if report_status not in {"draft", "ready", "reviewed"}:
        raise HTTPException(status_code=422, detail="Invalid report status")
    report.report_status = report_status
    add_audit_entry(db, clinician.id, "clinical_report_status_changed", "report", report.id)
    db.commit()
    db.refresh(report)
    return {"status": "success", "data": ReportResponse.model_validate(report)}


@router.get("/admin/audit-logs")
def list_audit_logs(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    from app.models.clinical_tables import AuditLog

    logs = db.scalars(
        select(AuditLog).order_by(AuditLog.created_at.desc()).limit(200)
    ).all()
    return {
        "status": "success",
        "data": [
            {
                "id": item.id,
                "actor_id": item.actor_id,
                "action": item.action,
                "entity_type": item.entity_type,
                "entity_id": item.entity_id,
                "created_at": item.created_at,
            }
            for item in logs
        ],
    }
