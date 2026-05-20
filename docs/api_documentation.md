# AgroChain API Documentation

## Auth Service (Node.js/Express)
- `POST /api/auth/register` - Register a new user (`walletAddress`, `role`, `name`, `contact`)
- `POST /api/auth/login` - Authenticate using wallet signature (mocked in demo with just `walletAddress`)

## Crops Service (Node.js/Express)
- `GET /api/crops` - Retrieve all active crops
- `GET /api/crops/:id` - Retrieve specific crop details
- `POST /api/crops` - Create a crop listing (after smart contract confirmation)

## Orders Service (Node.js/Express)
- `GET /api/orders/user/:userId` - Retrieve all orders for buyer/farmer
- `POST /api/orders` - Record a new order intent
- `PATCH /api/orders/:id/status` - Update status based on Blockchain events

## AI Service (Python/FastAPI)
- `POST /analyze` (Base URL: `:8000`)
  - **Inputs (Form-Data):** `crop_type`, `land_size`, `images` (1-10 files)
  - **Outputs:** `status`, `health_score`, `quality_grade`, `estimated_yield_kg`, `suggested_price_range`

## Analytics Service (Python/FastAPI)
- `GET /analytics/trends/{crop_type}` (Base URL: `:8001`)
  - **Query Params:** `days` (int)
  - **Outputs:** Array of `{date, avg_price_usd, volume_kg}` plus rolling averages.
