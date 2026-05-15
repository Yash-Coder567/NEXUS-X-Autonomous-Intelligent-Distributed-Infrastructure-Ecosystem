"""
NEXUS-X Distributed Node Simulator — Virtual node lifecycle, topology generation, load balancing.
"""
import asyncio
import random
import math
import uuid
from typing import Dict, List, Optional, Tuple
from datetime import datetime


class VirtualNode:
    """Represents a single virtual infrastructure node."""

    def __init__(self, name: str, x: float = 0, y: float = 0, z: float = 0):
        self.id = str(uuid.uuid4())
        self.name = name
        self.status = "active"  # active, degraded, failed, offline
        self.cpu_usage = random.uniform(5, 30)
        self.memory_usage = random.uniform(10, 40)
        self.network_load = random.uniform(1, 20)
        self.latency = random.uniform(1, 15)
        self.position = {"x": x, "y": y, "z": z}
        self.created_at = datetime.utcnow().isoformat()

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "status": self.status,
            "cpu_usage": round(self.cpu_usage, 2),
            "memory_usage": round(self.memory_usage, 2),
            "network_load": round(self.network_load, 2),
            "latency": round(self.latency, 2),
            "position_x": self.position["x"],
            "position_y": self.position["y"],
            "position_z": self.position["z"],
        }

    def simulate_tick(self):
        """Simulate one time-step of node behavior."""
        if self.status == "failed":
            return
        # Random fluctuations
        self.cpu_usage = max(0, min(100, self.cpu_usage + random.gauss(0, 5)))
        self.memory_usage = max(0, min(100, self.memory_usage + random.gauss(0, 3)))
        self.network_load = max(0, min(100, self.network_load + random.gauss(0, 4)))
        self.latency = max(0.1, self.latency + random.gauss(0, 2))

        # Status transitions
        if self.cpu_usage > 90 or self.memory_usage > 95:
            self.status = "degraded"
        elif self.cpu_usage > 98:
            self.status = "failed"
        elif self.status == "degraded" and self.cpu_usage < 70:
            self.status = "active"


class NodeConnection:
    """Represents a connection (edge) between two nodes."""

    def __init__(self, source_id: str, target_id: str, weight: float = 1.0, bandwidth: float = 100.0):
        self.id = str(uuid.uuid4())
        self.source_node_id = source_id
        self.target_node_id = target_id
        self.weight = weight
        self.bandwidth = bandwidth
        self.is_active = True

    def to_dict(self):
        return {
            "id": self.id,
            "source_node_id": self.source_node_id,
            "target_node_id": self.target_node_id,
            "weight": round(self.weight, 2),
            "bandwidth": round(self.bandwidth, 2),
            "is_active": self.is_active,
        }


