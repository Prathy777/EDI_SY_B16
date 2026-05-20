from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime, timedelta
import random
import pandas as pd

app = FastAPI(title="AgroChain Market Analytics", description="Historical price charting and trends")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In a real app, this connects to MongoDB -> MarketPriceHistory collection
# We mock the historical data generation to demonstrate the charts on frontend

@app.get("/analytics/trends/{crop_type}")
def get_price_trends(crop_type: str, days: int = 30):
    """
    Generate mock timeseries data for the past `days` for a given crop.
    """
    base_prices = {
        "wheat": 0.40,
        "corn": 0.30,
        "rice": 0.60,
        "soybeans": 0.55,
        "potatoes": 0.25
    }
    
    base_price = base_prices.get(crop_type.lower(), 0.50)
    
    trends = []
    end_date = datetime.now()
    
    for i in range(days, -1, -1):
        # Generate some random walk noise
        noise = random.uniform(-0.05, 0.05)
        current_price = max(0.1, round(base_price + noise, 2))
        
        # Update base price slightly to create a trend
        base_price = current_price
        
        date_str = (end_date - timedelta(days=i)).strftime("%Y-%m-%d")
        trends.append({
            "date": date_str,
            "avg_price_usd": current_price,
            "volume_kg": random.randint(1000, 10000)
        })
        
    # Pandas can be used here for more complex moving averages
    df = pd.DataFrame(trends)
    df["moving_avg_7d"] = df["avg_price_usd"].rolling(window=7, min_periods=1).mean().round(2)
    
    return {
        "crop_type": crop_type,
        "trends": df.to_dict(orient="records")
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8001, reload=True)
