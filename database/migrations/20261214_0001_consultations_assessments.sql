-- DentaAI migration 20261214_0001_consultations_assessments
-- Reviewed additive migration for MySQL.
-- Run manually with an authorized MySQL Workbench administrator account.
-- This script does not alter or delete the users table or existing users data.

USE dental_ai_system;

-- Alembic tracks revisions only after the DDL in this revision succeeds.
CREATE TABLE IF NOT EXISTS alembic_version (
    version_num VARCHAR(32) NOT NULL,
    CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS consultation_sessions (
    id INT NOT NULL AUTO_INCREMENT,
    patient_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    status ENUM('active', 'closed') NOT NULL DEFAULT 'active',
    shared_state JSON NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_consultation_sessions_patient
        FOREIGN KEY (patient_id) REFERENCES users(id),
    INDEX ix_consultation_sessions_patient_id (patient_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS consultation_messages (
    id INT NOT NULL AUTO_INCREMENT,
    session_id INT NOT NULL,
    sender_id INT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_consultation_messages_session
        FOREIGN KEY (session_id) REFERENCES consultation_sessions(id),
    CONSTRAINT fk_consultation_messages_sender
        FOREIGN KEY (sender_id) REFERENCES users(id),
    INDEX ix_consultation_messages_session_id (session_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS assessments (
    id INT NOT NULL AUTO_INCREMENT,
    patient_id INT NOT NULL,
    assessment_type ENUM('dental', 'oral_screening') NOT NULL,
    status ENUM('prepared', 'pending_review', 'reviewed')
        NOT NULL DEFAULT 'prepared',
    model_status VARCHAR(100) NOT NULL DEFAULT 'integration_pending',
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_assessments_patient
        FOREIGN KEY (patient_id) REFERENCES users(id),
    INDEX ix_assessments_patient_id (patient_id)
) ENGINE=InnoDB;

-- Record this revision only after all three tables and their constraints/indexes exist.
INSERT INTO alembic_version (version_num)
SELECT '20261214_0001'
WHERE NOT EXISTS (
    SELECT 1
    FROM alembic_version
    WHERE version_num = '20261214_0001'
);

-- Verification queries
SHOW CREATE TABLE consultation_sessions;
SHOW CREATE TABLE consultation_messages;
SHOW CREATE TABLE assessments;
SELECT version_num FROM alembic_version;
SELECT COUNT(*) AS user_row_count FROM users;
