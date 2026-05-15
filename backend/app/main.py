"""
NEXUS-X — Main FastAPI Application.
Unified API gateway integrating all engines with WebSocket real-time communication.
"""
import asyncio
import json
from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.config import settings
from app.database import init_db, get_db
from app.models import User
from app.schemas import (
    UserCreate, UserLogin, TokenResponse, UserResponse,
    TopologyRequest, RouteRequest, AttackRequest,
    ScheduleRequest, ProcessCreate, TransactionCreate,
    PacketCreate, EncryptRequest,
)
from app.auth import hash_password, verify_password, create_access_token, get_current_user
from app.websocket_manager import manager

# Import engines
from app.engines.node_engine import node_manager, load_balancer
from app.engines.routing_engine import routing_engine
from app.engines.security_engine import security_engine
from app.engines.ai_engine import ai_engine
from app.engines.os_engine import os_simulator, Process
from app.engines.blockchain_engine import blockchain
from app.engines.network_engine import network_engine
from app.engines.analytics_engine import analytics_engine


# ── Background simulation loop ────────────────────────────
async def simulation_loop():
    """Background task: simulate node behavior and broadcast updates."""
    while True:
        await asyncio.sleep(3)
        if not node_manager.nodes:
            continue
        node_manager.simulate_tick()
        nodes_data = [n.to_dict() for n in node_manager.nodes.values()]
        analytics_engine.add_tick(nodes_data)
        # Broadcast node updates
        await manager.broadcast({
            "type": "node_update",
            "data": nodes_data,
        }, channel="topology")
        # Broadcast metrics
        metrics = analytics_engine.get_system_metrics(
            nodes_data, security_engine.attacks, len(blockchain.chain))
        await manager.broadcast({
            "type": "metrics_update",
            "data": metrics,
        }, channel="analytics")


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    # Generate default topology if empty
    if not node_manager.nodes:
        node_manager.generate_topology(8, "mesh")
        # Sync routing engine
        _sync_routing()
    task = asyncio.create_task(simulation_loop())
    yield
    task.cancel()


def _sync_routing():
    """Sync routing engine graph with current node topology."""
    adj = node_manager.get_adjacency_list()
    routing_engine.set_graph(adj)
    positions = {nid: (n.position["x"], n.position["y"], n.position["z"])
                 for nid, n in node_manager.nodes.items()}
    routing_engine.set_positions(positions)
    network_engine.build_routing_table(adj, list(node_manager.nodes.keys()))


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ══════════════════════════════════════════════════════════
# AUTH ENDPOINTS
# ══════════════════════════════════════════════════════════

@app.post("/api/auth/register", response_model=TokenResponse)
async def register(data: UserCreate, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(User).where(User.username == data.username))
    if existing.scalar_one_or_none():
        raise HTTPException(400, "Username already exists")
    user = User(username=data.username, email=data.email,
                password_hash=hash_password(data.password), role="operator")
    db.add(user)
    await db.commit()
    await db.refresh(user)
    token = create_access_token({"sub": user.id, "role": user.role})
    return TokenResponse(access_token=token,
        user=UserResponse(id=user.id, username=user.username, email=user.email, role=user.role))

@app.post("/api/auth/login", response_model=TokenResponse)
async def login(data: UserLogin, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.username == data.username))
    user = result.scalar_one_or_none()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(401, "Invalid credentials")
    token = create_access_token({"sub": user.id, "role": user.role})
    return TokenResponse(access_token=token,
        user=UserResponse(id=user.id, username=user.username, email=user.email, role=user.role))


# ══════════════════════════════════════════════════════════
# NODE / TOPOLOGY ENDPOINTS
# ══════════════════════════════════════════════════════════

@app.get("/api/nodes")
async def get_nodes():
    return {"nodes": [n.to_dict() for n in node_manager.nodes.values()]}

@app.get("/api/topology")
async def get_topology():
    return node_manager.get_topology()

@app.post("/api/topology/generate")
async def generate_topology(req: TopologyRequest):
    result = node_manager.generate_topology(req.num_nodes, req.topology_type)
    _sync_routing()
    await manager.broadcast({"type": "topology_reset", "data": result}, "topology")
    return result

@app.post("/api/nodes/{node_id}/fail")
async def fail_node(node_id: str):
    if not node_manager.fail_node(node_id):
        raise HTTPException(404, "Node not found")
    _sync_routing()
    await manager.broadcast({"type": "node_failed", "data": {"node_id": node_id}}, "topology")
    return {"status": "failed", "node_id": node_id}

@app.post("/api/nodes/{node_id}/recover")
async def recover_node(node_id: str):
    if not node_manager.recover_node(node_id):
        raise HTTPException(404, "Node not found")
    _sync_routing()
    await manager.broadcast({"type": "node_recovered", "data": {"node_id": node_id}}, "topology")
    return {"status": "recovered", "node_id": node_id}

