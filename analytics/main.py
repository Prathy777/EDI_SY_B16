from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime, timedelta
from typing import Optional
import os
import random

import pandas as pd
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="AgroChain Market Analytics", description="Historical price charting, trends, and database-driven insights")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── MongoDB Connection ──────────────────────────────────────────────
MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017/agrochain")
client = MongoClient(MONGODB_URI)
db = client.get_default_database()  # uses "agrochain" from URI


# ── Health Check ────────────────────────────────────────────────────
@app.get("/analytics/health")
def health():
    """Check whether the analytics service can reach MongoDB."""
    try:
        client.admin.command("ping")
        return {"status": "ok", "database": db.name, "collections": db.list_collection_names()}
    except Exception as e:
        return {"status": "error", "detail": str(e)}


# ── Price Trends (real + simulated) ─────────────────────────────────
@app.get("/analytics/trends/{crop_type}")
def get_price_trends(crop_type: str, days: int = 30):
    """
    Return price trend data for a crop.

    Queries the `croplistings` collection for real listings of the given
    crop_type and weaves them into a time-series. Where no real data
    exists for a particular day, a simulated random-walk value is used
    so the frontend chart is never empty.
    """

    # Pull real listings from MongoDB
    query = {"cropType": {"$regex": crop_type, "$options": "i"}}
    listings = list(db.croplistings.find(query, {
        "pricePerUnit": 1,
        "quantity": 1,
        "createdAt": 1,
        "_id": 0,
    }))

    # Index real prices by date string
    real_prices = {}
    for listing in listings:
        created = listing.get("createdAt")
        if created:
            if isinstance(created, str):
                date_key = created[:10]
            else:
                date_key = created.strftime("%Y-%m-%d")
            real_prices[date_key] = {
                "price": listing.get("pricePerUnit", 0),
                "volume": listing.get("quantity", 0),
            }

    # Build a full time-series with fallback simulation
    base_prices = {
        "wheat": 0.40, "corn": 0.30, "rice": 0.60,
        "soybeans": 0.55, "potatoes": 0.25, "tomato": 0.35, "orange": 0.45,
    }
    base_price = base_prices.get(crop_type.lower(), 0.50)

    trends = []
    end_date = datetime.now()

    for i in range(days, -1, -1):
        date_str = (end_date - timedelta(days=i)).strftime("%Y-%m-%d")

        if date_str in real_prices:
            current_price = real_prices[date_str]["price"]
            volume = real_prices[date_str]["volume"]
        else:
            noise = random.uniform(-0.05, 0.05)
            current_price = max(0.1, round(base_price + noise, 4))
            base_price = current_price
            volume = random.randint(1000, 10000)

        trends.append({
            "date": date_str,
            "avg_price_usd": current_price,
            "volume_kg": volume,
        })

    df = pd.DataFrame(trends)
    df["moving_avg_7d"] = df["avg_price_usd"].rolling(window=7, min_periods=1).mean().round(4)

    return {
        "crop_type": crop_type,
        "real_data_points": len(real_prices),
        "trends": df.to_dict(orient="records"),
    }


# ── Platform Summary (aggregated from DB) ──────────────────────────
@app.get("/analytics/summary")
def platform_summary():
    """
    Aggregated statistics pulled directly from MongoDB collections.
    Used by the Admin / Governance panel.
    """
    try:
        total_users = db.users.count_documents({})
        total_listings = db.croplistings.count_documents({})
        active_listings = db.croplistings.count_documents({"status": "Active"})
        total_orders = db.orders.count_documents({})
        completed_orders = db.orders.count_documents({"status": "Completed"})
        funded_orders = db.orders.count_documents({"status": {"$in": ["EscrowFunded", "Delivered"]}})

        # Sum locked escrow value
        pipeline = [
            {"$match": {"status": {"$in": ["EscrowFunded", "Delivered"]}}},
            {"$group": {"_id": None, "total": {"$sum": "$totalPrice"}}},
        ]
        escrow_result = list(db.orders.aggregate(pipeline))
        locked_escrow = escrow_result[0]["total"] if escrow_result else 0

        # Crop type distribution
        crop_pipeline = [
            {"$group": {"_id": "$cropType", "totalQuantity": {"$sum": "$quantity"}, "count": {"$sum": 1}}},
            {"$sort": {"totalQuantity": -1}},
        ]
        crop_distribution = list(db.croplistings.aggregate(crop_pipeline))

        # Role distribution
        role_pipeline = [
            {"$group": {"_id": "$role", "count": {"$sum": 1}}},
        ]
        role_distribution = list(db.users.aggregate(role_pipeline))

        return {
            "totalUsers": total_users,
            "totalListings": total_listings,
            "activeListings": active_listings,
            "totalOrders": total_orders,
            "completedOrders": completed_orders,
            "fundedOrders": funded_orders,
            "lockedEscrow": locked_escrow,
            "cropDistribution": [
                {"name": item["_id"], "quantity": item["totalQuantity"], "listingCount": item["count"]}
                for item in crop_distribution
            ],
            "roleDistribution": {item["_id"]: item["count"] for item in role_distribution},
        }
    except Exception as e:
        return {"error": str(e)}


# ── Top Farmers Leaderboard ─────────────────────────────────────────
@app.get("/analytics/leaderboard")
def farmer_leaderboard(limit: int = 10):
    """Return the top farmers by total listed crop volume."""
    pipeline = [
        {"$group": {"_id": "$farmerId", "totalVolume": {"$sum": "$quantity"}, "listings": {"$sum": 1}}},
        {"$sort": {"totalVolume": -1}},
        {"$limit": limit},
        {"$lookup": {
            "from": "users",
            "localField": "_id",
            "foreignField": "_id",
            "as": "farmer",
        }},
        {"$unwind": {"path": "$farmer", "preserveNullAndEmptyArrays": True}},
        {"$project": {
            "farmerName": {"$ifNull": ["$farmer.name", "Unknown"]},
            "totalVolume": 1,
            "listings": 1,
        }},
    ]
    try:
        results = list(db.croplistings.aggregate(pipeline))
        return {"leaderboard": results}
    except Exception as e:
        return {"error": str(e)}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8001, reload=True)
