"""
NEXUS-X Blockchain Engine — SHA-256, Merkle Trees, chain verification.
"""
import hashlib, json, time, uuid
from datetime import datetime
from typing import List, Optional


class MerkleTree:
    """Builds a Merkle tree from a list of transactions."""
    def __init__(self, transactions: List[dict]):
        self.transactions = transactions
        self.leaves = [self._hash(json.dumps(t, sort_keys=True)) for t in transactions]
        self.tree = self._build_tree(self.leaves[:])
        self.root = self.tree[-1][0] if self.tree and self.tree[-1] else ""

    def _hash(self, data: str) -> str:
        return hashlib.sha256(data.encode()).hexdigest()

    def _build_tree(self, leaves):
        if not leaves: return [[]]
        tree = [leaves]
        current = leaves
        while len(current) > 1:
            next_level = []
            for i in range(0, len(current), 2):
                left = current[i]
                right = current[i + 1] if i + 1 < len(current) else left
                next_level.append(self._hash(left + right))
            tree.append(next_level)
            current = next_level
        return tree

    def get_proof(self, index: int) -> List[dict]:
        proof = []
        for level in self.tree[:-1]:
            if index >= len(level): break
            sibling = index + 1 if index % 2 == 0 else index - 1
            if sibling < len(level):
                proof.append({"hash":level[sibling],"position":"right" if index%2==0 else "left"})
            index //= 2
        return proof

    def verify_proof(self, tx_hash: str, proof: List[dict]) -> bool:
        current = tx_hash
        for p in proof:
            if p["position"] == "right":
                current = self._hash(current + p["hash"])
            else:
                current = self._hash(p["hash"] + current)
        return current == self.root


class Block:
    def __init__(self, index: int, transactions: List[dict], previous_hash: str):
        self.index = index
        self.timestamp = datetime.utcnow().isoformat()
        self.transactions = transactions
        self.previous_hash = previous_hash
        self.nonce = 0
        self.merkle = MerkleTree(transactions) if transactions else MerkleTree([{"empty": True}])
        self.merkle_root = self.merkle.root
        self.hash = self.compute_hash()

    def compute_hash(self):
        block_data = json.dumps({"index":self.index,"timestamp":self.timestamp,
            "transactions":self.transactions,"previous_hash":self.previous_hash,
            "nonce":self.nonce,"merkle_root":self.merkle_root}, sort_keys=True)
        return hashlib.sha256(block_data.encode()).hexdigest()

    def mine(self, difficulty: int = 2):
        target = "0" * difficulty
        while not self.hash.startswith(target):
            self.nonce += 1
            self.hash = self.compute_hash()

    def to_dict(self):
        return {"index":self.index,"hash":self.hash,"previous_hash":self.previous_hash,
            "timestamp":self.timestamp,"transactions":self.transactions,"nonce":self.nonce,
            "merkle_root":self.merkle_root}


class Blockchain:
    def __init__(self):
        self.chain: List[Block] = []
        self.pending_transactions: List[dict] = []
        self.difficulty = 2
        self._create_genesis()

    def _create_genesis(self):
        genesis = Block(0, [{"type":"genesis","message":"NEXUS-X Genesis Block"}], "0"*64)
        genesis.mine(self.difficulty)
        self.chain.append(genesis)

    def add_transaction(self, sender: str, receiver: str, amount: float, data: str = ""):
        tx = {"id":str(uuid.uuid4()),"sender":sender,"receiver":receiver,
            "amount":amount,"data":data,"timestamp":datetime.utcnow().isoformat()}
        self.pending_transactions.append(tx)
        return tx

    def mine_block(self):
        if not self.pending_transactions:
            self.pending_transactions = [{"type":"empty","message":"No pending transactions"}]
        block = Block(len(self.chain), self.pending_transactions[:], self.chain[-1].hash)
        block.mine(self.difficulty)
        self.chain.append(block)
        self.pending_transactions.clear()
        return block

    def is_valid(self) -> bool:
        for i in range(1, len(self.chain)):
            cur = self.chain[i]; prev = self.chain[i-1]
            if cur.hash != cur.compute_hash(): return False
            if cur.previous_hash != prev.hash: return False
        return True

    def get_chain_data(self):
        return {"chain":[b.to_dict() for b in self.chain],"length":len(self.chain),"is_valid":self.is_valid()}

    def get_merkle_proof(self, block_index: int, tx_index: int):
        if block_index >= len(self.chain): return None
        block = self.chain[block_index]
        if tx_index >= len(block.transactions): return None
        proof = block.merkle.get_proof(tx_index)
        tx_hash = hashlib.sha256(json.dumps(block.transactions[tx_index],sort_keys=True).encode()).hexdigest()
        return {"transaction":block.transactions[tx_index],"proof":proof,
            "root":block.merkle_root,"is_valid":block.merkle.verify_proof(tx_hash, proof)}

blockchain = Blockchain()
