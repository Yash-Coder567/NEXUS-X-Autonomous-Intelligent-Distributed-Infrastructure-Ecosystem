import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Line, Doughnut, Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import { api } from '../services/api';
import { useWebSocket } from '../hooks/useWebSocket';
import { Card, StatCard, PageHeader, Badge } from '../components/ui';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler);
const chartOpts = { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#94a3b8' } } }, scales: { x: { ticks: { color: '#64748b' }, grid: { color: '#1e293b' } }, y: { ticks: { color: '#64748b' }, grid: { color: '#1e293b' } } } };

export default function Dashboard() {
  const [metrics, setMetrics] = useState(null);
  const [timeseries, setTimeseries] = useState([]);
  const [attacks, setAttacks] = useState({ by_type: {}, by_severity: {}, total: 0 });
  const { lastMessage } = useWebSocket('analytics');

  useEffect(() => {
    api.getMetrics().then(setMetrics).catch(() => {});
    api.getTimeseries().then(r => setTimeseries(r.data || [])).catch(() => {});
    api.getAttackAnalytics().then(setAttacks).catch(() => {});
  }, []);

  useEffect(() => {
    if (lastMessage?.type === 'metrics_update') setMetrics(lastMessage.data);
  }, [lastMessage]);

  const cpuData = {
    labels: timeseries.slice(-30).map((_, i) => i),
    datasets: [
      { label: 'CPU %', data: timeseries.slice(-30).map(t => t.cpu_avg), borderColor: '#06d6a0', backgroundColor: 'rgba(6,214,160,0.1)', fill: true, tension: 0.4 },
      { label: 'Memory %', data: timeseries.slice(-30).map(t => t.memory_avg), borderColor: '#4361ee', backgroundColor: 'rgba(67,97,238,0.1)', fill: true, tension: 0.4 },
    ],
  };

  const networkData = {
    labels: timeseries.slice(-30).map((_, i) => i),
    datasets: [
      { label: 'Network Load', data: timeseries.slice(-30).map(t => t.network_avg), borderColor: '#f72585', backgroundColor: 'rgba(247,37,133,0.1)', fill: true, tension: 0.4 },
      { label: 'Latency (ms)', data: timeseries.slice(-30).map(t => t.latency_avg), borderColor: '#fbbf24', backgroundColor: 'rgba(251,191,36,0.1)', fill: true, tension: 0.4 },
    ],
  };

  const attackData = {
    labels: Object.keys(attacks.by_type || {}),
    datasets: [{ data: Object.values(attacks.by_type || {}), backgroundColor: ['#f72585', '#4361ee', '#06d6a0', '#fbbf24'], borderWidth: 0 }],
  };

  const sevData = {
    labels: Object.keys(attacks.by_severity || {}),
    datasets: [{ label: 'Count', data: Object.values(attacks.by_severity || {}), backgroundColor: ['#06d6a0', '#fbbf24', '#f97316', '#ef4444'], borderRadius: 6 }],
  };

  return (
    <div>
      <PageHeader title="Command Center" subtitle="Real-time infrastructure monitoring & control" />

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Nodes" value={metrics?.total_nodes ?? '—'} icon="◉" color="cyan" />
        <StatCard label="Active Nodes" value={metrics?.active_nodes ?? '—'} icon="✦" color="blue" />
        <StatCard label="Avg CPU" value={`${metrics?.avg_cpu ?? 0}%`} icon="⚡" color="purple" />
        <StatCard label="Active Threats" value={metrics?.active_attacks ?? 0} icon="⛨" color={metrics?.active_attacks > 0 ? 'red' : 'cyan'} />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <Card>
          <h3 className="text-sm font-semibold text-nexus-muted mb-3 uppercase tracking-wider">CPU & Memory</h3>
          <div className="h-64"><Line data={cpuData} options={chartOpts} /></div>
        </Card>
        <Card>
          <h3 className="text-sm font-semibold text-nexus-muted mb-3 uppercase tracking-wider">Network & Latency</h3>
          <div className="h-64"><Line data={networkData} options={chartOpts} /></div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <Card>
          <h3 className="text-sm font-semibold text-nexus-muted mb-3 uppercase tracking-wider">Attack Distribution</h3>
          <div className="h-52 flex items-center justify-center">
            {attacks.total > 0 ? <Doughnut data={attackData} options={{ ...chartOpts, scales: undefined }} /> : <span className="text-nexus-muted text-sm">No attacks recorded</span>}
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <h3 className="text-sm font-semibold text-nexus-muted mb-3 uppercase tracking-wider">Threat Severity</h3>
          <div className="h-52">
            {attacks.total > 0 ? <Bar data={sevData} options={chartOpts} /> : <div className="h-full flex items-center justify-center text-nexus-muted text-sm">No data yet</div>}
          </div>
        </Card>
      </div>

      {/* System Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Avg Latency" value={`${metrics?.avg_latency ?? 0}ms`} icon="⏱" color="amber" />
        <StatCard label="Avg Memory" value={`${metrics?.avg_memory ?? 0}%`} icon="⬡" color="purple" />
        <StatCard label="Blockchain" value={`${metrics?.blockchain_length ?? 0} blocks`} icon="⛓" color="blue" />
        <StatCard label="Packets" value={metrics?.packets_routed ?? 0} icon="⟡" color="pink" />
      </div>
    </div>
  );
}
