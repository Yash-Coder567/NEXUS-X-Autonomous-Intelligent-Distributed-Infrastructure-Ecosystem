import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Bar } from 'react-chartjs-2';
import { api } from '../services/api';
import { useStore } from '../store/useStore';
import { Card, PageHeader, Button, Select, Badge } from '../components/ui';

export default function Routing() {
  const { nodes } = useStore();
  const [source, setSource] = useState('');
  const [dest, setDest] = useState('');
  const [algo, setAlgo] = useState('dijkstra');
  const [result, setResult] = useState(null);
  const [benchmark, setBenchmark] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeStep, setActiveStep] = useState(-1);

  useEffect(() => {
    if (nodes.length >= 2 && !source) { setSource(nodes[0].id); setDest(nodes[nodes.length - 1].id); }
  }, [nodes]);

  const computeRoute = async () => {
    setLoading(true); setActiveStep(-1); setBenchmark(null);
    try {
      const r = await api.computeRoute({ source_id: source, destination_id: dest, algorithm: algo });
      setResult(r);
      // Animate steps
      for (let i = 0; i < (r.steps?.length || 0); i++) {
        setActiveStep(i);
        await new Promise(res => setTimeout(res, 300));
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const runBenchmark = async () => {
    setLoading(true);
    try {
      const b = await api.benchmarkRoute({ source_id: source, destination_id: dest, algorithm: 'dijkstra' });
      setBenchmark(b); setResult(null);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const nodeOpts = nodes.map(n => ({ value: n.id, label: n.name }));
  const algoOpts = [
    { value: 'dijkstra', label: 'Dijkstra' }, { value: 'astar', label: 'A* Search' },
    { value: 'bellman_ford', label: 'Bellman-Ford' }, { value: 'floyd_warshall', label: 'Floyd-Warshall' },
  ];

  const benchChart = benchmark ? {
    labels: benchmark.results.map(r => r.algorithm),
    datasets: [
      { label: 'Execution Time (ms)', data: benchmark.results.map(r => r.execution_time_ms), backgroundColor: ['#06d6a0', '#4361ee', '#f72585', '#fbbf24'], borderRadius: 8 },
    ],
  } : null;

  const hopChart = benchmark ? {
    labels: benchmark.results.map(r => r.algorithm),
    datasets: [
      { label: 'Total Weight', data: benchmark.results.map(r => r.total_weight), backgroundColor: ['#06d6a066', '#4361ee66', '#f7258566', '#fbbf2466'], borderColor: ['#06d6a0', '#4361ee', '#f72585', '#fbbf24'], borderWidth: 2, borderRadius: 8 },
    ],
  } : null;

  const chartOpts = { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#94a3b8' } } }, scales: { x: { ticks: { color: '#64748b' }, grid: { color: '#1e293b' } }, y: { ticks: { color: '#64748b' }, grid: { color: '#1e293b' } } } };

  const nodeName = (id) => nodes.find(n => n.id === id)?.name || id.slice(0, 8);

  return (
    <div>
      <PageHeader title="DAA Routing Engine" subtitle="Shortest path algorithms with step-by-step visualization" />

      {/* Controls */}
      <Card className="mb-4">
        <div className="flex flex-wrap items-end gap-4">
          <div><label className="text-xs text-nexus-muted block mb-1">Source</label><Select value={source} onChange={setSource} options={nodeOpts} /></div>
          <div><label className="text-xs text-nexus-muted block mb-1">Destination</label><Select value={dest} onChange={setDest} options={nodeOpts} /></div>
          <div><label className="text-xs text-nexus-muted block mb-1">Algorithm</label><Select value={algo} onChange={setAlgo} options={algoOpts} /></div>
          <Button onClick={computeRoute} disabled={loading || !source || !dest}>{loading ? 'Computing...' : 'Compute Route'}</Button>
          <Button variant="purple" onClick={runBenchmark} disabled={loading || !source || !dest}>Benchmark All</Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Route Result */}
        {result && (
          <Card glow="glow-cyan">
            <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">
              Route — <span className="neon-cyan">{result.algorithm}</span>
            </h3>
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="text-center p-2 bg-nexus-bg rounded-lg"><div className="text-xs text-nexus-muted">Hops</div><div className="text-xl font-bold text-nexus-cyan">{result.hops}</div></div>
              <div className="text-center p-2 bg-nexus-bg rounded-lg"><div className="text-xs text-nexus-muted">Weight</div><div className="text-xl font-bold text-nexus-blue">{result.total_weight}</div></div>
              <div className="text-center p-2 bg-nexus-bg rounded-lg"><div className="text-xs text-nexus-muted">Time</div><div className="text-xl font-bold text-nexus-purple">{result.execution_time_ms}ms</div></div>
            </div>
            {/* Path visualization */}
            <div className="flex flex-wrap items-center gap-1 mb-4">
              {result.path.map((nid, i) => (
                <motion.div key={i} initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.15 }} className="flex items-center gap-1">
                  <span className={`px-2 py-1 rounded text-xs font-mono ${i === 0 || i === result.path.length - 1 ? 'bg-nexus-cyan/20 text-nexus-cyan' : 'bg-nexus-card text-nexus-text'}`}>{nodeName(nid)}</span>
                  {i < result.path.length - 1 && <span className="text-nexus-muted">→</span>}
                </motion.div>
              ))}
            </div>
            {/* Steps */}
            <div className="max-h-48 overflow-y-auto space-y-1">
              {result.steps?.map((step, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: activeStep >= i ? 1 : 0.3, x: 0 }} transition={{ delay: i * 0.05 }}
                  className={`text-xs p-2 rounded ${activeStep === i ? 'bg-nexus-cyan/10 border border-nexus-cyan/30' : 'bg-nexus-bg'}`}>
                  <span className="text-nexus-muted">Step {i + 1}:</span> Visit <span className="text-nexus-cyan">{nodeName(step.node_id)}</span>
                  <span className="text-nexus-muted ml-2">({step.visited?.length} visited)</span>
                </motion.div>
              ))}
            </div>
          </Card>
        )}

        {/* Benchmark Results */}
        {benchmark && (
          <>
            <Card glow="glow-purple">
              <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">Execution Time Comparison</h3>
              <div className="h-64"><Bar data={benchChart} options={chartOpts} /></div>
            </Card>
            <Card>
              <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">Path Weight Comparison</h3>
              <div className="h-64"><Bar data={hopChart} options={chartOpts} /></div>
            </Card>
            <Card>
              <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">Algorithm Details</h3>
              <div className="space-y-2">
                {benchmark.results.map((r, i) => (
                  <div key={i} className="flex items-center justify-between p-2 bg-nexus-bg rounded-lg text-xs">
                    <Badge color={['cyan', 'blue', 'pink', 'amber'][i]}>{r.algorithm}</Badge>
                    <span>Path: {r.path.length > 0 ? r.path.map(nodeName).join(' → ') : 'No path'}</span>
                    <span className="text-nexus-muted">{r.execution_time_ms}ms</span>
                  </div>
                ))}
              </div>
            </Card>
          </>
        )}

        {!result && !benchmark && (
          <Card className="lg:col-span-2 text-center py-16">
            <span className="text-4xl mb-4 block">⟡</span>
            <p className="text-nexus-muted">Select source, destination, and algorithm to compute a route</p>
          </Card>
        )}
      </div>
    </div>
  );
}
