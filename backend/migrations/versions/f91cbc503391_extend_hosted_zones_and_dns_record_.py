"""Extend hosted zones and DNS record features

Revision ID: f91cbc503391
Revises: 24a9fb68e719
Create Date: 2026-12-12 15:19:24.463783
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = 'f91cbc503391'
down_revision: Union[str, Sequence[str], None] = '24a9fb68e719'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        'change_history',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('user_id', sa.String(length=36), nullable=False),
        sa.Column('zone_id', sa.String(length=32), nullable=False),
        sa.Column('resource_id', sa.String(length=36), nullable=False),
        sa.Column('resource_type', sa.String(length=30), nullable=False),
        sa.Column('action', sa.String(length=20), nullable=False),
        sa.Column('details', sa.JSON(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    with op.batch_alter_table('change_history', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_change_history_user_id'), ['user_id'], unique=False)
        batch_op.create_index(batch_op.f('ix_change_history_zone_id'), ['zone_id'], unique=False)

    op.create_table(
        'zone_tags',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('zone_id', sa.String(length=32), nullable=False),
        sa.Column('key', sa.String(length=128), nullable=False),
        sa.Column('value', sa.String(length=256), nullable=False),
        sa.ForeignKeyConstraint(['zone_id'], ['hosted_zones.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('zone_id', 'key', name='unique_zone_tag')
    )
    with op.batch_alter_table('zone_tags', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_zone_tags_zone_id'), ['zone_id'], unique=False)

    with op.batch_alter_table('dns_records', schema=None) as batch_op:
        batch_op.add_column(sa.Column('is_protected', sa.Boolean(), server_default='0', nullable=False))
        batch_op.add_column(sa.Column('comment', sa.String(length=256), server_default='', nullable=False))
        batch_op.add_column(sa.Column('is_alias', sa.Boolean(), server_default='0', nullable=False))
        batch_op.add_column(sa.Column('alias_target', sa.String(length=253), nullable=True))
        batch_op.add_column(sa.Column('routing_config', sa.JSON(), server_default='{}', nullable=False))
        batch_op.add_column(sa.Column('set_identifier', sa.String(length=128), server_default='', nullable=False))
        batch_op.add_column(sa.Column('health_check_id', sa.String(length=128), nullable=True))
        batch_op.drop_constraint(batch_op.f('unique_record_set'), type_='unique')
        batch_op.create_unique_constraint('unique_record_set', ['zone_id', 'name', 'record_type', 'set_identifier'])
        batch_op.create_check_constraint(
            'valid_routing_policy',
            "routing_policy IN ("
            "'simple', 'weighted', 'latency', "
            "'failover', 'geolocation', 'geoproximity', "
            "'multivalue', 'ip_based')"
        )

    with op.batch_alter_table('hosted_zones', schema=None) as batch_op:
        batch_op.add_column(sa.Column('tier', sa.String(length=20), server_default='standard', nullable=False))
        batch_op.create_check_constraint(
            'valid_zone_tier',
            "tier IN ('standard', 'advanced')"
        )


def downgrade() -> None:
    """Downgrade schema."""
    with op.batch_alter_table('hosted_zones', schema=None) as batch_op:
        batch_op.drop_constraint('valid_zone_tier', type_='check')
        batch_op.drop_column('tier')

    with op.batch_alter_table('dns_records', schema=None) as batch_op:
        batch_op.drop_constraint('valid_routing_policy', type_='check')
        batch_op.drop_constraint('unique_record_set', type_='unique')
        batch_op.create_unique_constraint('unique_record_set', ['zone_id', 'name', 'record_type'])
        batch_op.drop_column('health_check_id')
        batch_op.drop_column('set_identifier')
        batch_op.drop_column('routing_config')
        batch_op.drop_column('alias_target')
        batch_op.drop_column('is_alias')
        batch_op.drop_column('comment')
        batch_op.drop_column('is_protected')

    with op.batch_alter_table('zone_tags', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_zone_tags_zone_id'))
    op.drop_table('zone_tags')

    with op.batch_alter_table('change_history', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_change_history_zone_id'))
        batch_op.drop_index(batch_op.f('ix_change_history_user_id'))
    op.drop_table('change_history')
