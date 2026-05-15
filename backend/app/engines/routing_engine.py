"""
NEXUS-X DAA Routing Engine — Dijkstra, A*, Bellman-Ford, Floyd-Warshall.
"""
import heapq, time, math
from typing import Dict, List, Tuple


class RoutingEngine:
    def __init__(self):
        self.graph: Dict[str, List[Tuple[str, float]]] = {}
        self.node_positions: Dict[str, Tuple[float, float, float]] = {}

    def set_graph(self, adj: Dict[str, List[Tuple[str, float]]]):
        self.graph = adj

    def set_positions(self, pos: Dict[str, Tuple[float, float, float]]):
        self.node_positions = pos

    def _reconstruct(self, prev, src, dst):
        path, cur = [], dst
        while cur is not None:
            path.append(cur)
            if cur == src: break
            cur = prev.get(cur)
        path.reverse()
        return path if path and path[0] == src else []

    def dijkstra(self, src, dst):
        t = time.perf_counter()
        dist = {n: float('inf') for n in self.graph}; dist[src] = 0
        prev = {n: None for n in self.graph}; vis = set(); pq = [(0, src)]; steps = []
        while pq:
            d, u = heapq.heappop(pq)
            if u in vis: continue
            vis.add(u)
            steps.append({"node_id": u, "visited": list(vis),
                "current_distances": {k: round(v,2) if v!=float('inf') else -1 for k,v in dist.items()}})
            if u == dst: break
            for v, w in self.graph.get(u, []):
                if v not in vis and d + w < dist[v]:
                    dist[v] = d + w; prev[v] = u; heapq.heappush(pq, (dist[v], v))
        path = self._reconstruct(prev, src, dst)
        return {"algorithm":"dijkstra","source":src,"destination":dst,"path":path,
            "total_weight":round(dist.get(dst,0),2),"hops":max(0,len(path)-1),
            "execution_time_ms":round((time.perf_counter()-t)*1000,4),"steps":steps}

    def astar(self, src, dst):
        t = time.perf_counter()
        def h(a,b):
            if a in self.node_positions and b in self.node_positions:
                ax,ay,az=self.node_positions[a]; bx,by,bz=self.node_positions[b]
                return math.sqrt((ax-bx)**2+(ay-by)**2+(az-bz)**2)
            return 0
        g = {n: float('inf') for n in self.graph}; g[src] = 0
        prev = {n: None for n in self.graph}; vis = set(); pq = [(h(src,dst), src)]; steps = []
        while pq:
            _, u = heapq.heappop(pq)
            if u in vis: continue
            vis.add(u)
            steps.append({"node_id":u,"visited":list(vis),
                "current_distances":{k:round(v,2) if v!=float('inf') else -1 for k,v in g.items()}})
            if u == dst: break
            for v, w in self.graph.get(u, []):
                if v not in vis:
                    ng = g[u] + w
                    if ng < g[v]: g[v]=ng; prev[v]=u; heapq.heappush(pq,(ng+h(v,dst),v))
        path = self._reconstruct(prev, src, dst)
        return {"algorithm":"astar","source":src,"destination":dst,"path":path,
            "total_weight":round(g.get(dst,0),2),"hops":max(0,len(path)-1),
            "execution_time_ms":round((time.perf_counter()-t)*1000,4),"steps":steps}

    def bellman_ford(self, src, dst):
        t = time.perf_counter()
        nodes = list(self.graph.keys()); dist = {n:float('inf') for n in nodes}; dist[src]=0
        prev = {n:None for n in nodes}; steps = []
        edges = [(u,v,w) for u in self.graph for v,w in self.graph[u]]
        for i in range(len(nodes)-1):
            upd = False
            for u,v,w in edges:
                if dist[u]+w < dist[v]: dist[v]=dist[u]+w; prev[v]=u; upd=True
            steps.append({"node_id":f"iter-{i+1}","visited":[n for n in nodes if dist[n]<float('inf')],
                "current_distances":{k:round(v,2) if v!=float('inf') else -1 for k,v in dist.items()}})
            if not upd: break
        path = self._reconstruct(prev, src, dst)
        return {"algorithm":"bellman_ford","source":src,"destination":dst,"path":path,
            "total_weight":round(dist.get(dst,0),2),"hops":max(0,len(path)-1),
            "execution_time_ms":round((time.perf_counter()-t)*1000,4),"steps":steps}

    def floyd_warshall(self, src, dst):
        t = time.perf_counter()
        nodes = list(self.graph.keys()); n=len(nodes); idx={nd:i for i,nd in enumerate(nodes)}
        dist=[[float('inf')]*n for _ in range(n)]; nxt=[[None]*n for _ in range(n)]; steps=[]
        for i in range(n): dist[i][i]=0
        for u in self.graph:
            for v,w in self.graph[u]: dist[idx[u]][idx[v]]=w; nxt[idx[u]][idx[v]]=v
        for k in range(n):
            for i in range(n):
                for j in range(n):
                    if dist[i][k]+dist[k][j]<dist[i][j]:
                        dist[i][j]=dist[i][k]+dist[k][j]; nxt[i][j]=nxt[i][k]
            si=idx.get(src,0)
            steps.append({"node_id":nodes[k],"visited":nodes[:k+1],
                "current_distances":{nodes[j]:round(dist[si][j],2) if dist[si][j]!=float('inf') else -1 for j in range(n)}})
        si,di=idx.get(src),idx.get(dst); path=[]
        if si is not None and di is not None and nxt[si][di] is not None:
            cur=src; path.append(cur)
            while cur!=dst:
                cur=nxt[idx[cur]][di]
                if cur is None: path=[]; break
                path.append(cur)
        return {"algorithm":"floyd_warshall","source":src,"destination":dst,"path":path,
            "total_weight":round(dist[idx.get(src,0)][idx.get(dst,0)],2) if src in idx and dst in idx else -1,
            "hops":max(0,len(path)-1),"execution_time_ms":round((time.perf_counter()-t)*1000,4),"steps":steps}

    def benchmark(self, src, dst):
        return {"source":src,"destination":dst,"results":[
            self.dijkstra(src,dst),self.astar(src,dst),self.bellman_ford(src,dst),self.floyd_warshall(src,dst)]}

routing_engine = RoutingEngine()
