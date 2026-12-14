from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session
from pathlib import Path

from app.core.auth import get_current_user, require_roles
from app.database.connection import get_db
from app.models.clinical import Assessment
from app.models.clinical_tables import OralScreeningImage
from app.models.user import User
from app.core.assignments import doctor_is_assigned
from app.schemas.assessments import AssessmentResponse
from app.services.image_upload import create_image_assessment


router = APIRouter(prefix="/api/oral-screening", tags=["Oral Screening"])


@router.post("/upload")
def upload_oral_screening_image(
    image: UploadFile = File(...),
    lesion_location: str | None = Form(default=None, max_length=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("patient")),
):
    assessment = create_image_assessment(
        db,
        current_user,
        image,
        "oral_screening",
        lesion_location=lesion_location,
    )
    return {
        "status": "success",
        "message": "Image prepared safely. AI screening unavailable until model integration.",
        "data": AssessmentResponse.model_validate(assessment),
    }


@router.get("/history")
def oral_screening_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    items = db.scalars(
        select(Assessment)
        .where(
            Assessment.patient_id == current_user.id,
            Assessment.assessment_type == "oral_screening",
        )
        .order_by(Assessment.created_at.desc())
    ).all()
    return {
        "status": "success",
        "data": [AssessmentResponse.model_validate(item) for item in items],
    }


@router.get("/images/{assessment_id}")
def get_oral_screening_image(
    assessment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    assessment = db.get(Assessment, assessment_id)
    if assessment is None or assessment.assessment_type != "oral_screening":
        raise HTTPException(status_code=404, detail="Oral screening image not found")
    if current_user.role == "patient" and assessment.patient_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access to this image is forbidden")
    if current_user.role == "doctor" and not doctor_is_assigned(db, current_user.id, assessment.patient_id):
        raise HTTPException(status_code=403, detail="Access to this image is forbidden")
    image = db.scalar(
        select(OralScreeningImage).where(
            OralScreeningImage.assessment_id == assessment_id
        )
    )
    if image is None:
        raise HTTPException(status_code=404, detail="Oral screening image file not found")
    root = (Path(__file__).resolve().parents[2] / "uploads").resolve()
    image_path = Path(image.storage_path).resolve()
    if not image_path.is_relative_to(root) or not image_path.is_file():
        raise HTTPException(status_code=404, detail="Oral screening image file not found")
    return FileResponse(
        image_path,
        filename=image.original_name,
        media_type=image.mime_type,
    )