@app.get("/api/load-balancer/{algorithm}")
async def load_balance(algorithm: str):
    if algorithm == "round_robin": target = load_balancer.round_robin()
    elif algorithm == "least_connections": target = load_balancer.least_connections()
    elif algorithm == "weighted": target = load_balancer.weighted()
    else: raise HTTPException(400, "Unknown algorithm")
    return {"algorithm": algorithm, "target_node": target}


# ══════════════════════════════════════════════════════════
# ROUTING ENDPOINTS
# ══════════════════════════════════════════════════════════

@app.post("/api/routing/compute")
async def compute_route(req: RouteRequest):
    _sync_routing()
    algo_map = {"dijkstra": routing_engine.dijkstra, "astar": routing_engine.astar,
                "bellman_ford": routing_engine.bellman_ford, "floyd_warshall": routing_engine.floyd_warshall}
    fn = algo_map.get(req.algorithm)
    if not fn: raise HTTPException(400, f"Unknown algorithm: {req.algorithm}")
    result = fn(req.source_id, req.destination_id)
    await manager.broadcast({"type": "route_computed", "data": result}, "routing")
    return result

@app.post("/api/routing/benchmark")
async def benchmark_routes(req: RouteRequest):
    _sync_routing()
    return routing_engine.benchmark(req.source_id, req.destination_id)


# ══════════════════════════════════════════════════════════
# SECURITY ENDPOINTS
# ══════════════════════════════════════════════════════════

@app.post("/api/security/attack")
async def launch_attack(req: AttackRequest):
    launchers = {"ddos": security_engine.launch_ddos, "malware": security_engine.launch_malware,
                 "intrusion": security_engine.launch_intrusion, "packet_flood": security_engine.launch_packet_flood}
    fn = launchers.get(req.attack_type)
    if not fn: raise HTTPException(400, "Unknown attack type")
    result = fn(req.target_node_id, req.source_node_id, req.intensity)
    # Impact the target node
    if req.target_node_id in node_manager.nodes:
        node = node_manager.nodes[req.target_node_id]
        node.cpu_usage = min(100, node.cpu_usage + req.intensity * 40)
        node.network_load = min(100, node.network_load + req.intensity * 50)
        if req.intensity > 0.8: node.status = "degraded"
    await manager.broadcast({"type": "attack_launched", "data": result}, "security")
    return result

@app.post("/api/security/mitigate/{attack_id}")
async def mitigate_attack(attack_id: str):
    result = security_engine.mitigate_attack(attack_id)
    if not result: raise HTTPException(404, "Attack not found")
    await manager.broadcast({"type": "attack_mitigated", "data": result}, "security")
    return result

@app.get("/api/security/attacks")
async def get_attacks():
    return {"attacks": security_engine.attacks, "active": security_engine.get_active_attacks()}

@app.get("/api/security/alerts")
async def get_ids_alerts():
    return {"alerts": security_engine.ids_alerts}

@app.post("/api/security/encrypt")
async def encrypt_data(req: EncryptRequest):
    if req.algorithm == "aes": return security_engine.encrypt_aes(req.plaintext)
    elif req.algorithm == "rsa": return security_engine.encrypt_rsa(req.plaintext)
    raise HTTPException(400, "Use 'aes' or 'rsa'")


# ══════════════════════════════════════════════════════════
# AI ENDPOINTS
# ══════════════════════════════════════════════════════════

@app.get("/api/ai/anomalies")
async def detect_anomalies():
    nodes_data = [n.to_dict() for n in node_manager.nodes.values()]
    results = ai_engine.detect_anomalies(nodes_data)
    return {"predictions": results, "model_accuracy": ai_engine.get_model_accuracy(),
            "timestamp": __import__("datetime").datetime.utcnow().isoformat()}

@app.get("/api/ai/failures")
async def predict_failures():
    nodes_data = [n.to_dict() for n in node_manager.nodes.values()]
    results = ai_engine.predict_failures(nodes_data)
    return {"predictions": results, "model_accuracy": ai_engine.get_model_accuracy(),
            "timestamp": __import__("datetime").datetime.utcnow().isoformat()}

@app.get("/api/ai/traffic")
async def analyze_traffic():
    nodes_data = [n.to_dict() for n in node_manager.nodes.values()]
    clusters = ai_engine.analyze_traffic(nodes_data)
    return {"clusters": clusters}


# ══════════════════════════════════════════════════════════
# OS SIMULATOR ENDPOINTS
# ══════════════════════════════════════════════════════════

