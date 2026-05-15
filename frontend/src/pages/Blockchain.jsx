import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../services/api';
import { useWebSocket } from '../hooks/useWebSocket';
import { Card, PageHeader, Button, Badge, StatCard } from '../components/ui';

export default function Blockchain() {
  const [chain, setChain] = useState([]);
  const [isValid, setIsValid] = useState(true);
  const [txSender, setTxSender] = useState('Alice');
  const [txReceiver, setTxReceiver] = useState('Bob');
  const [txAmount, setTxAmount] = useState(10);
  const [txData, setTxData] = useState('');
  const [pending, setPending] = useState([]);
  const [mining, setMining] = useState(false);
  const [merkleProof, setMerkleProof] = useState(null);
  const { lastMessage } = useWebSocket('blockchain');

  const load = async () => {
    try {
      const r = await api.getChain();
      setChain(r.chain || []); setIsValid(r.is_valid);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (lastMessage?.type === 'block_mined') load();
  }, [lastMessage]);

  const addTx = async () => {
    try {
      const tx = await api.addTransaction({ sender: txSender, receiver: txReceiver, amount: parseFloat(txAmount), data: txData });
      setPending(p => [...p, tx]);
    } catch (e) { console.error(e); }
  };

  const mine = async () => {
    setMining(true);
    try { await api.mineBlock(); setPending([]); await load(); }
    catch (e) { console.error(e); }
    setMining(false);
  };

  const verify = async () => {
    try { const r = await api.verifyChain(); setIsValid(r.is_valid); } catch (e) { console.error(e); }
  };

  const getMerkle = async (blockIdx, txIdx) => {
    try { setMerkleProof(await api.get(`/api/blockchain/merkle/${blockIdx}/${txIdx}`)); } catch (e) { console.error(e); }
  };

  return (
    <div>
      <PageHeader title="Blockchain Explorer" subtitle="SHA-256 hashing, Merkle trees & distributed verification">
        <Button onClick={verify}>Verify Chain</Button>
        <Badge color={isValid ? 'green' : 'red'}>{isValid ? '✓ Valid' : '✗ Invalid'}</Badge>
      </PageHeader>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Chain Length" value={chain.length} icon="⛓" color="blue" />
        <StatCard label="Pending TXs" value={pending.length} icon="⏳" color="amber" />
        <StatCard label="Integrity" value={isValid ? 'Valid' : 'Broken'} icon="🛡" color={isValid ? 'cyan' : 'red'} />
        <StatCard label="Latest Hash" value={chain.length > 0 ? chain[chain.length-1].hash.slice(0,8)+'...' : '—'} icon="⬡" color="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        {/* Transaction Form */}
        <Card glow="glow-blue">
          <h3 className="text-sm font-semibold text-nexus-blue uppercase tracking-wider mb-3">New Transaction</h3>
          <div className="space-y-2">
            <input value={txSender} onChange={e => setTxSender(e.target.value)} placeholder="Sender"
              className="w-full bg-nexus-bg border border-nexus-border text-nexus-text rounded-lg p-2 text-xs focus:outline-none focus:border-nexus-blue/50" />
            <input value={txReceiver} onChange={e => setTxReceiver(e.target.value)} placeholder="Receiver"
              className="w-full bg-nexus-bg border border-nexus-border text-nexus-text rounded-lg p-2 text-xs focus:outline-none focus:border-nexus-blue/50" />
            <input type="number" value={txAmount} onChange={e => setTxAmount(e.target.value)} placeholder="Amount"
              className="w-full bg-nexus-bg border border-nexus-border text-nexus-text rounded-lg p-2 text-xs focus:outline-none focus:border-nexus-blue/50" />
            <textarea value={txData} onChange={e => setTxData(e.target.value)} placeholder="Data (optional)"
              className="w-full bg-nexus-bg border border-nexus-border text-nexus-text rounded-lg p-2 text-xs h-16 resize-none focus:outline-none focus:border-nexus-blue/50" />
            <Button onClick={addTx} className="w-full">Add Transaction</Button>
            <Button variant="purple" onClick={mine} disabled={mining} className="w-full">{mining ? '⛏ Mining...' : '⛏ Mine Block'}</Button>
          </div>
        </Card>

        {/* Chain Visualization */}
        <Card className="lg:col-span-2">
          <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">Blockchain</h3>
          <div className="flex gap-3 overflow-x-auto pb-3">
            <AnimatePresence>
              {chain.map((block, i) => (
                <motion.div key={block.index} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                  className="min-w-[200px] bg-nexus-bg border border-nexus-border rounded-lg p-3 flex-shrink-0"
                  onClick={() => block.transactions.length > 0 && getMerkle(block.index, 0)}>
                  <div className="flex items-center justify-between mb-2">
                    <Badge color="blue">Block {block.index}</Badge>
                    <span className="text-xs text-nexus-muted">N:{block.nonce}</span>
                  </div>
                  <div className="text-xs space-y-1">
                    <div><span className="text-nexus-muted">Hash: </span><span className="text-nexus-cyan font-mono">{block.hash.slice(0, 16)}...</span></div>
                    <div><span className="text-nexus-muted">Prev: </span><span className="font-mono text-nexus-muted">{block.previous_hash.slice(0, 16)}...</span></div>
                    <div><span className="text-nexus-muted">Merkle: </span><span className="text-nexus-purple font-mono">{block.merkle_root.slice(0, 16)}...</span></div>
                    <div><span className="text-nexus-muted">TXs: </span><span>{block.transactions.length}</span></div>
                  </div>
                  {i < chain.length - 1 && <div className="absolute -right-4 top-1/2 text-nexus-cyan text-lg">→</div>}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Pending */}
        <Card>
          <h3 className="text-sm font-semibold text-nexus-muted uppercase tracking-wider mb-3">Pending Transactions</h3>
          <div className="space-y-1 max-h-48 overflow-y-auto">
            {pending.map((tx, i) => (
              <div key={i} className="p-2 bg-nexus-bg rounded text-xs flex justify-between">
                <span>{tx.sender} → {tx.receiver}</span><span className="text-nexus-amber">{tx.amount}</span>
              </div>
            ))}
            {pending.length === 0 && <p className="text-nexus-muted text-center py-4">No pending transactions</p>}
          </div>
        </Card>

        {/* Merkle Proof */}
        {merkleProof && (
          <Card glow="glow-purple">
            <h3 className="text-sm font-semibold text-nexus-purple uppercase tracking-wider mb-3">Merkle Proof</h3>
            <div className="text-xs space-y-2">
              <div><span className="text-nexus-muted">Root: </span><span className="font-mono text-nexus-purple">{merkleProof.root}</span></div>
              <div><Badge color={merkleProof.is_valid ? 'green' : 'red'}>{merkleProof.is_valid ? 'Verified ✓' : 'Invalid ✗'}</Badge></div>
              <div className="space-y-1 mt-2">
                {merkleProof.proof?.map((p, i) => (
                  <div key={i} className="p-1 bg-nexus-bg rounded font-mono text-nexus-muted">
                    {p.position}: {p.hash.slice(0, 32)}...
                  </div>
                ))}
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
