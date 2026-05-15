import { useState, useEffect, useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, Html } from '@react-three/drei';
import { motion } from 'framer-motion';
import * as THREE from 'three';
import { api } from '../services/api';
import { useWebSocket } from '../hooks/useWebSocket';
import { useStore } from '../store/useStore';
import { Card, PageHeader, Button, Select, Badge } from '../components/ui';

/* ── 3D Node Sphere ──────────────────────────────────── */
function NodeSphere({ node, isSelected, onClick }) {
  const ref = useRef();
  const statusColor = { active: '#06d6a0', degraded: '#fbbf24', failed: '#ef4444', offline: '#6b7280' };
  const color = statusColor[node.status] || '#06d6a0';

  useFrame((state) => {
    if (ref.current) {
      ref.current.scale.setScalar(isSelected ? 1.3 + Math.sin(state.clock.elapsedTime * 3) * 0.1 : 1);
    }
  });

  return (
    <group position={[node.position_x, node.position_y, node.position_z]}>
      <mesh ref={ref} onClick={onClick}>
        <sphereGeometry args={[0.3, 32, 32]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={isSelected ? 0.8 : 0.4} transparent opacity={0.9} />
      </mesh>
      <pointLight color={color} intensity={0.5} distance={3} />
      <Text position={[0, -0.55, 0]} fontSize={0.2} color="#94a3b8" anchorX="center">{node.name}</Text>
    </group>
  );
}

/* ── 3D Connection Line ──────────────────────────────── */
function ConnectionLine({ from, to }) {
  const points = useMemo(() => [
    new THREE.Vector3(from.position_x, from.position_y, from.position_z),
    new THREE.Vector3(to.position_x, to.position_y, to.position_z),
  ], [from, to]);
  const geo = useMemo(() => new THREE.BufferGeometry().setFromPoints(points), [points]);

  return (
    <line geometry={geo}>
      <lineBasicMaterial color="#1e293b" transparent opacity={0.6} />
    </line>
  );
}

/* ── Animated Particles Background ───────────────────── */
function Particles() {
  const ref = useRef();
  const count = 200;
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i++) arr[i] = (Math.random() - 0.5) * 30;
    return arr;
  }, []);

  useFrame((state) => {
    if (ref.current) ref.current.rotation.y = state.clock.elapsedTime * 0.02;
  });

  return (
    <points ref={ref}>
      <bufferGeometry><bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} /></bufferGeometry>
      <pointsMaterial size={0.03} color="#4361ee" transparent opacity={0.4} />
    </points>
  );
}

/* ── Main Topology Page ──────────────────────────────── */
export default function Topology() {
  const { nodes, connections, setTopology, selectedNode, setSelectedNode } = useStore();
  const [numNodes, setNumNodes] = useState(8);
  const [topoType, setTopoType] = useState('mesh');
  const [loading, setLoading] = useState(false);
  const { lastMessage } = useWebSocket('topology');

  useEffect(() => {
    api.getTopology().then(data => setTopology(data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (lastMessage?.type === 'topology_reset') setTopology(lastMessage.data);
    if (lastMessage?.type === 'node_update') useStore.getState().updateNodes(lastMessage.data);
  }, [lastMessage]);

  const generate = async () => {
    setLoading(true);
    try {
      const data = await api.generateTopology({ num_nodes: parseInt(numNodes), topology_type: topoType });
      setTopology(data);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const handleFail = async (id) => {
    try { await api.failNode(id); } catch (e) { console.error(e); }
  };
  const handleRecover = async (id) => {
    try { await api.recoverNode(id); } catch (e) { console.error(e); }
  };

  const nodeMap = useMemo(() => Object.fromEntries(nodes.map(n => [n.id, n])), [nodes]);

  return (
    <div>
      <PageHeader title="Network Topology" subtitle="3D distributed node visualization">
        <Select value={topoType} onChange={setTopoType} options={[
          { value: 'mesh', label: 'Mesh' }, { value: 'star', label: 'Star' },
          { value: 'ring', label: 'Ring' }, { value: 'tree', label: 'Tree' },
          { value: 'random', label: 'Random' },
        ]} />
        <input type="number" min="3" max="30" value={numNodes}
          onChange={e => setNumNodes(e.target.value)}
          className="w-16 bg-nexus-card border border-nexus-border text-nexus-text rounded-lg px-2 py-2 text-sm" />
        <Button onClick={generate} disabled={loading}>{loading ? 'Generating...' : 'Generate'}</Button>
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* 3D Canvas */}
        <Card className="lg:col-span-3 p-0 overflow-hidden" style={{ height: '520px' }}>
          <Canvas camera={{ position: [0, 0, 14], fov: 60 }}>
            <ambientLight intensity={0.3} />
            <directionalLight position={[10, 10, 5]} intensity={0.5} />
            <Particles />
            {connections.map((conn) => {
              const from = nodeMap[conn.source_node_id];
              const to = nodeMap[conn.target_node_id];
              return from && to ? <ConnectionLine key={conn.id} from={from} to={to} /> : null;
            })}
            {nodes.map((node) => (
              <NodeSphere key={node.id} node={node} isSelected={selectedNode?.id === node.id}
                onClick={() => setSelectedNode(node)} />
            ))}
            <OrbitControls enableDamping dampingFactor={0.05} />
          </Canvas>
        </Card>

        {/* Sidebar Panel */}
        <div className="space-y-4">
          <Card>
            <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">Nodes ({nodes.length})</h3>
            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              {nodes.map(n => (
                <div key={n.id}
                  onClick={() => setSelectedNode(n)}
                  className={`flex items-center justify-between px-2 py-1.5 rounded cursor-pointer text-xs transition-colors ${selectedNode?.id === n.id ? 'bg-nexus-cyan/10' : 'hover:bg-white/5'}`}>
                  <span className="text-nexus-text">{n.name}</span>
                  <Badge color={n.status === 'active' ? 'green' : n.status === 'degraded' ? 'amber' : 'red'}>{n.status}</Badge>
                </div>
              ))}
            </div>
          </Card>

          {selectedNode && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card glow="glow-cyan">
                <h3 className="text-sm font-semibold neon-cyan mb-3">{selectedNode.name}</h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between"><span className="text-nexus-muted">Status</span><Badge color={selectedNode.status === 'active' ? 'green' : 'red'}>{selectedNode.status}</Badge></div>
                  <div className="flex justify-between"><span className="text-nexus-muted">CPU</span><span>{selectedNode.cpu_usage?.toFixed(1)}%</span></div>
                  <div className="flex justify-between"><span className="text-nexus-muted">Memory</span><span>{selectedNode.memory_usage?.toFixed(1)}%</span></div>
                  <div className="flex justify-between"><span className="text-nexus-muted">Network</span><span>{selectedNode.network_load?.toFixed(1)}%</span></div>
                  <div className="flex justify-between"><span className="text-nexus-muted">Latency</span><span>{selectedNode.latency?.toFixed(1)}ms</span></div>
                </div>
                <div className="flex gap-2 mt-3">
                  <Button size="sm" variant="danger" onClick={() => handleFail(selectedNode.id)}>Fail</Button>
                  <Button size="sm" onClick={() => handleRecover(selectedNode.id)}>Recover</Button>
                </div>
              </Card>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
