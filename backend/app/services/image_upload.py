from pathlib import Path

from fastapi import HTTPException, UploadFile, status
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.file_storage import (
    remove_saved_image,
    save_assessment_image,
    validate_image,
)
from app.models.clinical import Assessment
from app.models.clinical_tables import DentalImage, OralScreeningImage
from app.models.user import User
from app.services.audit import add_audit_entry


def create_image_assessment(
    db: Session,
    patient: User,
    upload: UploadFile,
    assessment_type: str,
    image_type: str | None = None,
    lesion_location: str | None = None,
) -> Assessment:
    content, extension = validate_image(upload)
    if assessment_type == "dental" and image_type not in {"intraoral", "panoramic"}:
        raise HTTPException(status_code=422, detail="Choose intraoral or panoramic image type")

    assessment = Assessment(
        patient_id=patient.id,
        assessment_type=assessment_type,
        status="prepared",
        model_status="integration_pending",
    )
    path: str | None = None
    try:
        db.add(assessment)
        db.flush()
        module = "dental" if assessment_type == "dental" else "oral-screening"
        path = save_assessment_image(module, assessment.id, content, extension)
        image_data = {
            "patient_id": patient.id,
            "assessment_id": assessment.id,
            "original_name": Path(upload.filename or "image").name[:255],
            "stored_name": Path(path).name,
            "mime_type": upload.content_type or "application/octet-stream",
            "size_bytes": len(content),
            "storage_path": path,
        }
        if assessment_type == "dental":
            db.add(DentalImage(**image_data, image_type=image_type))
        else:
            db.add(OralScreeningImage(**image_data, lesion_location=lesion_location))
        add_audit_entry(
            db,
            patient.id,
            f"{assessment_type}_image_uploaded",
            "assessment",
            assessment.id,
        )
        db.commit()
        db.refresh(assessment)
        return assessment
    except OSError as exc:
        db.rollback()
        remove_saved_image(path)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Medical image could not be stored",
        ) from exc
    except SQLAlchemyError as exc:
        db.rollback()
        remove_saved_image(path)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Medical image metadata could not be persisted",
        ) from exc
