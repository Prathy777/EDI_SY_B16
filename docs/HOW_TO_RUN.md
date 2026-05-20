# 🚀 AgroChain — How to Run the Project

> **Prerequisites**: macOS, Node.js v25+, Python 3.12+, npm 11+, MongoDB (local or Atlas)

The project has **3 components** that must run simultaneously, each in its own terminal:

| # | Component | Tech Stack | Port |
|---|-----------|------------|------|
| 1 | Backend API | Node.js + Express + MongoDB | `5001` |
| 2 | Frontend | React + Vite + TailwindCSS | `5173` |
| 3 | AI Engine | Python + FastAPI + PyTorch | `8000` |

---

## 📦 One-Time Setup (First Time Only)

### Step 1 — Clone & Navigate

```bash
 ```

### Step 2 — Install Backend Dependencies

```bash
cd backend
npm install
```

**✅ Check:** You should see a `node_modules` folder inside `backend/`.

### Step 3 — Configure Environment Variables

Create a `.env` file inside `backend/`:

```bash
# backend/.env
PORT=5001
MONGODB_URI=mongodb://localhost:27017/agrochain
JWT_SECRET=your_super_secret_jwt_key
PINATA_API_KEY=your_pinata_api_key
PINATA_SECRET_API_KEY=your_pinata_secret_api_key
PINATA_JWT=your_pinata_jwt

# Blockchain
RPC_URL=http://127.0.0.1:8545
CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
```

> [!IMPORTANT]
> Replace the `PINATA_*` keys with your actual Pinata API credentials from [pinata.cloud](https://pinata.cloud).
> The `JWT_SECRET` should be a strong, random string in production.

### Step 4 — Install Frontend Dependencies

```bash
cd ../frontend
npm install
```

**✅ Check:** You should see a `node_modules` folder inside `frontend/`.

### Step 5 — Set Up AI Engine (Python Virtual Environment)

```bash
cd ../ai_engine
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

**✅ Check:** Run `pip list` — you should see `fastapi`, `uvicorn`, `torch`, `torchvision`, `opencv-python-headless`, `pillow`, and `python-multipart`.

### Step 6 — Ensure the Disease Model Exists

The plant disease model file must be at:
```
AgroChain/models/plant-disease-model.pth
```

**✅ Check:** Run `ls ../models/` — you should see `plant-disease-model.pth`.

---

## ▶️ Starting the Project (Every Time)

> **Open 3 separate terminal windows/tabs.** Run one component in each.

### Terminal 1 — Start MongoDB & Backend API
Make sure MongoDB is running locally (`brew services start mongodb-community`), then start the Node server:
```bash
cd /Users/prathmeshbharsakle/Desktop/Prathmesh/SY_sem2/EDI/Project/AgroChain/backend
node server.js
```
*(Runs on `http://localhost:5001`)*

### Terminal 2 — Start AI Engine (Python)
```bash
cd /Users/prathmeshbharsakle/Desktop/Prathmesh/SY_sem2/EDI/Project/AgroChain/ai_engine
source venv/bin/activate
python main.py
```
*(Runs on `http://localhost:8000`)*

### Terminal 3 — Start Frontend App (React)
```bash
cd /Users/prathmeshbharsakle/Desktop/Prathmesh/SY_sem2/EDI/Project/AgroChain/frontend
npm run dev -- --port 5173
```
*(Runs on `http://localhost:5173`)*

---

## 🧪 Testing the Application Flow

Once all three servers are running, follow these steps to test the newly implemented features:

### 1. Authentication (Login / Register)
1. Open **http://localhost:5173/** in your browser.
2. Click **Connect Hub** in the top right corner.
3. Switch to the **Register** tab.
4. Enter a dummy Wallet Address (e.g., `0x123`), Full Name, Role (e.g., `Farmer`), and Contact.
5. Click **Create Account**. 
   - *Notice your name now appears in the top right, and your session is saved even if you refresh!*

### 2. Disease Prediction & Direct Listing
1. Navigate to the **Disease AI** tab via the Navbar.
2. Upload a leaf image (healthy or diseased) and click **Detect Disease**.
3. View the AI Diagnosis, the **Quality & Market Assessment** box (Severity, Index, Grade), and the **Estimated Price in ₹** (INR).
4. Fill out the **"List on Marketplace"** form directly below it using the name you just registered with and a quantity.
5. Click **List Fruit**.

### 3. Verification in Marketplace
1. Navigate to the **Marketplace** tab.
2. Verify your newly listed fruit appears on the dashboard with its price in ₹, Quality Grade, Health Score, and Farmer Name!

---

## 🛑 Stopping the Project

Press `Ctrl + C` in each of the 3 terminal windows to stop the respective services.

To stop MongoDB:
```bash
brew services stop mongodb-community
```

---

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| `MongoDB connection error` | Make sure MongoDB is running: `brew services start mongodb-community` |
| `Port XXXX is in use` | Kill the process using the port: `lsof -ti:XXXX \| xargs kill -9` |
| `Module not found` (backend) | Run `npm install` in the `backend/` directory |
| `Module not found` (frontend) | Run `npm install` in the `frontend/` directory |
| `No module named 'torch'` | Activate venv and reinstall: `source venv/bin/activate && pip install -r requirements.txt` |
| `Disease model not found` | Ensure `plant-disease-model.pth` exists in the `models/` directory at project root |
| `TensorFlow not installed` warning | Optional — only needed for the `/analyze` endpoint. Install with `pip install tensorflow` |
| Blank white screen (frontend) | Open browser console (F12) to check for JS errors. Ensure backend is up on port 5001 |

---

## 📁 Project Structure

```
AgroChain/
├── backend/          # Express API (Port 5001)
│   ├── server.js     # Entry point
│   ├── routes/       # API routes (auth, crops, orders)
│   ├── controllers/  # Route handlers
│   ├── models/       # Mongoose schemas
│   └── .env          # Environment config
├── frontend/         # React + Vite App (Port 5173)
│   ├── src/
│   │   ├── App.jsx           # Main app with routing
│   │   └── components/       # Marketplace, Dashboard, Verify, Disease AI
│   └── vite.config.js
├── ai_engine/        # FastAPI AI Service (Port 8000)
│   ├── main.py       # Endpoints: /analyze, /predict-disease
│   ├── requirements.txt
│   └── venv/         # Python virtual environment
├── contracts/        # Solidity smart contracts (Hardhat)
├── models/           # ML model files (.pth)
└── docs/             # Documentation
```
