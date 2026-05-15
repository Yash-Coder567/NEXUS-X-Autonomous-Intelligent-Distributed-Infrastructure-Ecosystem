import { useState } from 'react';
import { motion } from 'framer-motion';
import { Bar } from 'react-chartjs-2';
import { api } from '../services/api';
import { Card, PageHeader, Button, Select, Badge } from '../components/ui';

const chartOpts = { responsive: true, maintainAspectRatio: false, indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#64748b' }, grid: { color: '#1e293b' } }, y: { ticks: { color: '#94a3b8' }, grid: { color: '#1e293b' } } } };
const defaultProcesses = [
  { name: 'P1', arrival_time: 0, burst_time: 5, priority: 3 },
  { name: 'P2', arrival_time: 1, burst_time: 3, priority: 1 },
  { name: 'P3', arrival_time: 2, burst_time: 8, priority: 4 },
  { name: 'P4', arrival_time: 3, burst_time: 2, priority: 2 },
  { name: 'P5', arrival_time: 4, burst_time: 4, priority: 5 },
];
const colors = ['#06d6a0', '#4361ee', '#f72585', '#fbbf24', '#7c3aed', '#f97316', '#06b6d4', '#ec4899'];

export default function OSSimulator() {
  const [processes, setProcesses] = useState(defaultProcesses);
  const [algo, setAlgo] = useState('fcfs');
  const [quantum, setQuantum] = useState(2);
  const [result, setResult] = useState(null);
  const [memory, setMemory] = useState(null);
  const [deadlock, setDeadlock] = useState(null);
  const [loading, setLoading] = useState(false);

  const runScheduler = async () => {
    setLoading(true);
    try {
      const r = await api.runScheduler({ processes, algorithm: algo, time_quantum: parseFloat(quantum) });
      setResult(r);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const loadMemory = async () => { try { setMemory(await api.getMemory()); } catch (e) { console.error(e); } };
  const loadDeadlock = async () => { try { setDeadlock(await api.getDeadlock()); } catch (e) { console.error(e); } };

  const ganttWidth = result ? Math.max(...result.gantt_chart.map(g => g.end)) : 0;

  const waitChart = result ? {
    labels: result.results.map(r => r.process_name),
    datasets: [
      { label: 'Waiting', data: result.results.map(r => r.waiting_time), backgroundColor: '#f7258566', borderColor: '#f72585', borderWidth: 1, borderRadius: 4 },
      { label: 'Turnaround', data: result.results.map(r => r.turnaround_time), backgroundColor: '#4361ee66', borderColor: '#4361ee', borderWidth: 1, borderRadius: 4 },
    ],
  } : null;

  return (
    <div>
      <PageHeader title="OS Simulator" subtitle="CPU scheduling, memory allocation & deadlock detection" />

      <Card className="mb-4">
        <div className="flex flex-wrap items-end gap-4">
          <div><label className="text-xs text-nexus-muted block mb-1">Algorithm</label>
            <Select value={algo} onChange={setAlgo} options={[
              { value: 'fcfs', label: 'FCFS' }, { value: 'sjf', label: 'SJF' },
              { value: 'round_robin', label: 'Round Robin' }, { value: 'priority', label: 'Priority' },
            ]} /></div>
          {algo === 'round_robin' && <div><label className="text-xs text-nexus-muted block mb-1">Quantum</label>
            <input type="number" min="1" max="10" value={quantum} onChange={e => setQuantum(e.target.value)}
              className="w-20 bg-nexus-card border border-nexus-border text-nexus-text rounded-lg px-2 py-2 text-sm" /></div>}
          <Button onClick={runScheduler} disabled={loading}>{loading ? 'Running...' : 'Run Scheduler'}</Button>
          <Button variant="purple" onClick={loadMemory}>Memory Sim</Button>
          <Button variant="secondary" onClick={loadDeadlock}>Deadlock Check</Button>
        </div>
      </Card>

      {/* Process Table */}
      <Card className="mb-4">
        <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">Process Queue</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead><tr className="text-nexus-muted border-b border-nexus-border">
              <th className="text-left p-2">Name</th><th className="text-left p-2">Arrival</th>
              <th className="text-left p-2">Burst</th><th className="text-left p-2">Priority</th>
            </tr></thead>
            <tbody>{processes.map((p, i) => (
              <tr key={i} className="border-b border-nexus-border/50">
                <td className="p-2"><span style={{ color: colors[i % colors.length] }}>●</span> {p.name}</td>
                <td className="p-2">{p.arrival_time}</td><td className="p-2">{p.burst_time}</td><td className="p-2">{p.priority}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </Card>

      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
          {/* Gantt Chart */}
          <Card glow="glow-cyan">
            <h3 className="text-sm font-semibold neon-cyan uppercase tracking-wider mb-3">Gantt Chart — {result.algorithm.toUpperCase()}</h3>
            <div className="space-y-1 overflow-x-auto pb-2">
              {result.gantt_chart.map((g, i) => (
                <motion.div key={i} initial={{ width: 0 }} animate={{ width: `${((g.end - g.start) / ganttWidth) * 100}%` }}
                  transition={{ delay: i * 0.1, duration: 0.3 }}
                  style={{ marginLeft: `${(g.start / ganttWidth) * 100}%`, backgroundColor: g.process === 'idle' ? '#374151' : colors[processes.findIndex(p => p.name === g.process) % colors.length] }}
                  className="h-8 rounded flex items-center px-2 text-xs text-white font-medium min-w-[30px]">
                  {g.process} <span className="ml-auto text-white/60">{g.start}-{g.end}</span>
                </motion.div>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-3 mt-4 text-center">
              <div className="bg-nexus-bg rounded-lg p-2"><div className="text-xs text-nexus-muted">Avg Turnaround</div><div className="text-lg font-bold text-nexus-cyan">{result.avg_turnaround}</div></div>
              <div className="bg-nexus-bg rounded-lg p-2"><div className="text-xs text-nexus-muted">Avg Waiting</div><div className="text-lg font-bold text-nexus-blue">{result.avg_waiting}</div></div>
              <div className="bg-nexus-bg rounded-lg p-2"><div className="text-xs text-nexus-muted">CPU Util</div><div className="text-lg font-bold text-nexus-purple">{result.cpu_utilization}%</div></div>
            </div>
          </Card>

          <Card>
            <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">Process Times</h3>
            <div className="h-64">{waitChart && <Bar data={waitChart} options={{ ...chartOpts, indexAxis: 'x', plugins: { legend: { labels: { color: '#94a3b8' } } } }} />}</div>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {memory && (
          <Card>
            <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">Memory Allocation</h3>
            <div className="flex gap-1 h-10 rounded overflow-hidden mb-3">
              {memory.blocks.map((b, i) => (
                <div key={i} style={{ width: `${(b.size / memory.total_memory) * 100}%`, backgroundColor: b.status === 'allocated' ? colors[i % colors.length] : '#374151' }}
                  className="flex items-center justify-center text-xs text-white font-mono" title={`${b.name}: ${b.size}KB`}>
                  {b.name}
                </div>
              ))}
            </div>
            <div className="flex justify-between text-xs text-nexus-muted">
              <span>Total: {memory.total_memory}KB</span><span>Free: {memory.free_memory}KB</span><span>Util: {memory.utilization}%</span>
            </div>
          </Card>
        )}
        {deadlock && (
          <Card glow={deadlock.is_deadlocked ? 'glow-pink' : 'glow-cyan'}>
            <h3 className="text-sm font-semibold uppercase tracking-wider mb-3">
              {deadlock.is_deadlocked ? <span className="text-nexus-red">⚠ Deadlock Detected</span> : <span className="neon-cyan">✓ No Deadlock</span>}
            </h3>
            {!deadlock.is_deadlocked && <div className="text-xs"><span className="text-nexus-muted">Safe Sequence: </span><span className="text-nexus-cyan">{deadlock.safe_sequence.join(' → ')}</span></div>}
            {deadlock.is_deadlocked && <div className="text-xs"><span className="text-nexus-muted">Deadlocked: </span><span className="text-nexus-red">{deadlock.deadlocked_processes.join(', ')}</span></div>}
            <div className="mt-3 text-xs text-nexus-muted">Available: [{deadlock.available.join(', ')}]</div>
          </Card>
        )}
      </div>
    </div>
  );
}
