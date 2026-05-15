import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Scatter, Line } from 'react-chartjs-2';
import { api } from '../services/api';
import { Card, PageHeader, Button, Badge, StatCard } from '../components/ui';

const chartOpts = { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#94a3b8' } } }, scales: { x: { ticks: { color: '#64748b' }, grid: { color: '#1e293b' } }, y: { ticks: { color: '#64748b' }, grid: { color: '#1e293b' } } } };

export default function AIInsights() {
  const [anomalies, setAnomalies] = useState(null);
  const [failures, setFailures] = useState(null);
  const [traffic, setTraffic] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [a, f, t] = await Promise.all([api.getAnomalies(), api.getFailures(), api.getTraffic()]);
      setAnomalies(a); setFailures(f); setTraffic(t);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadAll(); }, []);

  const anomalyChart = anomalies ? {
    labels: anomalies.predictions.map((_, i) => `Node ${i + 1}`),
    datasets: [{
      label: 'Anomaly Score', data: anomalies.predictions.map(p => p.anomaly_score),
      borderColor: '#f72585', backgroundColor: 'rgba(247,37,133,0.1)', fill: true, tension: 0.4,
      pointBackgroundColor: anomalies.predictions.map(p => p.is_anomaly ? '#ef4444' : '#06d6a0'),
      pointRadius: 6,
    }],
  } : null;

  const failChart = failures ? {
    labels: failures.predictions.map((_, i) => `Node ${i + 1}`),
    datasets: [{
      label: 'Failure Probability', data: failures.predictions.map(p => p.anomaly_score),
      borderColor: '#fbbf24', backgroundColor: 'rgba(251,191,36,0.1)', fill: true, tension: 0.4,
      pointBackgroundColor: failures.predictions.map(p => p.is_anomaly ? '#ef4444' : '#06d6a0'),
      pointRadius: 6,
    }],
  } : null;

  const clusterColors = ['#06d6a0', '#4361ee', '#f72585', '#fbbf24'];
  const trafficChart = traffic?.clusters ? {
    datasets: traffic.clusters.map((c, i) => ({
      label: `Cluster ${c.cluster_id} (${c.traffic_level})`,
      data: [{ x: c.center[0], y: c.center[1] }],
      backgroundColor: clusterColors[i % 4], pointRadius: 12 + c.node_ids.length * 3,
    })),
  } : null;

  const anomalyCount = anomalies?.predictions?.filter(p => p.is_anomaly).length || 0;
  const failCount = failures?.predictions?.filter(p => p.is_anomaly).length || 0;

  return (
    <div>
      <PageHeader title="AI Intelligence Center" subtitle="ML-powered anomaly detection & predictive analytics">
        <Button onClick={loadAll} disabled={loading}>{loading ? 'Analyzing...' : 'Re-analyze'}</Button>
      </PageHeader>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Anomalies Detected" value={anomalyCount} icon="⟐" color={anomalyCount > 0 ? 'red' : 'cyan'} />
        <StatCard label="Failure Risks" value={failCount} icon="⚠" color={failCount > 0 ? 'amber' : 'cyan'} />
        <StatCard label="Traffic Clusters" value={traffic?.clusters?.length || 0} icon="◉" color="purple" />
        <StatCard label="Model Accuracy" value={`${((anomalies?.model_accuracy || 0) * 100).toFixed(1)}%`} icon="✦" color="blue" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <Card glow="glow-pink">
          <h3 className="text-sm font-semibold text-nexus-pink uppercase tracking-wider mb-3">Anomaly Detection (Isolation Forest)</h3>
          <div className="h-64">{anomalyChart && <Line data={anomalyChart} options={chartOpts} />}</div>
        </Card>
        <Card glow="glow-blue">
          <h3 className="text-sm font-semibold text-nexus-blue uppercase tracking-wider mb-3">Failure Prediction (Random Forest)</h3>
          <div className="h-64">{failChart && <Line data={failChart} options={chartOpts} />}</div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">Traffic Clustering (K-Means)</h3>
          <div className="h-64">{trafficChart && <Scatter data={trafficChart} options={chartOpts} />}</div>
        </Card>

        <Card>
          <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">AI Alert Feed</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {anomalies?.predictions?.filter(p => p.is_anomaly).map((p, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                className="flex items-center justify-between p-2 bg-nexus-red/5 border border-nexus-red/20 rounded-lg text-xs">
                <div className="flex items-center gap-2">
                  <Badge color="red">ANOMALY</Badge>
                  <span>Node detected with anomaly score {p.anomaly_score.toFixed(3)}</span>
                </div>
              </motion.div>
            ))}
            {failures?.predictions?.filter(p => p.is_anomaly).map((p, i) => (
              <motion.div key={`f${i}`} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                className="flex items-center justify-between p-2 bg-nexus-amber/5 border border-nexus-amber/20 rounded-lg text-xs">
                <div className="flex items-center gap-2">
                  <Badge color="amber">RISK</Badge>
                  <span>Failure probability: {(p.anomaly_score * 100).toFixed(1)}%</span>
                </div>
              </motion.div>
            ))}
            {anomalyCount === 0 && failCount === 0 && <p className="text-nexus-muted text-center py-8">All systems nominal</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}
