"""
NEXUS-X Analytics Engine — Metrics collection, aggregation, heatmap generation.
"""
import random, time
from datetime import datetime, timedelta
from typing import List, Dict
from collections import defaultdict


class AnalyticsEngine:
    def __init__(self):
        self.metrics_history: List[dict] = []
        self._generate_initial_data()

    def _generate_initial_data(self):
        """Generate some historical metrics for charts."""
        now = datetime.utcnow()
        for i in range(60):
            ts = (now - timedelta(minutes=60-i)).isoformat()
            self.metrics_history.append({
                "timestamp": ts,
                "cpu_avg": round(random.uniform(20, 70), 2),
                "memory_avg": round(random.uniform(30, 65), 2),
                "network_avg": round(random.uniform(10, 50), 2),
                "latency_avg": round(random.uniform(2, 20), 2),
                "packets_routed": random.randint(50, 500),
                "threats_detected": random.randint(0, 5),
            })

    def record_metric(self, metric_type: str, value: float, node_id: str = None):
        self.metrics_history.append({
            "timestamp": datetime.utcnow().isoformat(),
            "metric_type": metric_type,
            "value": value,
            "node_id": node_id,
        })

    def get_system_metrics(self, nodes_data: List[dict], attacks: List[dict], chain_length: int) -> dict:
        active = [n for n in nodes_data if n.get("status") == "active"]
        return {
            "total_nodes": len(nodes_data),
            "active_nodes": len(active),
            "avg_cpu": round(sum(n.get("cpu_usage", 0) for n in nodes_data) / max(1, len(nodes_data)), 2),
            "avg_memory": round(sum(n.get("memory_usage", 0) for n in nodes_data) / max(1, len(nodes_data)), 2),
            "avg_latency": round(sum(n.get("latency", 0) for n in nodes_data) / max(1, len(nodes_data)), 2),
            "active_attacks": len([a for a in attacks if a.get("status") == "active"]),
            "blockchain_length": chain_length,
            "packets_routed": random.randint(100, 1000),
        }

    def get_time_series(self, limit: int = 60) -> List[dict]:
        return self.metrics_history[-limit:]

    def generate_heatmap(self, nodes_data: List[dict]) -> List[dict]:
        """Generate heatmap data for each node across multiple metrics."""
        result = []
        for n in nodes_data:
            result.append({
                "node_id": n["id"],
                "node_name": n.get("name", "Unknown"),
                "metrics": {
                    "cpu": n.get("cpu_usage", 0),
                    "memory": n.get("memory_usage", 0),
                    "network": n.get("network_load", 0),
                    "latency": n.get("latency", 0),
                }
            })
        return result

    def get_attack_frequency(self, attacks: List[dict]) -> dict:
        freq = defaultdict(int)
        severity_dist = defaultdict(int)
        for a in attacks:
            freq[a.get("attack_type", "unknown")] += 1
            severity_dist[a.get("severity", "medium")] += 1
        return {"by_type": dict(freq), "by_severity": dict(severity_dist), "total": len(attacks)}

    def add_tick(self, nodes_data: List[dict]):
        """Record a new time-series data point from current state."""
        if not nodes_data:
            return
        self.metrics_history.append({
            "timestamp": datetime.utcnow().isoformat(),
            "cpu_avg": round(sum(n.get("cpu_usage", 0) for n in nodes_data) / len(nodes_data), 2),
            "memory_avg": round(sum(n.get("memory_usage", 0) for n in nodes_data) / len(nodes_data), 2),
            "network_avg": round(sum(n.get("network_load", 0) for n in nodes_data) / len(nodes_data), 2),
            "latency_avg": round(sum(n.get("latency", 0) for n in nodes_data) / len(nodes_data), 2),
            "packets_routed": random.randint(50, 500),
            "threats_detected": random.randint(0, 3),
        })
        # Keep only last 200 entries
        if len(self.metrics_history) > 200:
            self.metrics_history = self.metrics_history[-200:]


analytics_engine = AnalyticsEngine()
