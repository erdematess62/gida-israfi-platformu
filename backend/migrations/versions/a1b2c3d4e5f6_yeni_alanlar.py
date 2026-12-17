"""işletme açıklaması/fotoğrafı, ambalaj durumu, yorum yanıtı ve fotoğrafları, ayarlar tablosu

Revision ID: a1b2c3d4e5f6
Revises: edb6c301bc28
"""
from alembic import op
import sqlalchemy as sa

revision = "a1b2c3d4e5f6"
down_revision = "edb6c301bc28"
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.add_column("businesses", sa.Column("loc_exact", sa.Boolean(), nullable=False, server_default=sa.false()))
    op.add_column("businesses", sa.Column("description", sa.Text(), nullable=False, server_default=""))
    op.add_column("businesses", sa.Column("photo", sa.String(300), nullable=False, server_default=""))
    op.add_column("food_listings", sa.Column("package_state", sa.String(10), nullable=False, server_default=""))
    op.add_column("reviews", sa.Column("photos", sa.JSON(), nullable=False, server_default="[]"))
    op.add_column("reviews", sa.Column("reply", sa.Text(), nullable=False, server_default=""))
    op.add_column("reviews", sa.Column("replied_at", sa.DateTime(), nullable=True))
    op.create_table("settings", sa.Column("key", sa.String(60), primary_key=True), sa.Column("value", sa.Text(), nullable=False, server_default=""))

def downgrade() -> None:
    op.drop_table("settings")
    for t, c in (("reviews", "replied_at"), ("reviews", "reply"), ("reviews", "photos"), ("food_listings", "package_state"),
                 ("businesses", "photo"), ("businesses", "description"), ("businesses", "loc_exact")):
        op.drop_column(t, c)
