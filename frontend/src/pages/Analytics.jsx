import { useState, useEffect } from 'react';
import { Line, Bar } from 'react-chartjs-2';
import { api } from '../services/api';
import { useWebSocket } from '../hooks/useWebSocket';
import { Card, PageHeader, Button, StatCard } from '../components/ui';

const chartOpts = { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#94a3b8' } } }, scales: { x: { ticks: { color: '#64748b' }, grid: { color: '#1e293b' } }, y: { ticks: { color: '#64748b' }, grid: { color: '#1e293b' } } } };

export default function Analytics() {
  const [timeseries, setTimeseries] = useState([]);
  const [heatmap, setHeatmap] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [attackStats, setAttackStats] = useState({ by_type: {}, by_severity: {}, total: 0 });
  const { lastMessage } = useWebSocket('analytics');

  const loadData = async () => {
    try {
      const [ts, hm, m, as] = await Promise.all([api.getTimeseries(), api.getHeatmap(), api.getMetrics(), api.getAttackAnalytics()]);
      setTimeseries(ts.data || []); setHeatmap(hm.heatmap || []); setMetrics(m); setAttackStats(as);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadData(); const iv = setInterval(loadData, 10000); return () => clearInterval(iv); }, []);
  useEffect(() => { if (lastMessage?.type === 'metrics_update') setMetrics(lastMessage.data); }, [lastMessage]);

  const cpuLine = {
    labels: timeseries.slice(-40).map((_, i) => i),
    datasets: [
      { label: 'CPU', data: timeseries.slice(-40).map(t => t.cpu_avg), borderColor: '#06d6a0', backgroundColor: 'rgba(6,214,160,0.05)', fill: true, tension: 0.4, pointRadius: 0 },
      { label: 'Memory', data: timeseries.slice(-40).map(t => t.memory_avg), borderColor: '#4361ee', backgroundColor: 'rgba(67,97,238,0.05)', fill: true, tension: 0.4, pointRadius: 0 },
      { label: 'Network', data: timeseries.slice(-40).map(t => t.network_avg), borderColor: '#f72585', backgroundColor: 'rgba(247,37,133,0.05)', fill: true, tension: 0.4, pointRadius: 0 },
    ],
  };

  const latencyLine = {
    labels: timeseries.slice(-40).map((_, i) => i),
    datasets: [{ label: 'Latency (ms)', data: timeseries.slice(-40).map(t => t.latency_avg), borderColor: '#fbbf24', backgroundColor: 'rgba(251,191,36,0.1)', fill: true, tension: 0.4, pointRadius: 0 }],
  };

  const packetBar = {
    labels: timeseries.slice(-20).map((_, i) => i),
    datasets: [
      { label: 'Packets', data: timeseries.slice(-20).map(t => t.packets_routed), backgroundColor: '#4361ee66', borderColor: '#4361ee', borderWidth: 1, borderRadius: 4 },
      { label: 'Threats', data: timeseries.slice(-20).map(t => t.threats_detected * 50), backgroundColor: '#f7258566', borderColor: '#f72585', borderWidth: 1, borderRadius: 4 },
    ],
  };

  return (
    <div>
      <PageHeader title="Analytics Engine" subtitle="Real-time performance monitoring & system analytics">
        <Button onClick={loadData}>Refresh</Button>
      </PageHeader>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Avg CPU" value={`${metrics?.avg_cpu || 0}%`} icon="⚡" color="cyan" />
        <StatCard label="Avg Memory" value={`${metrics?.avg_memory || 0}%`} icon="⬡" color="blue" />
        <StatCard label="Avg Latency" value={`${metrics?.avg_latency || 0}ms`} icon="⏱" color="amber" />
        <StatCard label="Total Attacks" value={attackStats.total} icon="⛨" color="pink" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <Card>
          <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">System Resources (Live)</h3>
          <div className="h-72"><Line data={cpuLine} options={chartOpts} /></div>
        </Card>
        <Card>
          <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">Network Latency</h3>
          <div className="h-72"><Line data={latencyLine} options={chartOpts} /></div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <Card>
          <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">Packet & Threat Activity</h3>
          <div className="h-64"><Bar data={packetBar} options={chartOpts} /></div>
        </Card>

        {/* Heatmap */}
        <Card>
          <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">Node Heatmap</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="text-nexus-muted"><th className="text-left p-1">Node</th><th className="p-1">CPU</th><th className="p-1">MEM</th><th className="p-1">NET</th><th className="p-1">LAT</th></tr></thead>
              <tbody>
                {heatmap.map((h, i) => (
                  <tr key={i} className="border-t border-nexus-border/30">
                    <td className="p-1 text-nexus-text">{h.node_name}</td>
                    {['cpu', 'memory', 'network', 'latency'].map(m => {
                      const v = h.metrics[m] || 0;
                      const bg = v > 80 ? 'bg-red-500/40' : v > 50 ? 'bg-amber-500/30' : v > 20 ? 'bg-nexus-cyan/20' : 'bg-nexus-bg';
                      return <td key={m} className={`p-1 text-center rounded ${bg}`}>{v.toFixed(0)}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
