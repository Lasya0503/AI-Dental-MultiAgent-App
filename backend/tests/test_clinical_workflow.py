from io import BytesIO
from uuid import uuid4

from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import select

from app.core.security import hash_password
from app.database.connection import SessionLocal, engine
from app.main import app
from app.models.clinical import Assessment, ConsultationMessage, ConsultationSession
from app.models.clinical_tables import (
    AuditLog,
    ClinicalFinding,
    DentalImage,
    DoctorPatientAssignment,
    DoctorProfile,
    MedicalHistory,
    OralScreeningImage,
    PatientProfile,
    Report,
)
from app.models.user import User


def _png_bytes() -> bytes:
    output = BytesIO()
    Image.new("RGB", (4, 4), color=(45, 130, 120)).save(output, format="PNG")
    return output.getvalue()


def test_patient_doctor_admin_workflow_and_data_isolation():
    suffix = uuid4().hex
    patient_email = f"patient-{suffix}@example.com"
    second_patient_email = f"second-{suffix}@example.com"
    doctor_email = f"doctor-{suffix}@example.com"
    admin_email = f"admin-{suffix}@example.com"
    test_emails = {patient_email, second_patient_email, doctor_email, admin_email}
    stored_files: list[str] = []

    with TestClient(app) as patient_client, TestClient(app) as second_patient_client, TestClient(app) as doctor_client, TestClient(app) as admin_client:
        try:
            for client, email, name in (
                (patient_client, patient_email, "Integration Patient"),
                (second_patient_client, second_patient_email, "Second Patient"),
                (doctor_client, doctor_email, "Doctor Applicant"),
            ):
                response = client.post(
                    "/api/auth/register",
                    json={
                        "full_name": name,
                        "email": email,
                        "password": "SyntheticPassword123!",
                        "confirm_password": "SyntheticPassword123!",
                    },
                )
                assert response.status_code == 201
                assert response.json()["data"]["role"] == "patient"
                assert "httponly" in response.headers["set-cookie"].lower()

            patient_id = patient_client.get("/api/auth/me").json()["data"]["id"]
            second_patient_id = second_patient_client.get("/api/auth/me").json()["data"]["id"]
            doctor_user_id = doctor_client.get("/api/auth/me").json()["data"]["id"]

            profile_response = patient_client.put(
                "/api/patients/me",
                json={
                    "full_name": "Updated Integration Patient",
                    "date_of_birth": "2000-01-02",
                    "phone": "555-0101",
                    "blood_group": "O+",
                    "address": "Synthetic test address",
                },
            )
            assert profile_response.status_code == 200
            assert profile_response.json()["data"]["user"]["full_name"] == "Updated Integration Patient"
            profile_id = profile_response.json()["data"]["profile"]["id"]

            history_response = patient_client.put(
                "/api/patients/me/medical-history",
                json={
                    "allergies": "Synthetic allergy note",
                    "medications": "None reported",
                    "conditions": "Test-only condition",
                    "dental_history": "Test-only dental history",
                },
            )
            assert history_response.status_code == 200
            history_id = history_response.json()["data"]["id"]

            application = doctor_client.post(
                "/api/doctors/apply",
                json={
                    "registration_number": f"TEST-{suffix[:10]}",
                    "specialization": "Dental research",
                },
            )
            assert application.status_code == 201

            admin_id = None
            with SessionLocal() as db:
                admin = User(
                    full_name="Synthetic Administrator",
                    email=admin_email,
                    password_hash=hash_password("SyntheticAdminPassword123!"),
                    role="admin",
                    is_active=True,
                )
                db.add(admin)
                db.commit()
                db.refresh(admin)
                admin_id = admin.id

            admin_login = admin_client.post(
                "/api/auth/login",
                json={"email": admin_email, "password": "SyntheticAdminPassword123!"},
            )
            assert admin_login.status_code == 200
            assert admin_client.get("/api/admin/users").status_code == 200
            assert patient_client.get("/api/admin/users").status_code == 403

            pending = admin_client.get("/api/admin/doctors/pending")
            assert pending.status_code == 200
            assert any(row["user_id"] == doctor_user_id for row in pending.json()["data"])
            approval = admin_client.post(f"/api/admin/doctors/{doctor_user_id}/approve")
            assert approval.status_code == 200
            assert approval.json()["data"]["role"] == "doctor"

            assignment = admin_client.post(
                "/api/admin/assignments",
                json={"doctor_id": doctor_user_id, "patient_id": patient_id},
            )
            assert assignment.status_code == 201
            assignment_id = assignment.json()["data"]["id"]
            assignment_audit = admin_client.get("/api/reports/admin/audit-logs")
            assert assignment_audit.status_code == 200
            assert any(
                item["action"] == "doctor_patient_assigned"
                and item["entity_id"] == assignment_id
                for item in assignment_audit.json()["data"]
            )
            doctor_login = doctor_client.post(
                "/api/auth/login",
                json={"email": doctor_email, "password": "SyntheticPassword123!"},
            )
            assert doctor_login.status_code == 200
            assert doctor_client.get("/api/doctor/patients").json()["data"][0]["id"] == patient_id

            assessment_response = patient_client.post(
                "/api/assessments",
                json={"assessment_type": "dental"},
            )
            assert assessment_response.status_code == 201
            assessment_id = assessment_response.json()["data"]["id"]
            assert second_patient_client.get(f"/api/assessments/{assessment_id}").status_code == 403
            assert doctor_client.get(f"/api/assessments/{assessment_id}").status_code == 200

            consultation_response = patient_client.post(
                "/api/consultations",
                json={"title": "Synthetic test consultation"},
            )
            assert consultation_response.status_code == 201
            consultation_id = consultation_response.json()["data"]["id"]
            assert second_patient_client.get(f"/api/consultations/{consultation_id}").status_code == 403
            assert doctor_client.get(f"/api/consultations/{consultation_id}").status_code == 200
            message_response = patient_client.post(
                f"/api/consultations/{consultation_id}/messages",
                json={"content": "Synthetic patient message"},
            )
            assert message_response.status_code == 201
            state_response = patient_client.put(
                f"/api/consultations/{consultation_id}/state",
                json={"state": {"symptoms": ["synthetic symptom"], "workflow_status": "intake"}},
            )
            assert state_response.status_code == 200
            assert state_response.json()["data"]["shared_state"]["workflow_status"] == "intake"

            image_bytes = _png_bytes()
            dental_upload = patient_client.post(
                "/api/dental/upload",
                data={"image_type": "panoramic"},
                files={"image": ("../../synthetic-xray.png", image_bytes, "image/png")},
            )
            assert dental_upload.status_code == 200, dental_upload.text
            dental_assessment_id = dental_upload.json()["data"]["id"]
            dental_image_response = patient_client.get(
                f"/api/dental/images/{dental_assessment_id}"
            )
            assert dental_image_response.status_code == 200
            assert dental_image_response.content == image_bytes
            assert second_patient_client.get(
                f"/api/dental/images/{dental_assessment_id}"
            ).status_code == 403
            assert doctor_client.get(
                f"/api/dental/images/{dental_assessment_id}"
            ).status_code == 200

            oral_upload = patient_client.post(
                "/api/oral-screening/upload",
                data={"lesion_location": "tongue"},
                files={"image": ("synthetic-oral.png", image_bytes, "image/png")},
            )
            assert oral_upload.status_code == 200, oral_upload.text
            oral_assessment_id = oral_upload.json()["data"]["id"]
            assert patient_client.get(
                f"/api/oral-screening/images/{oral_assessment_id}"
            ).status_code == 200

            with SessionLocal() as db:
                stored_files.extend(
                    db.scalars(
                        select(DentalImage.storage_path).where(
                            DentalImage.assessment_id == dental_assessment_id
                        )
                    ).all()
                )
                stored_files.extend(
                    db.scalars(
                        select(OralScreeningImage.storage_path).where(
                            OralScreeningImage.assessment_id == oral_assessment_id
                        )
                    ).all()
                )
                assert db.scalar(select(DentalImage).where(DentalImage.assessment_id == dental_assessment_id)).image_type == "panoramic"
                assert db.scalar(select(OralScreeningImage).where(OralScreeningImage.assessment_id == oral_assessment_id)).lesion_location == "tongue"

            doctor_history = doctor_client.get(f"/api/patients/{patient_id}/medical-history")
            assert doctor_history.status_code == 200
            assert doctor_history.json()["data"]["id"] == history_id
            assert second_patient_client.get(f"/api/patients/{patient_id}/medical-history").status_code == 403

            review_response = doctor_client.put(
                f"/api/doctor/assessments/{assessment_id}/review",
                json={
                    "findings": {"clinician_observations": "Synthetic clinician note"},
                    "doctor_notes": "Synthetic review notes",
                },
            )
            assert review_response.status_code == 200
            assert review_response.json()["data"]["finding_status"] == "reviewed"

            report_response = doctor_client.post(
                "/api/reports",
                json={
                    "patient_id": patient_id,
                    "assessment_id": assessment_id,
                    "title": "Synthetic clinician report",
                    "content": {"clinician_report": "Synthetic report content"},
                },
            )
            assert report_response.status_code == 201
            report_id = report_response.json()["data"]["id"]
            assert patient_client.get(f"/api/reports/{report_id}").status_code == 200
            assert second_patient_client.get(f"/api/reports/{report_id}").status_code == 403
            assert admin_client.get("/api/reports/admin/audit-logs").status_code == 200

            revoke = admin_client.patch(f"/api/admin/assignments/{assignment_id}/revoke")
            assert revoke.status_code == 200
            assert doctor_client.get("/api/doctor/patients").json()["data"] == []
            assert doctor_client.get(f"/api/assessments/{assessment_id}").status_code == 403
            assert doctor_client.get(f"/api/consultations/{consultation_id}").status_code == 403
            assert doctor_client.get(
                f"/api/dental/images/{dental_assessment_id}"
            ).status_code == 403
            assert doctor_client.get(f"/api/reports/{report_id}").status_code == 403

            logout = patient_client.post("/api/auth/logout")
            assert logout.status_code == 200
            assert patient_client.get("/api/auth/me").status_code == 401
            assert profile_id > 0
            assert second_patient_id != patient_id
        finally:
            _cleanup_test_data(test_emails, stored_files)


