# AgroChain Deployment Guide

## Prerequisites
- Node.js (v18+)
- Python 3.10+
- MongoDB instance (local or Atlas)
- Hardhat (local node)
- Pinata API Keys (for IPFS)
- MetaMask extension

## 1. Blockchain Setup
```bash
cd contracts
npm install
npx hardhat node
# In a new terminal
npx hardhat ignition deploy ignition/modules/AgroChainTrade.js --network localhost
```
*Note down the deployed contract address and add it to the Backend and Frontend `.env` files.*

## 2. Backend Setup
```bash
cd backend
npm install
# Ensure MongoDB is running locally
# Add MONGODB_URI and PINATA keys to .env
node server.js
```
*Runs on http://localhost:5000*

## 3. AI Service Setup
```bash
cd ai_engine
# Create Virtual Environment if not exists
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python main.py
```
*Runs on http://localhost:8000*

## 4. Analytics Service Setup
```bash
cd analytics
source venv/bin/activate
pip install -r requirements.txt
python main.py
```
*Runs on http://localhost:8001*

## 5. Frontend Setup
```bash
cd frontend
npm install
# Add contract address to your API config
npm run dev
```
*Runs on http://localhost:5173* (Vite default)
