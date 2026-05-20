# AgroChain Architecture & Data Flow

```mermaid
graph TD
    subgraph Frontend [React Web App]
        FD[Farmer Dashboard]
        BM[Buyer Marketplace]
        PV[Product Verification]
    end

    subgraph Backend_NodeJS [Express API Server]
        Auth[Auth Module]
        CROP[Crop Router]
        ORDER[Order Router]
    end

    subgraph AI_Engine [FastAPI - AI Analysis]
        OpenCV[OpenCV Processing]
        Yield[Yield Estimation]
    end

    subgraph Analytics_Engine [FastAPI - Analytics]
        Trends[Price Trends]
    end

    subgraph Blockchain [Polygon / Ethereum]
        SC[AgroChainTrade Smart Contract]
    end

    subgraph Storage [IPFS & MongoDB]
        Mongo[(MongoDB)]
        IPFS{IPFS / Pinata}
    end

    %% Frontend to Backend API calls
    FD -->|REST / JWT| Auth
    FD -->|Upload Images| CROP
    BM -->|Fetch Crops| CROP
    BM -->|Commit Order| ORDER

    %% Backend to Database & Storage
    CROP <--> Mongo
    ORDER <--> Mongo
    CROP -->|Upload Meta| IPFS
    
    %% AI and Analytics
    CROP -->|Send Images| AI_Engine
    BM -->|Fetch Timeseries| Analytics_Engine
    Analytics_Engine <--> Mongo

    %% Blockchain Interactions
    FD -->|Sign TX: List Crop| SC
    BM -->|Sign TX: Escrow Payment| SC
    SC -->|Events: Listed, Funded| Backend_NodeJS

```

## Description
- **Frontend** interfaces with the user's browser-injected wallet (e.g., MetaMask) for singing transactions and uses our Backend for fetching indexed data.
- **Node.js Backend** stores heavy relational metadata (e.g. usernames, contact details) off-chain in MongoDB, listening to Smart Contract events via Ethers.js to sync state.
- **AI Microservice** provides on-demand inferences for crop health, ensuring buyers can see verified insights.
- **Blockchain** provides trustless escrow and immutable history.
