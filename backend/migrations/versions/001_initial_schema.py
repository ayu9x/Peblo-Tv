"""initial schema

Revision ID: 001
Revises: None
Create Date: 2024-01-01
"""
import sqlalchemy as sa
from alembic import op

revision = '001'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Shows table
    op.create_table(
        'shows',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('slug', sa.String(255), nullable=False),
        sa.Column('synopsis', sa.Text(), nullable=True),
        sa.Column('section', sa.String(50), nullable=True),
        sa.Column('categories', sa.JSON(), nullable=False, server_default='[]'),
        sa.Column('status', sa.Enum('draft', 'published', name='contentstatus'), nullable=False, server_default='draft'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('slug'),
    )
    op.create_index('ix_shows_status', 'shows', ['status'])
    op.create_index('ix_shows_section', 'shows', ['section'])
    op.create_index('ix_shows_slug', 'shows', ['slug'])

    # Seasons table
    op.create_table(
        'seasons',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('show_id', sa.Integer(), sa.ForeignKey('shows.id', ondelete='CASCADE'), nullable=False),
        sa.Column('season_number', sa.Integer(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('show_id', 'season_number', name='uq_season_show_number'),
    )

    # Episodes table
    op.create_table(
        'episodes',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('show_id', sa.Integer(), sa.ForeignKey('shows.id', ondelete='CASCADE'), nullable=False),
        sa.Column('season_id', sa.Integer(), sa.ForeignKey('seasons.id', ondelete='CASCADE'), nullable=False),
        sa.Column('episode_number', sa.Integer(), nullable=False),
        sa.Column('episode_title', sa.String(255), nullable=False),
        sa.Column('duration_seconds', sa.Integer(), nullable=True),
        sa.Column('language', sa.String(10), nullable=False, server_default='en'),
        sa.Column('content_group', sa.String(255), nullable=False),
        sa.Column('status', sa.Enum('draft', 'published', name='contentstatus', create_type=False), nullable=False, server_default='draft'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('content_group', 'language', name='uq_episode_content_group_language'),
    )
    op.create_index('ix_episodes_status', 'episodes', ['status'])
    op.create_index('ix_episodes_content_group', 'episodes', ['content_group'])
    op.create_index('ix_episodes_show_id', 'episodes', ['show_id'])

    # Artworks table
    op.create_table(
        'artworks',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('show_id', sa.Integer(), sa.ForeignKey('shows.id', ondelete='CASCADE'), nullable=False),
        sa.Column('episode_id', sa.Integer(), sa.ForeignKey('episodes.id', ondelete='SET NULL'), nullable=True),
        sa.Column('artwork_type', sa.Enum('poster', 'banner', 'thumbnail', name='artworktype'), nullable=False),
        sa.Column('storage_path', sa.String(500), nullable=False),
        sa.Column('original_filename', sa.String(255), nullable=True),
        sa.Column('file_size_bytes', sa.Integer(), nullable=False),
        sa.Column('width', sa.Integer(), nullable=False),
        sa.Column('height', sa.Integer(), nullable=False),
        sa.Column('content_type', sa.String(50), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_artworks_show_id', 'artworks', ['show_id'])
    op.create_index('ix_artworks_episode_id', 'artworks', ['episode_id'])

    # Publish runs table
    op.create_table(
        'publish_runs',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('triggered_by', sa.String(50), nullable=False),
        sa.Column('started_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('finished_at', sa.DateTime(), nullable=True),
        sa.Column('status', sa.Enum('running', 'success', 'failed', name='publishstatus'), nullable=False, server_default='running'),
        sa.Column('show_count', sa.Integer(), nullable=True),
        sa.Column('episode_count', sa.Integer(), nullable=True),
        sa.Column('catalogue_path', sa.String(500), nullable=True),
        sa.Column('catalogue_version', sa.Integer(), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_publish_runs_status', 'publish_runs', ['status'])


def downgrade() -> None:
    op.drop_table('publish_runs')
    op.drop_table('artworks')
    op.drop_table('episodes')
    op.drop_table('seasons')
    op.drop_table('shows')
    op.execute("DROP TYPE IF EXISTS contentstatus")
    op.execute("DROP TYPE IF EXISTS artworktype")
    op.execute("DROP TYPE IF EXISTS publishstatus")
