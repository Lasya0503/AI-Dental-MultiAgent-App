-- DentaAI migration 20261214_0002_remaining_clinical_tables
-- Additive only. Do not execute until separately approved.
-- This script does not alter or delete existing users or existing 20261214_0001 tables.

USE dental_ai_system;

DELIMITER //

DROP PROCEDURE IF EXISTS apply_dentaai_20261214_0002//

CREATE PROCEDURE apply_dentaai_20261214_0002()
BEGIN
    DECLARE revision_count INT DEFAULT 0;
    DECLARE revision_value VARCHAR(32) DEFAULT NULL;
    DECLARE existing_new_table_count INT DEFAULT 0;
    DECLARE created_table_count INT DEFAULT 0;
    DECLARE expected_fk_count INT DEFAULT 18;
    DECLARE actual_fk_count INT DEFAULT 0;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        RESIGNAL;
    END;

    SELECT COUNT(*) INTO revision_count
    FROM alembic_version;

    IF revision_count <> 1 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Migration 20261214_0002 requires exactly one Alembic revision';
    END IF;

    SELECT version_num INTO revision_value
    FROM alembic_version
    LIMIT 1;

    IF revision_value <> '20261214_0001' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Migration 20261214_0002 must follow 20261214_0001';
    END IF;

    SELECT COUNT(*) INTO existing_new_table_count
    FROM information_schema.tables
    WHERE table_schema = DATABASE()
      AND table_name IN (
          'patient_profiles',
          'doctor_profiles',
          'doctor_patient_assignments',
          'medical_histories',
          'dental_images',
          'oral_screening_images',
          'clinical_findings',
          'reports',
          'audit_logs'
      );

    IF existing_new_table_count <> 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'One or more 20261214_0002 tables already exist';
    END IF;

