"""Add password_hash for real auth and extend interests for seeker/owner workflow

Revision ID: 0002_real_auth_and_interests
Revises: 0001_initial_schema
Create Date: 2026-12-07 18:00:00.000000
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "0002_real_auth_and_interests"
down_revision: Union[str, None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("password_hash", sa.String(length=255), nullable=True))
    op.add_column("interests", sa.Column("sharing_type", sa.String(length=100), nullable=True))
    op.add_column("interests", sa.Column("move_in_date", sa.String(length=100), nullable=True))
    op.add_column(
        "interests",
        sa.Column("is_public_seeker", sa.Boolean(), nullable=False, server_default=sa.text("true")),
    )

    with op.get_context().autocommit_block():
        op.execute("ALTER TYPE intereststatus ADD VALUE IF NOT EXISTS 'ACCEPTED'")
        op.execute("ALTER TYPE intereststatus ADD VALUE IF NOT EXISTS 'VISIT_SCHEDULED'")
        op.execute("ALTER TYPE intereststatus ADD VALUE IF NOT EXISTS 'DECLINED'")


def downgrade() -> None:
    op.drop_column("interests", "is_public_seeker")
    op.drop_column("interests", "move_in_date")
    op.drop_column("interests", "sharing_type")
    op.drop_column("users", "password_hash")
