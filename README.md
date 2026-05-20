# 🌱 AgroChain

> **A Complete Web3-Powered, AI-Enhanced, and Quality-Assured Direct Agricultural Trading Platform**

AgroChain is a decentralized agricultural marketplace (dApp) that bridges the gap between farmers and buyers. It empowers farmers through AI-based plant disease diagnosis, automatic market-quality grading, and direct agricultural trading with secure, trustless blockchain-based escrow contracts. It also provides inspectors with verification tools, admins with full auditability, and users with real-time PyMongo-driven analytics.

---

## 🎯 Core Features

### 1. Smart Contract Escrow Trade Protocol
- **Farmer Direct Listing**: Registered Farmers list crops with an IPFS metadata CID hash directly on-chain.
- **Secure Escrow Payments**: Buyers deposit Ether into a secure smart contract escrow upon ordering. Funds are safely locked.
- **Inspector Quality Verification**: Authorized Inspectors conduct crop quality analysis and record verification hashes on-chain.
- **Decoupled Release Flow**: Escrow funds are released to the Farmer's wallet automatically once the Buyer marks the shipment as received, ensuring complete transaction safety without third-party intermediaries.

### 2. Deep-Learning Disease Diagnostics & Quality Grading
- **AI Diagnostics**: Integrated FastAPI service running a PyTorch Deep-Learning model (`plant-disease-model.pth`) to diagnose crop leaf diseases from uploaded images.
- **Dynamic Quality Assessment**: Translates AI confidence, disease severity, and diagnostic grades into automatic market grades (e.g., Grade A, B, C) and estimated prices.
- **Direct Marketplace Sync**: Farmers can list diagnosed crops on the marketplace in a single click with pre-filled AI grades and prices.

### 3. PyMongo-Driven Real-time Market Analytics
- **Live Platform Summary**: Aggregates live transaction, order, and crop stats directly from MongoDB (`orders`, `croplistings`, `users` collections).
- **Price Trend Time-Series**: Tracks daily average price fluctuations and trading volumes, incorporating moving averages and falling back on smooth random-walk simulations if data points are sparse.
- **Top Farmer Leaderboards**: Displays top-performing farmers sorted by total listed volume.

### 4. Resilient Hybrid IPFS Architecture
- **Web3 Production IPFS**: Uses the Pinata Web3 SDK to upload and pin crop metadata files to the IPFS network.
- **Local Fallback Gateway**: If API keys are absent, falls back transparently to a local mock IPFS gateway writing JSON to `backend/ipfs_mock/` and generating valid cryptographic CID hashes, ensuring frictionless local development.

### 5. Multi-Role UI & Real-Time Event Bus
- **Unified Portal**: Dynamically renders views depending on the logged-in role (`Farmer`, `Buyer`, `Inspector`, or `Admin`).
- **Web3 Integrations**: Connected to MetaMask via `ethers.js` on Hardhat Local Network (`ChainID 31337`).
- **Live Notifications**: Employs Socket.io server and client listeners to broadcast transactions instantly, displaying beautiful UI notifications when crops are listed, ordered, funded, inspected, or payments are released.

---

## 🏗️ System Architecture

The project consists of **5 decoupled services** communicating over REST, WebSockets, and JSON-RPC:

```mermaid
graph TD
    Client[React Frontend / MetaMask] <-->|HTTP / WebSockets| Backend[NodeJS / Express Server]
    Client <-->|JSON-RPC| Blockchain[(Hardhat Local Node)]
    Client <-->|REST API| AIEngine[FastAPI AI Engine]
    Client <-->|REST API| Analytics[FastAPI Analytics Service]
    
    Backend <-->|Mongoose| MongoDB[(MongoDB Database)]
    Backend <-->|Pinata SDK| IPFS[IPFS / Local Mock Gateway]
    Analytics <-->|PyMongo| MongoDB
```

---

## 🛠️ Tech Stack & Ports

| Component | Technology | Primary Directory | Local Port |
|---|---|---|---|
| **Frontend** | React, Vite, Tailwind CSS, Ethers.js, Socket.io-client | `/frontend` | `5173` |
| **Backend** | Node.js, Express, Socket.io, Mongoose, Pinata SDK | `/backend` | `5001` |
| **AI Engine** | Python, FastAPI, PyTorch, PIL | `/ai_engine` | `8000` |
| **Analytics Service**| Python, FastAPI, PyMongo, Pandas, Uvicorn | `/analytics` | `8001` |
| **Blockchain** | Solidity, Hardhat, Ethers | `/contracts` | `8545` |

---

## 📦 Getting Started (Quick Run)

### Prerequisites
- Node.js (v20+ recommended)
- Python (v3.10+ recommended)
- MongoDB running locally at `mongodb://localhost:27017`

### Setup Instructions

1. **Start Local MongoDB**:
   ```bash
   brew services start mongodb-community  # On macOS
   ```

2. **Run the Blockchain Network**:
   Navigate to `/contracts`, install packages, compile the contracts, and start the local node:
   ```bash
   cd contracts
   npm install
   npx hardhat node
   ```
   *Deploy the contracts to the local node:*
   ```bash
   npx hardhat run ignition/deployments/deploy.js --network localhost
   ```

3. **Start the Express Backend**:
   Navigate to `/backend`, install packages, configure your environment, and launch the server:
   ```bash
   cd ../backend
   npm install
   node server.js
   ```

4. **Start the FastAPI AI Engine**:
   Navigate to `/ai_engine`, activate virtual environment, install requirements, and run the service:
   ```bash
   cd ../ai_engine
   source venv/bin/activate
   python main.py
   ```

5. **Start the FastAPI Analytics Service**:
   Navigate to `/analytics`, activate virtual environment, and launch:
   ```bash
   cd ../analytics
   source venv/bin/activate
   python main.py
   ```

6. **Start the Frontend Client**:
   Navigate to `/frontend`, install packages, and boot up Vite:
   ```bash
   cd ../frontend
   npm install
   npm run dev -- --port 5173
   ```

Open **http://localhost:5173/** in your browser and connect MetaMask!

---

## 📁 Repository Structure

```
AgroChain/
├── frontend/             # React + Vite Client (Vite Dev Server)
│   ├── src/
│   │   ├── components/   # Marketplace, FarmerDashboard, AdminPanel, ProductVerification, DiseaseAI
│   │   └── utils/        # web3.js Ethereum helper client
│   └── package.json
├── backend/              # Node.js + Express API Gateway
│   ├── routes/           # auth, crops, orders, ipfs API endpoints
│   ├── ipfs_mock/        # Local mock storage for IPFS CIDs
│   └── server.js
├── contracts/            # Smart Contracts & Compilation Suite
│   ├── contracts/        # AgroChainTrade.sol (Escrow & Trade contract)
│   ├── test/             # AgroChainTrade.js (Hardhat automated test suite)
│   └── hardhat.config.js
├── ai_engine/            # Plant Disease Image Classifier Service
│   ├── main.py
│   └── requirements.txt
├── analytics/            # Database Insights & Trend Service
│   ├── main.py           # PyMongo trend analysis
│   └── requirements.txt
├── models/               # Deep learning models (.pth format)
└── docs/                 # Architectural specifications
```

---

## ⚖️ License
This project is proprietary and built for agricultural trade optimization and security analysis.
