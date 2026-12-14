"""add consultations and assessments

Revision ID: 20261214_0001
Revises:
Create Date: 2026-12-14
"""

from alembic import op
import sqlalchemy as sa


revision = "20261214_0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "consultation_sessions",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("patient_id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("status", sa.Enum("active", "closed"), nullable=False, server_default="active"),
        sa.Column("shared_state", sa.JSON(), nullable=True),
        sa.Column("created_at", sa.TIMESTAMP(), server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.Column("updated_at", sa.TIMESTAMP(), server_default=sa.text("CURRENT_TIMESTAMP"), server_onupdate=sa.text("CURRENT_TIMESTAMP")),
        sa.ForeignKeyConstraint(["patient_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_consultation_sessions_patient_id", "consultation_sessions", ["patient_id"])

    op.create_table(
        "consultation_messages",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("session_id", sa.Integer(), nullable=False),
        sa.Column("sender_id", sa.Integer(), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("created_at", sa.TIMESTAMP(), server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.ForeignKeyConstraint(["session_id"], ["consultation_sessions.id"]),
        sa.ForeignKeyConstraint(["sender_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_consultation_messages_session_id", "consultation_messages", ["session_id"])

    op.create_table(
        "assessments",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("patient_id", sa.Integer(), nullable=False),
        sa.Column("assessment_type", sa.Enum("dental", "oral_screening"), nullable=False),
        sa.Column("status", sa.Enum("prepared", "pending_review", "reviewed"), nullable=False, server_default="prepared"),
        sa.Column("model_status", sa.String(length=100), nullable=False, server_default="integration_pending"),
        sa.Column("created_at", sa.TIMESTAMP(), server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.ForeignKeyConstraint(["patient_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_assessments_patient_id", "assessments", ["patient_id"])


def downgrade() -> None:
    op.drop_index("ix_assessments_patient_id", table_name="assessments")
    op.drop_table("assessments")
    op.drop_index("ix_consultation_messages_session_id", table_name="consultation_messages")
    op.drop_table("consultation_messages")
    op.drop_index("ix_consultation_sessions_patient_id", table_name="consultation_sessions")
    op.drop_table("consultation_sessions")