@app.post("/api/os/schedule")
async def run_scheduler(req: ScheduleRequest):
    procs = [Process(p.name, p.arrival_time, p.burst_time, p.priority) for p in req.processes]
    algo_map = {"fcfs": os_simulator.fcfs, "sjf": os_simulator.sjf,
                "round_robin": lambda p: os_simulator.round_robin(p, req.time_quantum),
                "priority": os_simulator.priority_scheduling}
    fn = algo_map.get(req.algorithm)
    if not fn: raise HTTPException(400, "Unknown scheduling algorithm")
    return fn(procs)

@app.get("/api/os/memory")
async def simulate_memory():
    return os_simulator.simulate_memory()

@app.get("/api/os/deadlock")
async def check_deadlock():
    return os_simulator.detect_deadlock()


# ══════════════════════════════════════════════════════════
# BLOCKCHAIN ENDPOINTS
# ══════════════════════════════════════════════════════════

@app.get("/api/blockchain/chain")
async def get_chain():
    return blockchain.get_chain_data()

@app.post("/api/blockchain/transaction")
async def add_transaction(tx: TransactionCreate):
    result = blockchain.add_transaction(tx.sender, tx.receiver, tx.amount, tx.data or "")
    return result

@app.post("/api/blockchain/mine")
async def mine_block():
    block = blockchain.mine_block()
    data = block.to_dict()
    await manager.broadcast({"type": "block_mined", "data": data}, "blockchain")
    return data

@app.get("/api/blockchain/verify")
async def verify_chain():
    return {"is_valid": blockchain.is_valid(), "length": len(blockchain.chain)}

@app.get("/api/blockchain/merkle/{block_index}/{tx_index}")
async def get_merkle_proof(block_index: int, tx_index: int):
    result = blockchain.get_merkle_proof(block_index, tx_index)
    if not result: raise HTTPException(404, "Block or transaction not found")
    return result


# ══════════════════════════════════════════════════════════
# NETWORKING ENDPOINTS
# ══════════════════════════════════════════════════════════

@app.post("/api/network/send-packet")
async def send_packet(req: PacketCreate):
    _sync_routing()
    route = routing_engine.dijkstra(req.source, req.destination)
    if not route["path"]: raise HTTPException(400, "No route found")
    pkt = network_engine.send_packet(req.source, req.destination, route["path"], req.payload, req.protocol)
    await manager.broadcast({"type": "packet_sent", "data": pkt.to_dict()}, "network")
    return pkt.to_dict()

@app.get("/api/network/routing-table/{node_id}")
async def get_routing_table(node_id: str):
    return {"node_id": node_id, "entries": network_engine.get_routing_table(node_id)}

@app.post("/api/network/tcp-handshake")
async def tcp_handshake(client: str = Query(...), server: str = Query(...)):
    return network_engine.simulate_tcp_handshake(client, server)

@app.post("/api/network/congestion")
async def simulate_congestion():
    node_ids = list(node_manager.nodes.keys())
    return network_engine.simulate_congestion(node_ids)

@app.get("/api/network/packets")
async def get_packets():
    return {"packets": network_engine.get_packet_history()}


# ══════════════════════════════════════════════════════════
# ANALYTICS ENDPOINTS
# ══════════════════════════════════════════════════════════

@app.get("/api/analytics/metrics")
async def get_system_metrics():
    nodes_data = [n.to_dict() for n in node_manager.nodes.values()]
    return analytics_engine.get_system_metrics(nodes_data, security_engine.attacks, len(blockchain.chain))

@app.get("/api/analytics/timeseries")
async def get_timeseries():
    return {"data": analytics_engine.get_time_series()}

@app.get("/api/analytics/heatmap")
async def get_heatmap():
    nodes_data = [n.to_dict() for n in node_manager.nodes.values()]
    return {"heatmap": analytics_engine.generate_heatmap(nodes_data)}

@app.get("/api/analytics/attacks")
async def get_attack_analytics():
    return analytics_engine.get_attack_frequency(security_engine.attacks)


# ══════════════════════════════════════════════════════════
# WEBSOCKET ENDPOINT
# ══════════════════════════════════════════════════════════

@app.websocket("/ws/{channel}")
async def websocket_endpoint(websocket: WebSocket, channel: str = "general"):
    await manager.connect(websocket, channel)
    try:
        # Send initial state
        await manager.send_personal(websocket, {
            "type": "connected",
            "channel": channel,
            "data": {"message": f"Connected to NEXUS-X {channel} channel"}
        })
        while True:
            data = await websocket.receive_text()
            msg = json.loads(data)
            # Handle incoming messages if needed
            await manager.send_personal(websocket, {"type": "ack", "data": msg})
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception:
        manager.disconnect(websocket)


# ══════════════════════════════════════════════════════════
# HEALTH CHECK
# ══════════════════════════════════════════════════════════

@app.get("/api/health")
async def health():
    return {
        "status": "operational",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "nodes": len(node_manager.nodes),
        "connections": manager.connection_count,
    }