def _cleanup_test_data(emails: set[str], stored_files: list[str]) -> None:
    from pathlib import Path

    for path in stored_files:
        Path(path).unlink(missing_ok=True)

    with SessionLocal() as db:
        users = db.scalars(select(User).where(User.email.in_(emails))).all()
        user_ids = [user.id for user in users]
        if not user_ids:
            return
        assessment_ids = db.scalars(
            select(Assessment.id).where(Assessment.patient_id.in_(user_ids))
        ).all()
        consultation_ids = db.scalars(
            select(ConsultationSession.id).where(
                ConsultationSession.patient_id.in_(user_ids)
            )
        ).all()
        report_ids = db.scalars(
            select(Report.id).where(
                (Report.patient_id.in_(user_ids))
                | (Report.created_by.in_(user_ids))
            )
        ).all()
        if report_ids:
            db.query(Report).filter(Report.id.in_(report_ids)).delete(synchronize_session=False)
        if assessment_ids:
            db.query(ClinicalFinding).filter(ClinicalFinding.assessment_id.in_(assessment_ids)).delete(synchronize_session=False)
        db.query(DentalImage).filter(DentalImage.patient_id.in_(user_ids)).delete(synchronize_session=False)
        db.query(OralScreeningImage).filter(OralScreeningImage.patient_id.in_(user_ids)).delete(synchronize_session=False)
        if consultation_ids:
            db.query(ConsultationMessage).filter(ConsultationMessage.session_id.in_(consultation_ids)).delete(synchronize_session=False)
            db.query(ConsultationSession).filter(ConsultationSession.id.in_(consultation_ids)).delete(synchronize_session=False)
        if assessment_ids:
            db.query(Assessment).filter(Assessment.id.in_(assessment_ids)).delete(synchronize_session=False)
        db.query(MedicalHistory).filter(MedicalHistory.patient_id.in_(user_ids)).delete(synchronize_session=False)
        db.query(PatientProfile).filter(PatientProfile.user_id.in_(user_ids)).delete(synchronize_session=False)
        db.query(DoctorPatientAssignment).filter(
            (DoctorPatientAssignment.doctor_id.in_(user_ids))
            | (DoctorPatientAssignment.patient_id.in_(user_ids))
            | (DoctorPatientAssignment.assigned_by.in_(user_ids))
        ).delete(synchronize_session=False)
        db.query(DoctorProfile).filter(
            (DoctorProfile.user_id.in_(user_ids))
            | (DoctorProfile.approved_by.in_(user_ids))
        ).delete(synchronize_session=False)
        db.query(AuditLog).filter(AuditLog.actor_id.in_(user_ids)).delete(synchronize_session=False)
        db.query(User).filter(User.id.in_(user_ids)).delete(synchronize_session=False)
        db.commit()
