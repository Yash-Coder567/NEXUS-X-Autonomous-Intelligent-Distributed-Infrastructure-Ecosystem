"""
NEXUS-X OS Simulator — CPU Scheduling (FCFS, SJF, RR, Priority), Memory, Deadlock.
"""
import uuid
from typing import List, Dict
from dataclasses import dataclass, field


@dataclass
class Process:
    name: str
    arrival_time: float = 0.0
    burst_time: float = 1.0
    priority: int = 1
    remaining_time: float = 0.0
    start_time: float = -1
    completion_time: float = 0.0

    def __post_init__(self):
        self.remaining_time = self.burst_time


class OSSimulator:
    """Implements CPU scheduling algorithms with Gantt chart generation."""

    def fcfs(self, processes: List[Process]) -> dict:
        procs = sorted(processes, key=lambda p: p.arrival_time)
        time_cursor = 0.0; results = []; gantt = []
        for p in procs:
            if time_cursor < p.arrival_time:
                gantt.append({"process":"idle","start":time_cursor,"end":p.arrival_time})
                time_cursor = p.arrival_time
            start = time_cursor; end = start + p.burst_time
            gantt.append({"process":p.name,"start":start,"end":end})
            results.append({"process_name":p.name,"arrival_time":p.arrival_time,"burst_time":p.burst_time,
                "start_time":start,"completion_time":end,"turnaround_time":end-p.arrival_time,
                "waiting_time":start-p.arrival_time,"priority":p.priority})
            time_cursor = end
        return self._build_response("fcfs", results, gantt)

    def sjf(self, processes: List[Process]) -> dict:
        remaining = [Process(p.name,p.arrival_time,p.burst_time,p.priority) for p in processes]
        done = []; gantt = []; time_cursor = 0.0
        while remaining:
            available = [p for p in remaining if p.arrival_time <= time_cursor]
            if not available:
                next_arrival = min(p.arrival_time for p in remaining)
                gantt.append({"process":"idle","start":time_cursor,"end":next_arrival})
                time_cursor = next_arrival; continue
            p = min(available, key=lambda x: x.burst_time)
            remaining.remove(p)
            start = time_cursor; end = start + p.burst_time
            gantt.append({"process":p.name,"start":start,"end":end})
            done.append({"process_name":p.name,"arrival_time":p.arrival_time,"burst_time":p.burst_time,
                "start_time":start,"completion_time":end,"turnaround_time":end-p.arrival_time,
                "waiting_time":start-p.arrival_time,"priority":p.priority})
            time_cursor = end
        return self._build_response("sjf", done, gantt)

    def round_robin(self, processes: List[Process], quantum: float = 2.0) -> dict:
        queue = [Process(p.name,p.arrival_time,p.burst_time,p.priority) for p in processes]
        queue.sort(key=lambda p: p.arrival_time)
        ready = []; gantt = []; completion = {}; time_cursor = 0.0; idx = 0
        while queue or ready:
            while idx < len(queue) and queue[idx].arrival_time <= time_cursor:
                ready.append(queue[idx]); idx += 1
            if not ready:
                if idx < len(queue):
                    gantt.append({"process":"idle","start":time_cursor,"end":queue[idx].arrival_time})
                    time_cursor = queue[idx].arrival_time; continue
                break
            p = ready.pop(0)
            exec_time = min(quantum, p.remaining_time)
            if p.start_time < 0: p.start_time = time_cursor
            gantt.append({"process":p.name,"start":time_cursor,"end":time_cursor+exec_time})
            time_cursor += exec_time; p.remaining_time -= exec_time
            while idx < len(queue) and queue[idx].arrival_time <= time_cursor:
                ready.append(queue[idx]); idx += 1
            if p.remaining_time > 0:
                ready.append(p)
            else:
                completion[p.name] = {"process_name":p.name,"arrival_time":p.arrival_time,
                    "burst_time":p.burst_time,"start_time":p.start_time,"completion_time":time_cursor,
                    "turnaround_time":time_cursor-p.arrival_time,
                    "waiting_time":time_cursor-p.arrival_time-p.burst_time,"priority":p.priority}
        return self._build_response("round_robin", list(completion.values()), gantt)

    def priority_scheduling(self, processes: List[Process]) -> dict:
        remaining = [Process(p.name,p.arrival_time,p.burst_time,p.priority) for p in processes]
        done = []; gantt = []; time_cursor = 0.0
        while remaining:
            available = [p for p in remaining if p.arrival_time <= time_cursor]
            if not available:
                next_arrival = min(p.arrival_time for p in remaining)
                gantt.append({"process":"idle","start":time_cursor,"end":next_arrival})
                time_cursor = next_arrival; continue
            p = min(available, key=lambda x: x.priority)
            remaining.remove(p)
            start = time_cursor; end = start + p.burst_time
            gantt.append({"process":p.name,"start":start,"end":end})
            done.append({"process_name":p.name,"arrival_time":p.arrival_time,"burst_time":p.burst_time,
                "start_time":start,"completion_time":end,"turnaround_time":end-p.arrival_time,
                "waiting_time":start-p.arrival_time,"priority":p.priority})
            time_cursor = end
        return self._build_response("priority", done, gantt)

    def _build_response(self, algo, results, gantt):
        if not results: return {"algorithm":algo,"results":[],"avg_turnaround":0,"avg_waiting":0,"cpu_utilization":0,"gantt_chart":gantt}
        avg_t = sum(r["turnaround_time"] for r in results)/len(results)
        avg_w = sum(r["waiting_time"] for r in results)/len(results)
        total = max(r["completion_time"] for r in results)
        busy = sum(r["burst_time"] for r in results)
        return {"algorithm":algo,"results":results,"avg_turnaround":round(avg_t,2),
            "avg_waiting":round(avg_w,2),"cpu_utilization":round((busy/total)*100,2) if total>0 else 0,
            "gantt_chart":gantt}

    def simulate_memory(self, total_memory: int = 1024, blocks: List[dict] = None):
        if blocks is None:
            blocks = [{"name":f"P{i}","size":s} for i,s in enumerate([120,250,75,300,150,80],1)]
        allocated = []; free = total_memory
        for b in blocks:
            if b["size"] <= free:
                allocated.append({**b,"status":"allocated","address":total_memory-free})
                free -= b["size"]
            else:
                allocated.append({**b,"status":"failed","address":-1})
        return {"total_memory":total_memory,"free_memory":free,"blocks":allocated,
            "utilization":round(((total_memory-free)/total_memory)*100,2)}

    def detect_deadlock(self, resources: int = 3, processes: int = 3):
        """Simulate a resource allocation graph and detect cycles (deadlock)."""
        import random
        alloc = [[random.randint(0,2) for _ in range(resources)] for _ in range(processes)]
        request = [[random.randint(0,3) for _ in range(resources)] for _ in range(processes)]
        available = [random.randint(1,5) for _ in range(resources)]
        # Banker's safety check
        work = available[:]; finish = [False]*processes; safe_seq = []
        for _ in range(processes):
            for i in range(processes):
                if not finish[i] and all(request[i][j]<=work[j] for j in range(resources)):
                    work = [work[j]+alloc[i][j] for j in range(resources)]
                    finish[i] = True; safe_seq.append(f"P{i}")
                    break
        is_deadlocked = not all(finish)
        return {"is_deadlocked":is_deadlocked,"safe_sequence":safe_seq,
            "allocation":alloc,"request":request,"available":available,
            "deadlocked_processes":[f"P{i}" for i in range(processes) if not finish[i]]}

os_simulator = OSSimulator()
