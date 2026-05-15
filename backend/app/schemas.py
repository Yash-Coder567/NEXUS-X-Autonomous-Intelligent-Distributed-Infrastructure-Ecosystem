"""
NEXUS-X Pydantic Schemas — Request/Response validation models.
"""
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Any
from datetime import datetime


# ── Auth Schemas ──────────────────────────────────────────

class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=6)

class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(BaseModel):
    id: str
    username: str
    email: str
    role: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# ── Node Schemas ──────────────────────────────────────────

class NodeCreate(BaseModel):
    name: str
    position_x: float = 0.0
    position_y: float = 0.0
    position_z: float = 0.0

class NodeUpdate(BaseModel):
    status: Optional[str] = None
    cpu_usage: Optional[float] = None
    memory_usage: Optional[float] = None
    network_load: Optional[float] = None
    latency: Optional[float] = None

class NodeResponse(BaseModel):
    id: str
    name: str
    status: str
    cpu_usage: float
    memory_usage: float
    network_load: float
    latency: float
    position_x: float
    position_y: float
    position_z: float

class ConnectionCreate(BaseModel):
    source_node_id: str
    target_node_id: str
    weight: float = 1.0
    bandwidth: float = 100.0

class ConnectionResponse(BaseModel):
    id: str
    source_node_id: str
    target_node_id: str
    weight: float
    bandwidth: float
    is_active: bool

class TopologyRequest(BaseModel):
    num_nodes: int = Field(default=8, ge=3, le=50)
    topology_type: str = "mesh"  # mesh, star, ring, random, tree

class TopologyResponse(BaseModel):
    nodes: List[NodeResponse]
    connections: List[ConnectionResponse]


# ── Routing Schemas ───────────────────────────────────────

class RouteRequest(BaseModel):
    source_id: str
    destination_id: str
    algorithm: str = "dijkstra"  # dijkstra, astar, bellman_ford, floyd_warshall

class RouteStep(BaseModel):
    node_id: str
    visited: List[str]
    current_distances: dict

class RouteResponse(BaseModel):
    algorithm: str
    source: str
    destination: str
    path: List[str]
    total_weight: float
    hops: int
    execution_time_ms: float
    steps: List[RouteStep] = []

class BenchmarkResponse(BaseModel):
    source: str
    destination: str
    results: List[RouteResponse]


# ── Security Schemas ──────────────────────────────────────

class AttackRequest(BaseModel):
    attack_type: str = "ddos"  # ddos, malware, intrusion, packet_flood
    target_node_id: str
    source_node_id: Optional[str] = None
    intensity: float = Field(default=0.5, ge=0.1, le=1.0)

class AttackResponse(BaseModel):
    id: str
    attack_type: str
    source_node: Optional[str]
    target_node: str
    severity: str
    status: str
    timestamp: str

class IDSAlert(BaseModel):
    alert_type: str
    severity: str
    source: Optional[str]
    target: str
    confidence: float
    message: str
    timestamp: str

class EncryptRequest(BaseModel):
    plaintext: str
    algorithm: str = "aes"  # aes, rsa

class EncryptResponse(BaseModel):
    ciphertext: str
    algorithm: str
    key_info: str


# ── AI Schemas ────────────────────────────────────────────

class AnomalyResult(BaseModel):
    node_id: str
    anomaly_score: float
    is_anomaly: bool
    prediction_type: str

class PredictionResponse(BaseModel):
    predictions: List[AnomalyResult]
    model_accuracy: float
    timestamp: str

class TrafficCluster(BaseModel):
    cluster_id: int
    center: List[float]
    node_ids: List[str]
    traffic_level: str


# ── OS Simulator Schemas ─────────────────────────────────

class ProcessCreate(BaseModel):
    name: str
    arrival_time: float = 0.0
    burst_time: float = 1.0
    priority: int = 1

class ScheduleRequest(BaseModel):
    processes: List[ProcessCreate]
    algorithm: str = "fcfs"  # fcfs, sjf, round_robin, priority
    time_quantum: float = 2.0  # for round robin

class ScheduleResult(BaseModel):
    process_name: str
    arrival_time: float
    burst_time: float
    start_time: float
    completion_time: float
    turnaround_time: float
    waiting_time: float
    priority: int

class ScheduleResponse(BaseModel):
    algorithm: str
    results: List[ScheduleResult]
    avg_turnaround: float
    avg_waiting: float
    cpu_utilization: float
    gantt_chart: List[dict]


# ── Blockchain Schemas ────────────────────────────────────

class TransactionCreate(BaseModel):
    sender: str
    receiver: str
    amount: float
    data: Optional[str] = None

class BlockResponse(BaseModel):
    index: int
    hash: str
    previous_hash: str
    timestamp: str
    transactions: List[dict]
    nonce: int
    merkle_root: str

class ChainResponse(BaseModel):
    chain: List[BlockResponse]
    length: int
    is_valid: bool

class MerkleProofResponse(BaseModel):
    transaction: dict
    proof: List[dict]
    root: str
    is_valid: bool


# ── Networking Schemas ────────────────────────────────────

class PacketCreate(BaseModel):
    source: str
    destination: str
    payload: str = "DATA"
    protocol: str = "TCP"
    ttl: int = 64

class PacketResponse(BaseModel):
    id: str
    source: str
    destination: str
    payload: str
    protocol: str
    ttl: int
    hops: List[str]
    status: str
    latency: float

class RoutingTableEntry(BaseModel):
    destination: str
    next_hop: str
    metric: float
    interface: str


# ── Analytics Schemas ─────────────────────────────────────

class MetricPoint(BaseModel):
    timestamp: str
    value: float

class SystemMetrics(BaseModel):
    total_nodes: int
    active_nodes: int
    avg_cpu: float
    avg_memory: float
    avg_latency: float
    active_attacks: int
    blockchain_length: int
    packets_routed: int

class HeatmapData(BaseModel):
    node_id: str
    metric: str
    values: List[float]
