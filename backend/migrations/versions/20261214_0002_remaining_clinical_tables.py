"""add remaining clinical tables

Revision ID: 20261214_0002
Revises: 20261214_0001
Create Date: 2026-12-14
"""

from alembic import op
import sqlalchemy as sa


revision = "20261214_0002"
down_revision = "20261214_0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    raise RuntimeError(
        "This revision requires approved manual MySQL execution of "
        "database/migrations/20261214_0002_remaining_clinical_tables.sql"
    )


def downgrade() -> None:
    pass