CREATE TABLE patient_profiles (
    id INT NOT NULL AUTO_INCREMENT,
    user_id INT NOT NULL,
    date_of_birth DATE NULL,
    phone VARCHAR(30) NULL,
    blood_group VARCHAR(10) NULL,
    address TEXT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_patient_profiles_user_id (user_id),
    CONSTRAINT fk_patient_profiles_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE doctor_profiles (
    id INT NOT NULL AUTO_INCREMENT,
    user_id INT NOT NULL,
    registration_number VARCHAR(100) NULL,
    specialization VARCHAR(150) NULL,
    approved_by INT NULL,
    approved_at TIMESTAMP NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_doctor_profiles_user_id (user_id),
    CONSTRAINT fk_doctor_profiles_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_doctor_profiles_approved_by FOREIGN KEY (approved_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE doctor_patient_assignments (
    id INT NOT NULL AUTO_INCREMENT,
    doctor_id INT NOT NULL,
    patient_id INT NOT NULL,
    assigned_by INT NULL,
    status ENUM('active', 'revoked') NOT NULL DEFAULT 'active',
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_doctor_patient_assignment (doctor_id, patient_id),
    INDEX ix_assignments_patient_id (patient_id),
    CONSTRAINT fk_assignment_doctor FOREIGN KEY (doctor_id) REFERENCES users(id),
    CONSTRAINT fk_assignment_patient FOREIGN KEY (patient_id) REFERENCES users(id),
    CONSTRAINT fk_assignment_assigned_by FOREIGN KEY (assigned_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE medical_histories (
    id INT NOT NULL AUTO_INCREMENT,
    patient_id INT NOT NULL,
    allergies TEXT NULL,
    medications TEXT NULL,
    conditions TEXT NULL,
    dental_history TEXT NULL,
    updated_by INT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_medical_history_patient (patient_id),
    CONSTRAINT fk_medical_history_patient FOREIGN KEY (patient_id) REFERENCES users(id),
    CONSTRAINT fk_medical_history_updated_by FOREIGN KEY (updated_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE dental_images (
    id INT NOT NULL AUTO_INCREMENT,
    patient_id INT NOT NULL,
    assessment_id INT NULL,
    image_type ENUM('intraoral', 'panoramic') NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    stored_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    size_bytes INT UNSIGNED NOT NULL,
    storage_path VARCHAR(500) NOT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX ix_dental_images_patient_id (patient_id),
    INDEX ix_dental_images_assessment_id (assessment_id),
    CONSTRAINT fk_dental_images_patient FOREIGN KEY (patient_id) REFERENCES users(id),
    CONSTRAINT fk_dental_images_assessment FOREIGN KEY (assessment_id) REFERENCES assessments(id)
) ENGINE=InnoDB;

CREATE TABLE oral_screening_images (
    id INT NOT NULL AUTO_INCREMENT,
    patient_id INT NOT NULL,
    assessment_id INT NULL,
    lesion_location VARCHAR(100) NULL,
    original_name VARCHAR(255) NOT NULL,
    stored_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    size_bytes INT UNSIGNED NOT NULL,
    storage_path VARCHAR(500) NOT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX ix_oral_images_patient_id (patient_id),
    INDEX ix_oral_images_assessment_id (assessment_id),
    CONSTRAINT fk_oral_images_patient FOREIGN KEY (patient_id) REFERENCES users(id),
    CONSTRAINT fk_oral_images_assessment FOREIGN KEY (assessment_id) REFERENCES assessments(id)
) ENGINE=InnoDB;

CREATE TABLE clinical_findings (
    id INT NOT NULL AUTO_INCREMENT,
    assessment_id INT NOT NULL,
    reviewer_id INT NULL,
    finding_status ENUM('pending_review', 'reviewed', 'approved') NOT NULL DEFAULT 'pending_review',
    findings_json JSON NULL,
    doctor_notes TEXT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX ix_findings_assessment_id (assessment_id),
    CONSTRAINT fk_findings_assessment FOREIGN KEY (assessment_id) REFERENCES assessments(id),
    CONSTRAINT fk_findings_reviewer FOREIGN KEY (reviewer_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE reports (
    id INT NOT NULL AUTO_INCREMENT,
    patient_id INT NOT NULL,
    assessment_id INT NULL,
    created_by INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    report_status ENUM('draft', 'ready', 'reviewed') NOT NULL DEFAULT 'draft',
    content_json JSON NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX ix_reports_patient_id (patient_id),
    INDEX ix_reports_assessment_id (assessment_id),
    CONSTRAINT fk_reports_patient FOREIGN KEY (patient_id) REFERENCES users(id),
    CONSTRAINT fk_reports_assessment FOREIGN KEY (assessment_id) REFERENCES assessments(id),
    CONSTRAINT fk_reports_creator FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE audit_logs (
    id INT NOT NULL AUTO_INCREMENT,
    actor_id INT NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100) NULL,
    entity_id INT NULL,
    details_json JSON NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX ix_audit_logs_actor_id (actor_id),
    INDEX ix_audit_logs_created_at (created_at),
    CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES users(id)
) ENGINE=InnoDB;

    SELECT COUNT(*) INTO created_table_count
    FROM information_schema.tables
    WHERE table_schema = DATABASE()
      AND table_name IN (
          'patient_profiles',
          'doctor_profiles',
          'doctor_patient_assignments',
          'medical_histories',
          'dental_images',
          'oral_screening_images',
          'clinical_findings',
          'reports',
          'audit_logs'
      );

    IF created_table_count <> 9 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Schema verification failed: not all nine tables were created';
    END IF;

    SELECT COUNT(*) INTO actual_fk_count
    FROM information_schema.table_constraints
    WHERE constraint_schema = DATABASE()
      AND constraint_type = 'FOREIGN KEY'
      AND table_name IN (
          'patient_profiles',
          'doctor_profiles',
          'doctor_patient_assignments',
          'medical_histories',
          'dental_images',
          'oral_screening_images',
          'clinical_findings',
          'reports',
          'audit_logs'
      );

    IF actual_fk_count <> expected_fk_count THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Schema verification failed: foreign key count mismatch';
    END IF;

    UPDATE alembic_version
    SET version_num = '20261214_0002'
    WHERE version_num = '20261214_0001';

    IF ROW_COUNT() <> 1 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Revision update failed';
    END IF;

    SELECT
        '20261214_0002' AS revision_num,
        created_table_count AS verified_new_tables,
        actual_fk_count AS verified_foreign_keys;
END//

DELIMITER ;

CALL apply_dentaai_20261214_0002();

DROP PROCEDURE apply_dentaai_20261214_0002;
