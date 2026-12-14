from sqlalchemy import (
    Column,
    Date,
    Enum,
    ForeignKey,
    Integer,
    String,
    Text,
    TIMESTAMP,
    JSON,
    Index,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.mysql import INTEGER as MYSQL_INTEGER
from app.database.connection import Base


class PatientProfile(Base):
    __tablename__ = "patient_profiles"
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", name="fk_patient_profiles_user"), nullable=False)
    date_of_birth = Column(Date, nullable=True)
    phone = Column(String(30), nullable=True)
    blood_group = Column(String(10), nullable=True)
    address = Column(Text, nullable=True)
    created_at = Column(TIMESTAMP, server_default=text("CURRENT_TIMESTAMP"))
    updated_at = Column(TIMESTAMP, server_default=text("CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"), server_onupdate=text("CURRENT_TIMESTAMP"))
    __table_args__ = (
        UniqueConstraint("user_id", name="uq_patient_profiles_user_id"),
    )


class DoctorProfile(Base):
    __tablename__ = "doctor_profiles"
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", name="fk_doctor_profiles_user"), nullable=False)
    registration_number = Column(String(100), nullable=True)
    specialization = Column(String(150), nullable=True)
    approved_by = Column(Integer, ForeignKey("users.id", name="fk_doctor_profiles_approved_by"), nullable=True)
    approved_at = Column(TIMESTAMP, nullable=True)
    created_at = Column(TIMESTAMP, server_default=text("CURRENT_TIMESTAMP"))
    updated_at = Column(TIMESTAMP, server_default=text("CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"), server_onupdate=text("CURRENT_TIMESTAMP"))
    __table_args__ = (
        UniqueConstraint("user_id", name="uq_doctor_profiles_user_id"),
    )


class DoctorPatientAssignment(Base):
    __tablename__ = "doctor_patient_assignments"
    id = Column(Integer, primary_key=True, autoincrement=True)
    doctor_id = Column(Integer, ForeignKey("users.id", name="fk_assignment_doctor"), nullable=False)
    patient_id = Column(Integer, ForeignKey("users.id", name="fk_assignment_patient"), nullable=False)
    assigned_by = Column(Integer, ForeignKey("users.id", name="fk_assignment_assigned_by"), nullable=True)
    status = Column(Enum("active", "revoked"), nullable=False, server_default="active")
    created_at = Column(TIMESTAMP, server_default=text("CURRENT_TIMESTAMP"))
    updated_at = Column(TIMESTAMP, server_default=text("CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"), server_onupdate=text("CURRENT_TIMESTAMP"))
    __table_args__ = (
        UniqueConstraint("doctor_id", "patient_id", name="uq_doctor_patient_assignment"),
        Index("ix_assignments_patient_id", "patient_id"),
    )


class MedicalHistory(Base):
    __tablename__ = "medical_histories"
    id = Column(Integer, primary_key=True, autoincrement=True)
    patient_id = Column(Integer, ForeignKey("users.id", name="fk_medical_history_patient"), nullable=False)
    allergies = Column(Text, nullable=True)
    medications = Column(Text, nullable=True)
    conditions = Column(Text, nullable=True)
    dental_history = Column(Text, nullable=True)
    updated_by = Column(Integer, ForeignKey("users.id", name="fk_medical_history_updated_by"), nullable=True)
    created_at = Column(TIMESTAMP, server_default=text("CURRENT_TIMESTAMP"))
    updated_at = Column(TIMESTAMP, server_default=text("CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"), server_onupdate=text("CURRENT_TIMESTAMP"))
    __table_args__ = (
        UniqueConstraint("patient_id", name="uq_medical_history_patient"),
    )


class DentalImage(Base):
    __tablename__ = "dental_images"
    id = Column(Integer, primary_key=True, autoincrement=True)
    patient_id = Column(Integer, ForeignKey("users.id", name="fk_dental_images_patient"), nullable=False)
    assessment_id = Column(Integer, ForeignKey("assessments.id", name="fk_dental_images_assessment"), nullable=True)
    image_type = Column(Enum("intraoral", "panoramic"), nullable=False)
    original_name = Column(String(255), nullable=False)
    stored_name = Column(String(255), nullable=False)
    mime_type = Column(String(100), nullable=False)
    size_bytes = Column(MYSQL_INTEGER(unsigned=True), nullable=False)
    storage_path = Column(String(500), nullable=False)
    created_at = Column(TIMESTAMP, server_default=text("CURRENT_TIMESTAMP"))
    __table_args__ = (
        Index("ix_dental_images_patient_id", "patient_id"),
        Index("ix_dental_images_assessment_id", "assessment_id"),
    )


class OralScreeningImage(Base):
    __tablename__ = "oral_screening_images"
    id = Column(Integer, primary_key=True, autoincrement=True)
    patient_id = Column(Integer, ForeignKey("users.id", name="fk_oral_images_patient"), nullable=False)
    assessment_id = Column(Integer, ForeignKey("assessments.id", name="fk_oral_images_assessment"), nullable=True)
    lesion_location = Column(String(100), nullable=True)
    original_name = Column(String(255), nullable=False)
    stored_name = Column(String(255), nullable=False)
    mime_type = Column(String(100), nullable=False)
    size_bytes = Column(MYSQL_INTEGER(unsigned=True), nullable=False)
    storage_path = Column(String(500), nullable=False)
    created_at = Column(TIMESTAMP, server_default=text("CURRENT_TIMESTAMP"))
    __table_args__ = (
        Index("ix_oral_images_patient_id", "patient_id"),
        Index("ix_oral_images_assessment_id", "assessment_id"),
    )


class ClinicalFinding(Base):
    __tablename__ = "clinical_findings"
    id = Column(Integer, primary_key=True, autoincrement=True)
    assessment_id = Column(Integer, ForeignKey("assessments.id", name="fk_findings_assessment"), nullable=False)
    reviewer_id = Column(Integer, ForeignKey("users.id", name="fk_findings_reviewer"), nullable=True)
    finding_status = Column(Enum("pending_review", "reviewed", "approved"), nullable=False, server_default="pending_review")
    findings_json = Column(JSON, nullable=True)
    doctor_notes = Column(Text, nullable=True)
    created_at = Column(TIMESTAMP, server_default=text("CURRENT_TIMESTAMP"))
    updated_at = Column(TIMESTAMP, server_default=text("CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"), server_onupdate=text("CURRENT_TIMESTAMP"))
    __table_args__ = (
        Index("ix_findings_assessment_id", "assessment_id"),
    )


class Report(Base):
    __tablename__ = "reports"
    id = Column(Integer, primary_key=True, autoincrement=True)
    patient_id = Column(Integer, ForeignKey("users.id", name="fk_reports_patient"), nullable=False)
    assessment_id = Column(Integer, ForeignKey("assessments.id", name="fk_reports_assessment"), nullable=True)
    created_by = Column(Integer, ForeignKey("users.id", name="fk_reports_creator"), nullable=False)
    title = Column(String(200), nullable=False)
    report_status = Column(Enum("draft", "ready", "reviewed"), nullable=False, server_default="draft")
    content_json = Column(JSON, nullable=True)
    created_at = Column(TIMESTAMP, server_default=text("CURRENT_TIMESTAMP"))
    updated_at = Column(TIMESTAMP, server_default=text("CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"), server_onupdate=text("CURRENT_TIMESTAMP"))
    __table_args__ = (
        Index("ix_reports_patient_id", "patient_id"),
        Index("ix_reports_assessment_id", "assessment_id"),
    )


class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, autoincrement=True)
    actor_id = Column(Integer, ForeignKey("users.id", name="fk_audit_actor"), nullable=True)
    action = Column(String(100), nullable=False)
    entity_type = Column(String(100), nullable=True)
    entity_id = Column(Integer, nullable=True)
    details_json = Column(JSON, nullable=True)
    created_at = Column(TIMESTAMP, server_default=text("CURRENT_TIMESTAMP"))
    __table_args__ = (
        Index("ix_audit_logs_actor_id", "actor_id"),
        Index("ix_audit_logs_created_at", "created_at"),
    )
