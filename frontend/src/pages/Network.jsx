import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { api } from '../services/api';
import { useStore } from '../store/useStore';
import { Card, PageHeader, Button, Select, Badge, StatCard } from '../components/ui';

export default function Network() {
  const { nodes } = useStore();
  const [source, setSource] = useState('');
  const [dest, setDest] = useState('');
  const [packets, setPackets] = useState([]);
  const [routingTable, setRoutingTable] = useState([]);
  const [tcpHandshake, setTcpHandshake] = useState(null);
  const [congestion, setCongestion] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (nodes.length >= 2) { setSource(nodes[0].id); setDest(nodes[nodes.length - 1].id); }
    api.getPackets().then(r => setPackets(r.packets || [])).catch(() => {});
  }, [nodes]);

  const sendPacket = async () => {
    setLoading(true);
    try {
      await api.sendPacket({ source, destination: dest, payload: 'NEXUS_DATA', protocol: 'TCP', ttl: 64 });
      const r = await api.getPackets();
      setPackets(r.packets || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const loadRoutingTable = async () => {
    if (!source) return;
    try { const r = await api.getRoutingTable(source); setRoutingTable(r.entries || []); } catch (e) { console.error(e); }
  };

  const doHandshake = async () => {
    if (!source || !dest) return;
    try { setTcpHandshake(await api.tcpHandshake(source, dest)); } catch (e) { console.error(e); }
  };

  const doCongestion = async () => {
    try { setCongestion(await api.simulateCongestion()); } catch (e) { console.error(e); }
  };

  const nodeOpts = nodes.map(n => ({ value: n.id, label: n.name }));
  const nodeName = (id) => nodes.find(n => n.id === id)?.name || id?.slice(0, 8);
  const delivered = packets.filter(p => p.status === 'delivered').length;

  return (
    <div>
      <PageHeader title="Network Operations Center" subtitle="Packet routing, TCP simulation & congestion control" />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Packets Sent" value={packets.length} icon="⟡" color="cyan" />
        <StatCard label="Delivered" value={delivered} icon="✓" color="blue" />
        <StatCard label="Dropped" value={packets.filter(p => p.status === 'dropped_ttl').length} icon="✗" color="red" />
        <StatCard label="Avg Latency" value={`${packets.length > 0 ? (packets.reduce((s, p) => s + p.latency, 0) / packets.length).toFixed(1) : 0}ms`} icon="⏱" color="amber" />
      </div>

      <Card className="mb-4">
        <div className="flex flex-wrap items-end gap-4">
          <div><label className="text-xs text-nexus-muted block mb-1">Source</label><Select value={source} onChange={setSource} options={nodeOpts} /></div>
          <div><label className="text-xs text-nexus-muted block mb-1">Destination</label><Select value={dest} onChange={setDest} options={nodeOpts} /></div>
          <Button onClick={sendPacket} disabled={loading}>{loading ? 'Sending...' : 'Send Packet'}</Button>
          <Button variant="secondary" onClick={loadRoutingTable}>Routing Table</Button>
          <Button variant="purple" onClick={doHandshake}>TCP Handshake</Button>
          <Button variant="danger" onClick={doCongestion}>Sim Congestion</Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        {/* Packet History */}
        <Card>
          <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">Packet History</h3>
          <div className="space-y-1 max-h-72 overflow-y-auto">
            {packets.slice().reverse().map((p, i) => (
              <motion.div key={p.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                className="flex items-center justify-between p-2 bg-nexus-bg rounded text-xs">
                <div className="flex items-center gap-2">
                  <Badge color={p.status === 'delivered' ? 'green' : 'red'}>{p.status}</Badge>
                  <span>{nodeName(p.source)} → {nodeName(p.destination)}</span>
                </div>
                <div className="flex items-center gap-3 text-nexus-muted">
                  <span>{p.hops.length} hops</span>
                  <span>{p.latency.toFixed(1)}ms</span>
                  <Badge color="blue">{p.protocol}</Badge>
                </div>
              </motion.div>
            ))}
            {packets.length === 0 && <p className="text-nexus-muted text-center py-8">No packets sent yet</p>}
          </div>
        </Card>

        {/* TCP Handshake */}
        {tcpHandshake && (
          <Card glow="glow-purple">
            <h3 className="text-sm font-semibold text-nexus-purple uppercase tracking-wider mb-3">TCP 3-Way Handshake</h3>
            <div className="space-y-3">
              {tcpHandshake.steps.map((s, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: s.from === tcpHandshake.client ? -20 : 20 }}
                  animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.3 }}
                  className="flex items-center gap-3 p-3 bg-nexus-bg rounded-lg">
                  <Badge color={['cyan', 'blue', 'purple'][i]}>{s.type}</Badge>
                  <div className="flex-1 text-xs">
                    <div className="text-nexus-text">{nodeName(s.from)} → {nodeName(s.to)}</div>
                    <div className="text-nexus-muted">SEQ: {s.seq} | ACK: {s.ack}</div>
                  </div>
                  <span className="text-xs text-nexus-muted">{s.description}</span>
                </motion.div>
              ))}
              <Badge color="green" className="mt-2">Connection Established ✓</Badge>
            </div>
          </Card>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Routing Table */}
        {routingTable.length > 0 && (
          <Card>
            <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">Routing Table — {nodeName(source)}</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs"><thead><tr className="text-nexus-muted border-b border-nexus-border">
                <th className="text-left p-2">Destination</th><th className="text-left p-2">Next Hop</th>
                <th className="text-left p-2">Metric</th><th className="text-left p-2">Interface</th>
              </tr></thead><tbody>
                {routingTable.map((e, i) => (
                  <tr key={i} className="border-b border-nexus-border/50">
                    <td className="p-2">{nodeName(e.destination)}</td><td className="p-2 text-nexus-cyan">{nodeName(e.next_hop)}</td>
                    <td className="p-2">{e.metric}</td><td className="p-2 text-nexus-muted font-mono">{e.interface}</td>
                  </tr>
                ))}
              </tbody></table>
            </div>
          </Card>
        )}

        {/* Congestion */}
        {congestion && (
          <Card>
            <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">Network Congestion</h3>
            <div className="space-y-2">
              {Object.entries(congestion).map(([nid, level]) => (
                <div key={nid} className="flex items-center gap-3">
                  <span className="text-xs text-nexus-muted w-16">{nodeName(nid)}</span>
                  <div className="flex-1 bg-nexus-bg rounded-full h-3 overflow-hidden">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, level * 66)}%` }}
                      className="h-full rounded-full" style={{ backgroundColor: level > 1 ? '#ef4444' : level > 0.5 ? '#fbbf24' : '#06d6a0' }} />
                  </div>
                  <span className="text-xs w-10 text-right" style={{ color: level > 1 ? '#ef4444' : '#94a3b8' }}>{level.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
