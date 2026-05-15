# NEXUS-X — Autonomous Intelligent Distributed Infrastructure Ecosystem

> AI-powered distributed infrastructure simulation platform integrating 13+ Computer Science domains.

![NEXUS-X](https://img.shields.io/badge/NEXUS--X-v1.0-06d6a0?style=for-the-badge)
![Python](https://img.shields.io/badge/Python-3.11+-4361ee?style=for-the-badge)
![React](https://img.shields.io/badge/React-18-61dafb?style=for-the-badge)
![FastAPI](https://img.shields.io/badge/FastAPI-Latest-009688?style=for-the-badge)

## 🌐 Overview

NEXUS-X is a software-only platform that simulates an intelligent distributed infrastructure ecosystem featuring:

- **Distributed Node Simulator** — Virtual nodes with real-time health monitoring
- **DAA Routing Engine** — Dijkstra, A*, Bellman-Ford, Floyd-Warshall with step-by-step visualization
- **Cybersecurity Engine** — DDoS, malware, intrusion simulation with IDS and encryption
- **AI Prediction Engine** — Anomaly detection, failure prediction, traffic clustering
- **OS Simulator** — FCFS, SJF, Round Robin, Priority scheduling with Gantt charts
- **Blockchain Verification** — SHA-256 hashing, Merkle trees, chain verification
- **Networking Engine** — Packet routing, TCP handshake simulation, congestion control
- **Analytics Engine** — Real-time metrics, heatmaps, time-series analysis
- **Real-Time Dashboard** — Futuristic dark-theme UI with WebSocket live updates

## 🏗️ Architecture

```
Frontend Dashboard (React + Vite + TailwindCSS)
        ↓
API Gateway (FastAPI + WebSockets)
        ↓
┌──────────────────────────────────────────────┐
│ AI Engine │ Security Engine │ Blockchain     │
│ Routing Engine │ OS Simulator │ Analytics    │
│ Distributed Nodes │ Networking Engine        │
└──────────────────────────────────────────────┘
        ↓
SQLite (Dev) / PostgreSQL (Prod) + Redis
```

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite 5, TailwindCSS v4, Framer Motion, Three.js, Chart.js, D3.js |
| Backend | FastAPI, Python 3.11+, AsyncIO, WebSockets |
| Database | SQLite (dev) / PostgreSQL (prod) |
| AI/ML | Scikit-learn (Isolation Forest, Random Forest, KMeans) |
| Security | PyJWT, Cryptography (AES-256, RSA-2048), Passlib |
| State | Zustand |
| 3D | React Three Fiber + Drei |

## 🚀 Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+

### Backend Setup
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

The app will be available at **http://localhost:5173**

## 📁 Project Structure

```
NEXUS-X/
├── frontend/                  # React + Vite app
│   ├── src/
│   │   ├── components/        # Sidebar, Layout, UI primitives
│   │   ├── pages/             # 9 page components
│   │   ├── hooks/             # useWebSocket
│   │   ├── services/          # API client
│   │   └── store/             # Zustand state
│   └── ...
├── backend/                   # FastAPI application
│   ├── app/
│   │   ├── engines/           # 8 core simulation engines
│   │   ├── main.py            # FastAPI app + all routes
│   │   ├── models.py          # SQLAlchemy ORM
│   │   ├── schemas.py         # Pydantic validation
│   │   ├── auth.py            # JWT authentication
│   │   └── websocket_manager.py
│   └── requirements.txt
└── README.md
```

## 🔧 Core Modules

### 1. Distributed Node Simulator
- Virtual node creation with 5 topology types (mesh, star, ring, tree, random)
- Node failure/recovery simulation
- Real-time health monitoring via WebSockets
- 3D topology visualization with Three.js

### 2. DAA Routing Engine
- **Dijkstra** — Greedy shortest path
- **A\*** — Heuristic-guided search (Euclidean distance)
- **Bellman-Ford** — Handles negative edges
- **Floyd-Warshall** — All-pairs shortest path
- Algorithm benchmarking and step-by-step animation

### 3. Cybersecurity Engine
- DDoS flood, malware propagation, intrusion, packet flood simulation
- Rule-based intrusion detection system (IDS)
- AES-256 and RSA-2048 encryption/decryption
- JWT authentication with role-based access control

### 4. AI Prediction Engine
- **Isolation Forest** — Anomaly detection in node metrics
- **Random Forest** — Node failure prediction
- **KMeans** — Traffic pattern clustering
- Synthetic dataset generation and model training

### 5. OS Simulator
- FCFS, SJF, Round Robin, Priority scheduling
- Animated Gantt chart visualization
- Memory allocation simulation (First-fit)
- Deadlock detection (Banker's algorithm)

### 6. Blockchain Verification
- SHA-256 block hashing with proof-of-work mining
- Merkle tree construction and proof verification
- Immutable transaction chain with integrity validation
- Block explorer with transaction monitoring

### 7. Networking Engine
- Packet routing with TTL and hop tracking
- TCP 3-way handshake simulation
- Dynamic routing table generation
- Network congestion simulation

### 8. Analytics Engine
- Real-time system metrics dashboard
- Time-series CPU, memory, network, latency graphs
- Node heatmap with color-coded severity
- Attack frequency and severity analytics

## 🔑 API Endpoints

| Module | Endpoints |
|--------|----------|
| Auth | `POST /api/auth/register`, `POST /api/auth/login` |
| Nodes | `GET /api/topology`, `POST /api/topology/generate`, `POST /api/nodes/{id}/fail` |
| Routing | `POST /api/routing/compute`, `POST /api/routing/benchmark` |
| Security | `POST /api/security/attack`, `POST /api/security/mitigate/{id}`, `POST /api/security/encrypt` |
| AI | `GET /api/ai/anomalies`, `GET /api/ai/failures`, `GET /api/ai/traffic` |
| OS | `POST /api/os/schedule`, `GET /api/os/memory`, `GET /api/os/deadlock` |
| Blockchain | `GET /api/blockchain/chain`, `POST /api/blockchain/mine`, `GET /api/blockchain/verify` |
| Network | `POST /api/network/send-packet`, `POST /api/network/tcp-handshake` |
| Analytics | `GET /api/analytics/metrics`, `GET /api/analytics/timeseries`, `GET /api/analytics/heatmap` |
| WebSocket | `WS /ws/{channel}` |

## 🎨 Design

- Dark theme with neon cyan/blue/pink/purple accents
- Glassmorphism cards with glow effects
- Framer Motion animations on all page transitions
- Three.js 3D topology with orbit controls
- Chart.js + D3.js data visualizations
- Responsive layout with sidebar navigation

## 📊 CS Domains Covered

| # | Domain | Implementation |
|---|--------|---------------|
| 1 | DAA | Dijkstra, A*, Bellman-Ford, Floyd-Warshall |
| 2 | AI/ML | Isolation Forest, Random Forest, KMeans |
| 3 | Cybersecurity | DDoS sim, IDS, AES/RSA encryption, JWT |
| 4 | Blockchain | SHA-256, Merkle trees, chain verification |
| 5 | Networking | Packet routing, TCP sim, congestion control |
| 6 | Operating Systems | CPU scheduling (4 algos), memory, deadlock |
| 7 | Distributed Systems | Virtual nodes, topology, load balancing |
| 8 | DBMS | SQLAlchemy ORM, async queries, migrations |
| 9 | Data Science | Time-series analytics, clustering, prediction |
| 10 | Full Stack | React + FastAPI + WebSockets |
| 11 | Cloud Computing | Microservice architecture, async APIs |
| 12 | Real-Time Analytics | WebSocket streaming, live dashboards |
| 13 | System Design | Clean architecture, modular engines |

## 📜 License

MIT License — Built for academic and research purposes.
