# AgroChain Tech Stack & Component Architecture

This document outlines the complete technology stack used to build the AgroChain application, divided by system components.

---

## 1. Frontend (Web Application)

**Purpose**: The user-facing dashboard for farmers to manage crops, predict diseases, and list products on the marketplace.

- **Framework**: React 18
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Routing**: React Router DOM (`react-router-dom`)
- **Icons**: Lucide React (`lucide-react`)
- **Web3 Integration**: Ethers.js v6 (`ethers`) 
- **State Management**: React Hooks (`useState`, `useEffect`, `useCallback`) + `localStorage` for session persistence.
- **Charts**: Recharts (for analytics and dashboard visualizations)

---

## 2. Backend (REST APIs)

**Purpose**: Centralized server handling authentication, crop listing metadata, IPFS file pinning, and serving data to the frontend.

- **Runtime Environment**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB (Local instance)
- **ODM (Object Data Modeling)**: Mongoose
- **Authentication**: JSON Web Tokens (`jsonwebtoken`)
- **Password Hashing**: bcrypt.js (for future email/password expansion)
- **File Uploads**: Multer (handling multipart/form-data)
- **Decentralized Storage**: Pinata SDK (`pinata-web3`) for pinning crop images to IPFS.
- **Environment Management**: `dotenv`
- **CORS Handling**: `cors` package

---

## 3. AI Engine (Disease Prediction)

**Purpose**: A standalone Python service that analyzes uploaded leaf images, detects plant diseases, and computes market quality metrics.

- **Framework**: FastAPI
- **Server**: Uvicorn (ASGI web server)
- **Deep Learning Library**: PyTorch (`torch`, `torchvision`)
- **Model Architecture**: ResNet9 (Pre-trained on the PlantVillage dataset)
- **Image Processing**:
  - Pillow (`PIL`): Image opening, formatting, and standard operations.
  - OpenCV (`opencv-python-headless`, cv2): Advanced image transformations if required.
- **API File Requirements**: `python-multipart`

---

## 4. Blockchain & Smart Contracts

**Purpose**: Immutable ledger securing crop listings, verifying payments via escrow, and maintaining transparent records of ownership.

- **Network**: Development Network (Hardhat or Ganache) / Ethereum Testnet (Sepolia)
- **Language**: Solidity (^0.8.20)
- **Library**: OpenZeppelin Contracts (for standardized ERC implementations, if needed)
- **Interaction**: Directly interacted with via the Frontend (`ethers.js`).

---

## 5. File System Organization

- `/frontend`: Contains the Vite + React application.
- `/backend`: Contains the Node.js + Express API.
- `/ai_engine`: Contains the Python + FastAPI machine learning service.
- `/models`: Contains the pre-trained `plant-disease-model.pth` file.
- `/contracts` (If applicable): Contains the Solidity smart contracts.
