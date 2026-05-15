"""
NEXUS-X ORM Models — SQLAlchemy async models for all database tables.
"""
import uuid
from datetime import datetime
from sqlalchemy import String, Float, Boolean, Integer, Text, DateTime, JSON, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


def generate_uuid():
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    username: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(20), default="viewer")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class Node(Base):
    __tablename__ = "nodes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="active")
    cpu_usage: Mapped[float] = mapped_column(Float, default=0.0)
    memory_usage: Mapped[float] = mapped_column(Float, default=0.0)
    network_load: Mapped[float] = mapped_column(Float, default=0.0)
    latency: Mapped[float] = mapped_column(Float, default=0.0)
    position_x: Mapped[float] = mapped_column(Float, default=0.0)
    position_y: Mapped[float] = mapped_column(Float, default=0.0)
    position_z: Mapped[float] = mapped_column(Float, default=0.0)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class NodeConnection(Base):
    __tablename__ = "node_connections"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    source_node_id: Mapped[str] = mapped_column(String(36), ForeignKey("nodes.id"))
    target_node_id: Mapped[str] = mapped_column(String(36), ForeignKey("nodes.id"))
    weight: Mapped[float] = mapped_column(Float, default=1.0)
    bandwidth: Mapped[float] = mapped_column(Float, default=100.0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class Attack(Base):
    __tablename__ = "attacks"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    attack_type: Mapped[str] = mapped_column(String(50), nullable=False)
    source_node: Mapped[str] = mapped_column(String(36), ForeignKey("nodes.id"), nullable=True)
    target_node: Mapped[str] = mapped_column(String(36), ForeignKey("nodes.id"), nullable=True)
    severity: Mapped[str] = mapped_column(String(20), default="medium")
    status: Mapped[str] = mapped_column(String(20), default="active")
    details: Mapped[str] = mapped_column(Text, nullable=True)
    timestamp: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class RoutingLog(Base):
    __tablename__ = "routing_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    algorithm: Mapped[str] = mapped_column(String(30), nullable=False)
    source: Mapped[str] = mapped_column(String(36), nullable=False)
    destination: Mapped[str] = mapped_column(String(36), nullable=False)
    path: Mapped[str] = mapped_column(Text, nullable=False)  # JSON array of node IDs
    total_latency: Mapped[float] = mapped_column(Float, nullable=True)
    hops: Mapped[int] = mapped_column(Integer, nullable=True)
    timestamp: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class BlockchainLog(Base):
    __tablename__ = "blockchain_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    block_index: Mapped[int] = mapped_column(Integer, nullable=False)
    hash: Mapped[str] = mapped_column(String(64), nullable=False)
    previous_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    timestamp: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    transaction_data: Mapped[str] = mapped_column(Text, nullable=True)
    nonce: Mapped[int] = mapped_column(Integer, default=0)
    merkle_root: Mapped[str] = mapped_column(String(64), nullable=True)


class ProcessLog(Base):
    __tablename__ = "process_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    process_name: Mapped[str] = mapped_column(String(100), nullable=True)
    algorithm: Mapped[str] = mapped_column(String(30), nullable=True)
    arrival_time: Mapped[float] = mapped_column(Float, nullable=True)
    burst_time: Mapped[float] = mapped_column(Float, nullable=True)
    completion_time: Mapped[float] = mapped_column(Float, nullable=True)
    turnaround_time: Mapped[float] = mapped_column(Float, nullable=True)
    waiting_time: Mapped[float] = mapped_column(Float, nullable=True)
    priority: Mapped[int] = mapped_column(Integer, nullable=True)
    timestamp: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class Metric(Base):
    __tablename__ = "metrics"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    metric_type: Mapped[str] = mapped_column(String(50), nullable=False)
    node_id: Mapped[str] = mapped_column(String(36), ForeignKey("nodes.id"), nullable=True)
    value: Mapped[float] = mapped_column(Float, nullable=False)
    metadata_json: Mapped[str] = mapped_column(Text, nullable=True)
    recorded_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