class NodeManager:
    """Manages the complete lifecycle of virtual distributed nodes."""

    def __init__(self):
        self.nodes: Dict[str, VirtualNode] = {}
        self.connections: List[NodeConnection] = []
        self._simulation_running = False

    def create_node(self, name: str, x: float = 0, y: float = 0, z: float = 0) -> VirtualNode:
        node = VirtualNode(name, x, y, z)
        self.nodes[node.id] = node
        return node

    def remove_node(self, node_id: str) -> bool:
        if node_id in self.nodes:
            del self.nodes[node_id]
            self.connections = [c for c in self.connections
                                if c.source_node_id != node_id and c.target_node_id != node_id]
            return True
        return False

    def add_connection(self, source_id: str, target_id: str, weight: float = 1.0) -> Optional[NodeConnection]:
        if source_id in self.nodes and target_id in self.nodes:
            conn = NodeConnection(source_id, target_id, weight)
            self.connections.append(conn)
            return conn
        return None

    def fail_node(self, node_id: str) -> bool:
        if node_id in self.nodes:
            self.nodes[node_id].status = "failed"
            self.nodes[node_id].cpu_usage = 0
            self.nodes[node_id].memory_usage = 0
            self.nodes[node_id].network_load = 0
            return True
        return False

    def recover_node(self, node_id: str) -> bool:
        if node_id in self.nodes:
            self.nodes[node_id].status = "active"
            self.nodes[node_id].cpu_usage = random.uniform(5, 30)
            self.nodes[node_id].memory_usage = random.uniform(10, 40)
            return True
        return False

    def get_topology(self) -> dict:
        return {
            "nodes": [n.to_dict() for n in self.nodes.values()],
            "connections": [c.to_dict() for c in self.connections],
        }

    def get_adjacency_list(self) -> Dict[str, List[Tuple[str, float]]]:
        """Get graph as adjacency list for routing algorithms."""
        adj: Dict[str, List[Tuple[str, float]]] = {nid: [] for nid in self.nodes}
        for conn in self.connections:
            if conn.is_active:
                adj[conn.source_node_id].append((conn.target_node_id, conn.weight))
                adj[conn.target_node_id].append((conn.source_node_id, conn.weight))
        return adj

    def simulate_tick(self):
        """Advance all nodes by one simulation step."""
        for node in self.nodes.values():
            node.simulate_tick()

    def generate_topology(self, num_nodes: int = 8, topology_type: str = "mesh") -> dict:
        """Generate a complete topology with nodes and connections."""
        self.nodes.clear()
        self.connections.clear()

        # Create nodes in a layout
        nodes = []
        for i in range(num_nodes):
            angle = (2 * math.pi * i) / num_nodes
            radius = 5.0
            x = radius * math.cos(angle)
            y = radius * math.sin(angle)
            z = random.uniform(-1, 1)
            node = self.create_node(f"Node-{i+1:02d}", x, y, z)
            nodes.append(node)

        node_ids = [n.id for n in nodes]

        if topology_type == "ring":
            for i in range(num_nodes):
                self.add_connection(node_ids[i], node_ids[(i + 1) % num_nodes],
                                    weight=random.uniform(1, 10))

        elif topology_type == "star":
            center = node_ids[0]
            for i in range(1, num_nodes):
                self.add_connection(center, node_ids[i], weight=random.uniform(1, 5))

        elif topology_type == "tree":
            for i in range(1, num_nodes):
                parent = (i - 1) // 2
                self.add_connection(node_ids[parent], node_ids[i], weight=random.uniform(1, 8))

        elif topology_type == "random":
            # Ensure connectivity with spanning tree, then add random edges
            for i in range(1, num_nodes):
                j = random.randint(0, i - 1)
                self.add_connection(node_ids[j], node_ids[i], weight=random.uniform(1, 10))
            extra = random.randint(num_nodes // 2, num_nodes)
            for _ in range(extra):
                a, b = random.sample(range(num_nodes), 2)
                self.add_connection(node_ids[a], node_ids[b], weight=random.uniform(1, 10))

        else:  # mesh
            for i in range(num_nodes):
                for j in range(i + 1, num_nodes):
                    if random.random() < 0.4 or abs(i - j) == 1:
                        self.add_connection(node_ids[i], node_ids[j],
                                            weight=random.uniform(1, 10))

        return self.get_topology()


class LoadBalancer:
    """Load balancing algorithms for distributing traffic across nodes."""

    def __init__(self, node_manager: NodeManager):
        self.node_manager = node_manager
        self._rr_index = 0

    def get_active_nodes(self) -> List[VirtualNode]:
        return [n for n in self.node_manager.nodes.values() if n.status == "active"]

    def round_robin(self) -> Optional[str]:
        active = self.get_active_nodes()
        if not active:
            return None
        node = active[self._rr_index % len(active)]
        self._rr_index += 1
        return node.id

    def least_connections(self) -> Optional[str]:
        active = self.get_active_nodes()
        if not active:
            return None
        return min(active, key=lambda n: n.network_load).id

    def weighted(self) -> Optional[str]:
        active = self.get_active_nodes()
        if not active:
            return None
        # Weight inversely proportional to CPU usage
        weights = [max(1, 100 - n.cpu_usage) for n in active]
        total = sum(weights)
        r = random.uniform(0, total)
        cumulative = 0
        for i, w in enumerate(weights):
            cumulative += w
            if r <= cumulative:
                return active[i].id
        return active[-1].id


# Global singleton
node_manager = NodeManager()
load_balancer = LoadBalancer(node_manager)
