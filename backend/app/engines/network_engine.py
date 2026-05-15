"""
NEXUS-X Networking Engine — Packet routing, TCP simulation, congestion control.
"""
import uuid, random, time
from typing import List, Dict, Optional
from datetime import datetime


class Packet:
    def __init__(self, source: str, destination: str, payload: str = "DATA", protocol: str = "TCP", ttl: int = 64):
        self.id = str(uuid.uuid4())
        self.source = source
        self.destination = destination
        self.payload = payload
        self.protocol = protocol
        self.ttl = ttl
        self.hops: List[str] = [source]
        self.status = "in_transit"
        self.latency = 0.0
        self.created_at = datetime.utcnow().isoformat()

    def to_dict(self):
        return {"id":self.id,"source":self.source,"destination":self.destination,
            "payload":self.payload,"protocol":self.protocol,"ttl":self.ttl,
            "hops":self.hops,"status":self.status,"latency":round(self.latency,2)}


class NetworkEngine:
    def __init__(self):
        self.routing_table: Dict[str, Dict[str, dict]] = {}
        self.packets: List[Packet] = []
        self.congestion_levels: Dict[str, float] = {}

    def build_routing_table(self, adjacency_list: Dict[str, List[tuple]], node_ids: List[str]):
        """Build routing tables for each node using shortest paths."""
        self.routing_table.clear()
        for src in node_ids:
            self.routing_table[src] = {}
            import heapq
            dist = {n: float('inf') for n in node_ids}; dist[src] = 0
            prev = {n: None for n in node_ids}; pq = [(0, src)]; vis = set()
            while pq:
                d, u = heapq.heappop(pq)
                if u in vis: continue
                vis.add(u)
                for v, w in adjacency_list.get(u, []):
                    if v not in vis and d+w < dist[v]:
                        dist[v]=d+w; prev[v]=u; heapq.heappush(pq,(dist[v],v))
            for dst in node_ids:
                if dst == src: continue
                nh = dst
                cur = dst
                while prev.get(cur) and prev[cur] != src:
                    cur = prev[cur]
                if prev.get(cur) == src: nh = cur
                self.routing_table[src][dst] = {"next_hop":nh,"metric":round(dist[dst],2),"interface":f"eth-{src[:4]}"}

    def send_packet(self, source: str, destination: str, path: List[str], payload: str = "DATA", protocol: str = "TCP"):
        pkt = Packet(source, destination, payload, protocol)
        total_latency = 0.0
        for i, hop in enumerate(path[1:], 1):
            pkt.ttl -= 1
            if pkt.ttl <= 0:
                pkt.status = "dropped_ttl"; break
            hop_latency = random.uniform(0.5, 5.0)
            congestion = self.congestion_levels.get(hop, 0)
            hop_latency *= (1 + congestion)
            total_latency += hop_latency
            pkt.hops.append(hop)
        if pkt.ttl > 0: pkt.status = "delivered"
        pkt.latency = total_latency
        self.packets.append(pkt)
        return pkt

    def simulate_tcp_handshake(self, client: str, server: str):
        return {"steps":[
            {"step":1,"type":"SYN","from":client,"to":server,"seq":1000,"ack":0,"description":"Client initiates connection"},
            {"step":2,"type":"SYN-ACK","from":server,"to":client,"seq":5000,"ack":1001,"description":"Server acknowledges and synchronizes"},
            {"step":3,"type":"ACK","from":client,"to":server,"seq":1001,"ack":5001,"description":"Connection established"},
        ],"status":"connected","client":client,"server":server}

    def simulate_congestion(self, node_ids: List[str]):
        for nid in node_ids:
            self.congestion_levels[nid] = round(random.uniform(0, 1.5), 2)
        return {nid: self.congestion_levels[nid] for nid in node_ids}

    def get_routing_table(self, node_id: str):
        return [{"destination":dst,"next_hop":info["next_hop"],"metric":info["metric"],
            "interface":info["interface"]} for dst, info in self.routing_table.get(node_id, {}).items()]

    def get_packet_history(self, limit: int = 50):
        return [p.to_dict() for p in self.packets[-limit:]]

network_engine = NetworkEngine()
