from sqlalchemy import inspect, select
from sqlalchemy.orm import Session

from app.models.clinical_tables import DoctorPatientAssignment


def assignment_table_exists(db: Session) -> bool:
    return inspect(db.bind).has_table("doctor_patient_assignments")


def doctor_is_assigned(db: Session, doctor_id: int, patient_id: int) -> bool:
    if not assignment_table_exists(db):
        return False
    assignment = db.scalar(
        select(DoctorPatientAssignment).where(
            DoctorPatientAssignment.doctor_id == doctor_id,
            DoctorPatientAssignment.patient_id == patient_id,
            DoctorPatientAssignment.status == "active",
        )
    )
    return assignment is not None
