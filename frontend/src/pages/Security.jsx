import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../services/api';
import { useStore } from '../store/useStore';
import { useWebSocket } from '../hooks/useWebSocket';
import { Card, PageHeader, Button, Select, Badge, StatCard } from '../components/ui';

export default function Security() {
  const { nodes } = useStore();
  const [attacks, setAttacks] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [target, setTarget] = useState('');
  const [attackType, setAttackType] = useState('ddos');
  const [intensity, setIntensity] = useState(0.5);
  const [loading, setLoading] = useState(false);
  const [encText, setEncText] = useState('');
  const [encResult, setEncResult] = useState(null);
  const [encAlgo, setEncAlgo] = useState('aes');
  const { lastMessage } = useWebSocket('security');

  useEffect(() => {
    api.getAttacks().then(r => { setAttacks(r.attacks || []); }).catch(() => {});
    api.getAlerts().then(r => setAlerts(r.alerts || [])).catch(() => {});
    if (nodes.length > 0 && !target) setTarget(nodes[0].id);
  }, [nodes]);

  useEffect(() => {
    if (lastMessage?.type === 'attack_launched') setAttacks(p => [...p, lastMessage.data]);
    if (lastMessage?.type === 'attack_mitigated') setAttacks(p => p.map(a => a.id === lastMessage.data.id ? lastMessage.data : a));
  }, [lastMessage]);

  const launch = async () => {
    setLoading(true);
    try { await api.launchAttack({ attack_type: attackType, target_node_id: target, intensity: parseFloat(intensity) }); }
    catch (e) { console.error(e); }
    setLoading(false);
    api.getAttacks().then(r => setAttacks(r.attacks || []));
    api.getAlerts().then(r => setAlerts(r.alerts || []));
  };

  const mitigate = async (id) => {
    try { await api.mitigateAttack(id); } catch (e) { console.error(e); }
    api.getAttacks().then(r => setAttacks(r.attacks || []));
  };

  const encrypt = async () => {
    if (!encText) return;
    try { const r = await api.encrypt({ plaintext: encText, algorithm: encAlgo }); setEncResult(r); }
    catch (e) { console.error(e); }
  };

  const activeAttacks = attacks.filter(a => a.status === 'active');
  const sevColor = { low: 'cyan', medium: 'amber', high: 'pink', critical: 'red' };
  const nodeName = (id) => nodes.find(n => n.id === id)?.name || id?.slice(0, 8) || 'External';

  return (
    <div>
      <PageHeader title="Cybersecurity Command Center" subtitle="Attack simulation, intrusion detection & encryption" />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Attacks" value={attacks.length} icon="⛨" color="pink" />
        <StatCard label="Active Threats" value={activeAttacks.length} icon="⚠" color={activeAttacks.length > 0 ? 'red' : 'cyan'} />
        <StatCard label="IDS Alerts" value={alerts.length} icon="🛡" color="amber" />
        <StatCard label="Mitigated" value={attacks.filter(a => a.status === 'mitigated').length} icon="✓" color="cyan" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        {/* Attack Launcher */}
        <Card glow="glow-pink">
          <h3 className="text-sm font-semibold text-nexus-pink uppercase tracking-wider mb-3">⛨ Attack Launcher</h3>
          <div className="space-y-3">
            <div><label className="text-xs text-nexus-muted block mb-1">Attack Type</label>
              <Select value={attackType} onChange={setAttackType} options={[
                { value: 'ddos', label: 'DDoS Flood' }, { value: 'malware', label: 'Malware Worm' },
                { value: 'intrusion', label: 'Intrusion' }, { value: 'packet_flood', label: 'Packet Flood' },
              ]} className="w-full" /></div>
            <div><label className="text-xs text-nexus-muted block mb-1">Target Node</label>
              <Select value={target} onChange={setTarget} options={nodes.map(n => ({ value: n.id, label: n.name }))} className="w-full" /></div>
            <div><label className="text-xs text-nexus-muted block mb-1">Intensity: {intensity}</label>
              <input type="range" min="0.1" max="1" step="0.1" value={intensity}
                onChange={e => setIntensity(e.target.value)} className="w-full accent-nexus-pink" /></div>
            <Button variant="danger" onClick={launch} disabled={loading} className="w-full">{loading ? 'Launching...' : 'Launch Attack'}</Button>
          </div>
        </Card>

        {/* Active Attacks */}
        <Card className="lg:col-span-2">
          <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">Active Threats</h3>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            <AnimatePresence>
              {attacks.slice().reverse().map(a => (
                <motion.div key={a.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                  className={`flex items-center justify-between p-3 rounded-lg text-xs ${a.status === 'active' ? 'bg-nexus-red/10 border border-nexus-red/20' : 'bg-nexus-card'}`}>
                  <div className="flex items-center gap-3">
                    <Badge color={sevColor[a.severity]}>{a.severity}</Badge>
                    <div>
                      <span className="text-nexus-text font-medium">{a.attack_type.toUpperCase()}</span>
                      <span className="text-nexus-muted ml-2">→ {nodeName(a.target_node)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge color={a.status === 'active' ? 'red' : 'green'}>{a.status}</Badge>
                    {a.status === 'active' && <Button size="sm" onClick={() => mitigate(a.id)}>Mitigate</Button>}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {attacks.length === 0 && <p className="text-nexus-muted text-center py-8">No attacks recorded</p>}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* IDS Alerts */}
        <Card>
          <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">IDS Alert Feed</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {alerts.slice().reverse().map((a, i) => (
              <div key={i} className="p-2 bg-nexus-bg rounded text-xs flex items-center gap-3">
                <Badge color={sevColor[a.severity]}>{a.severity}</Badge>
                <span className="text-nexus-text flex-1">{a.message}</span>
                <span className="text-nexus-muted">{a.confidence ? `${(a.confidence * 100).toFixed(0)}%` : ''}</span>
              </div>
            ))}
            {alerts.length === 0 && <p className="text-nexus-muted text-center py-4">No alerts</p>}
          </div>
        </Card>

        {/* Encryption Panel */}
        <Card glow="glow-blue">
          <h3 className="text-sm font-semibold text-nexus-blue uppercase tracking-wider mb-3">🔐 Encryption Lab</h3>
          <div className="space-y-3">
            <Select value={encAlgo} onChange={setEncAlgo} options={[{ value: 'aes', label: 'AES-256' }, { value: 'rsa', label: 'RSA-2048' }]} className="w-full" />
            <textarea value={encText} onChange={e => setEncText(e.target.value)} placeholder="Enter plaintext..."
              className="w-full bg-nexus-bg border border-nexus-border text-nexus-text rounded-lg p-2 text-xs h-20 resize-none focus:outline-none focus:border-nexus-blue/50" />
            <Button variant="secondary" onClick={encrypt} className="w-full">Encrypt</Button>
            {encResult && (
              <div className="bg-nexus-bg rounded-lg p-3 text-xs">
                <div className="text-nexus-muted mb-1">Algorithm: {encResult.algorithm}</div>
                <div className="text-nexus-cyan font-mono break-all">{encResult.ciphertext?.slice(0, 120)}...</div>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
