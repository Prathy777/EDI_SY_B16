from fastapi import FastAPI, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from typing import List
import cv2
import numpy as np
from PIL import Image
import io
import os
import ssl

# TensorFlow imports (for existing MobileNetV2 crop analysis)
try:
    import tensorflow as tf
    from tensorflow.keras.applications.mobilenet_v2 import MobileNetV2, preprocess_input, decode_predictions
    ssl._create_default_https_context = ssl._create_unverified_context
    TF_AVAILABLE = True
except ImportError:
    TF_AVAILABLE = False
    print("WARNING: TensorFlow not installed. /analyze endpoint will be unavailable.")

# PyTorch imports (for ResNet9 plant disease prediction)
import torch
import torch.nn as nn
import torchvision.transforms as transforms

app = FastAPI(title="AgroChain AI Engine", description="Real-time Crop Analysis using Deep Learning")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ========================================
# MobileNetV2 (existing crop health model)
# ========================================
if TF_AVAILABLE:
    print("Loading Deep Learning Model (MobileNetV2)...")
    mobilenet_model = MobileNetV2(weights='imagenet')
    print("MobileNetV2 loaded successfully.")
else:
    mobilenet_model = None

# ========================================
# ResNet9 Plant Disease Model (PyTorch)
# ========================================
def ConvBlock(in_channels, out_channels, pool=False):
    layers = [
        nn.Conv2d(in_channels, out_channels, kernel_size=3, padding=1),
        nn.BatchNorm2d(out_channels),
        nn.ReLU(inplace=True)
    ]
    if pool:
        layers.append(nn.MaxPool2d(4))
    return nn.Sequential(*layers)

class ResNet9(nn.Module):
    def __init__(self, in_channels, num_diseases):
        super().__init__()
        self.conv1 = ConvBlock(in_channels, 64)
        self.conv2 = ConvBlock(64, 128, pool=True)
        self.res1 = nn.Sequential(ConvBlock(128, 128), ConvBlock(128, 128))
        self.conv3 = ConvBlock(128, 256, pool=True)
        self.conv4 = ConvBlock(256, 512, pool=True)
        self.res2 = nn.Sequential(ConvBlock(512, 512), ConvBlock(512, 512))
        self.classifier = nn.Sequential(
            nn.MaxPool2d(4),
            nn.Flatten(),
            nn.Linear(512, num_diseases)
        )

    def forward(self, xb):
        out = self.conv1(xb)
        out = self.conv2(out)
        out = self.res1(out) + out
        out = self.conv3(out)
        out = self.conv4(out)
        out = self.res2(out) + out
        out = self.classifier(out)
        return out

# 38 PlantVillage disease classes
DISEASE_CLASSES = [
    'Apple___Apple_scab', 'Apple___Black_rot', 'Apple___Cedar_apple_rust', 'Apple___healthy',
    'Blueberry___healthy', 'Cherry_(including_sour)___Powdery_mildew',
    'Cherry_(including_sour)___healthy', 'Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot',
    'Corn_(maize)___Common_rust_', 'Corn_(maize)___Northern_Leaf_Blight',
    'Corn_(maize)___healthy', 'Grape___Black_rot', 'Grape___Esca_(Black_Measles)',
    'Grape___Leaf_blight_(Isariopsis_Leaf_Spot)', 'Grape___healthy',
    'Orange___Haunglongbing_(Citrus_greening)', 'Peach___Bacterial_spot', 'Peach___healthy',
    'Pepper,_bell___Bacterial_spot', 'Pepper,_bell___healthy', 'Potato___Early_blight',
    'Potato___Late_blight', 'Potato___healthy', 'Raspberry___healthy', 'Soybean___healthy',
    'Squash___Powdery_mildew', 'Strawberry___Leaf_scorch', 'Strawberry___healthy',
    'Tomato___Bacterial_spot', 'Tomato___Early_blight', 'Tomato___Late_blight',
    'Tomato___Leaf_Mold', 'Tomato___Septoria_leaf_spot',
    'Tomato___Spider_mites Two-spotted_spider_mite', 'Tomato___Target_Spot',
    'Tomato___Tomato_Yellow_Leaf_Curl_Virus', 'Tomato___Tomato_mosaic_virus', 'Tomato___healthy'
]

# Load the disease model
DISEASE_MODEL_PATH = os.environ.get("DISEASE_MODEL_PATH", os.path.join(os.path.dirname(__file__), "..", "models", "plant-disease-model.pth"))
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

if os.path.exists(DISEASE_MODEL_PATH):
    print(f"Loading Plant Disease Model from {DISEASE_MODEL_PATH}...")
    try:
        # Try loading as state_dict first
        disease_model = ResNet9(3, len(DISEASE_CLASSES))
        state = torch.load(DISEASE_MODEL_PATH, map_location=device, weights_only=True)
        disease_model.load_state_dict(state)
    except Exception:
        try:
            # Fallback: model was saved as full object via torch.save(model)
            disease_model = torch.load(DISEASE_MODEL_PATH, map_location=device, weights_only=False)
        except Exception as e:
            disease_model = None
            print(f"ERROR loading disease model: {e}")
    if disease_model is not None:
        disease_model.to(device)
        disease_model.eval()
        print("Plant Disease Model loaded successfully.")
else:
    disease_model = None
    print(f"WARNING: Disease model not found at {DISEASE_MODEL_PATH}. /predict-disease endpoint will return an error.")

disease_transform = transforms.ToTensor()

# ========================================
# Disease Severity & Quality Impact Data
# ========================================
DISEASE_INFO = {
    'Apple___Apple_scab':                          {'severity': 'moderate', 'quality_impact': 40, 'description': 'Causes dark, scabby lesions on fruit and leaves. Reduces fruit appearance and shelf life.'},
    'Apple___Black_rot':                           {'severity': 'high',     'quality_impact': 65, 'description': 'Causes fruit rot and leaf spots. Can destroy entire fruit if untreated.'},
    'Apple___Cedar_apple_rust':                    {'severity': 'moderate', 'quality_impact': 35, 'description': 'Causes yellow-orange spots on leaves. Reduces photosynthesis and fruit quality.'},
    'Apple___healthy':                             {'severity': 'none',     'quality_impact': 0,  'description': 'No disease detected. Plant is in healthy condition.'},
    'Blueberry___healthy':                         {'severity': 'none',     'quality_impact': 0,  'description': 'No disease detected. Plant is in healthy condition.'},
    'Cherry_(including_sour)___Powdery_mildew':    {'severity': 'moderate', 'quality_impact': 35, 'description': 'White powdery coating on leaves and fruit. Reduces fruit quality and yield.'},
    'Cherry_(including_sour)___healthy':           {'severity': 'none',     'quality_impact': 0,  'description': 'No disease detected. Plant is in healthy condition.'},
    'Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot': {'severity': 'high', 'quality_impact': 55, 'description': 'Rectangular gray lesions on leaves. Can cause severe yield loss in humid conditions.'},
    'Corn_(maize)___Common_rust_':                 {'severity': 'moderate', 'quality_impact': 30, 'description': 'Reddish-brown pustules on leaves. Moderate yield reduction if widespread.'},
    'Corn_(maize)___Northern_Leaf_Blight':         {'severity': 'high',     'quality_impact': 50, 'description': 'Long elliptical gray-green lesions. Can cause significant yield loss.'},
    'Corn_(maize)___healthy':                      {'severity': 'none',     'quality_impact': 0,  'description': 'No disease detected. Plant is in healthy condition.'},
    'Grape___Black_rot':                           {'severity': 'deadly',   'quality_impact': 80, 'description': 'Causes complete fruit mummification. Can destroy the entire harvest if untreated.'},
    'Grape___Esca_(Black_Measles)':                {'severity': 'deadly',   'quality_impact': 85, 'description': 'A chronic trunk disease that can kill the vine. Causes severe fruit quality loss.'},
    'Grape___Leaf_blight_(Isariopsis_Leaf_Spot)':  {'severity': 'moderate', 'quality_impact': 40, 'description': 'Brown spots on leaves. Reduces photosynthesis and grape sugar content.'},
    'Grape___healthy':                             {'severity': 'none',     'quality_impact': 0,  'description': 'No disease detected. Plant is in healthy condition.'},
    'Orange___Haunglongbing_(Citrus_greening)':    {'severity': 'deadly',   'quality_impact': 90, 'description': 'Fatal bacterial disease. Fruit becomes lopsided, bitter, and unmarketable. No cure exists.'},
    'Peach___Bacterial_spot':                      {'severity': 'high',     'quality_impact': 55, 'description': 'Causes dark spots on fruit and leaf drop. Severely reduces fruit marketability.'},
    'Peach___healthy':                             {'severity': 'none',     'quality_impact': 0,  'description': 'No disease detected. Plant is in healthy condition.'},
    'Pepper,_bell___Bacterial_spot':               {'severity': 'high',     'quality_impact': 50, 'description': 'Causes raised scab-like spots on fruit. Reduces grade and market price.'},
    'Pepper,_bell___healthy':                      {'severity': 'none',     'quality_impact': 0,  'description': 'No disease detected. Plant is in healthy condition.'},
    'Potato___Early_blight':                       {'severity': 'moderate', 'quality_impact': 35, 'description': 'Dark concentric ring lesions on leaves. Reduces tuber size and yield.'},
    'Potato___Late_blight':                        {'severity': 'deadly',   'quality_impact': 85, 'description': 'Rapidly destroys foliage and tubers. Caused the Irish Potato Famine. Extremely destructive.'},
    'Potato___healthy':                            {'severity': 'none',     'quality_impact': 0,  'description': 'No disease detected. Plant is in healthy condition.'},
    'Raspberry___healthy':                         {'severity': 'none',     'quality_impact': 0,  'description': 'No disease detected. Plant is in healthy condition.'},
    'Soybean___healthy':                           {'severity': 'none',     'quality_impact': 0,  'description': 'No disease detected. Plant is in healthy condition.'},
    'Squash___Powdery_mildew':                     {'severity': 'moderate', 'quality_impact': 30, 'description': 'White powder on leaf surfaces. Reduces yield and fruit size.'},
    'Strawberry___Leaf_scorch':                    {'severity': 'moderate', 'quality_impact': 40, 'description': 'Purple-brown leaf spots that enlarge. Reduces fruit production and quality.'},
    'Strawberry___healthy':                        {'severity': 'none',     'quality_impact': 0,  'description': 'No disease detected. Plant is in healthy condition.'},
    'Tomato___Bacterial_spot':                     {'severity': 'high',     'quality_impact': 50, 'description': 'Dark, water-soaked lesions on fruit. Makes tomatoes unmarketable.'},
    'Tomato___Early_blight':                       {'severity': 'moderate', 'quality_impact': 40, 'description': 'Concentric ring patterns on leaves. Reduces yield 20-30%.'},
    'Tomato___Late_blight':                        {'severity': 'deadly',   'quality_impact': 85, 'description': 'Rapidly destroys plants. Can wipe out entire crop within days.'},
    'Tomato___Leaf_Mold':                          {'severity': 'moderate', 'quality_impact': 30, 'description': 'Yellow patches on upper leaves. Reduces photosynthesis and fruit quality.'},
    'Tomato___Septoria_leaf_spot':                 {'severity': 'moderate', 'quality_impact': 35, 'description': 'Small circular spots with dark borders. Causes progressive defoliation.'},
    'Tomato___Spider_mites Two-spotted_spider_mite': {'severity': 'moderate', 'quality_impact': 35, 'description': 'Tiny mites cause stippling and bronzing of leaves. Reduces plant vigor.'},
    'Tomato___Target_Spot':                        {'severity': 'moderate', 'quality_impact': 40, 'description': 'Brown target-shaped lesions on leaves and fruit. Moderate yield loss.'},
    'Tomato___Tomato_Yellow_Leaf_Curl_Virus':      {'severity': 'deadly',   'quality_impact': 90, 'description': 'Severe viral disease causing leaf curling and stunting. Can cause total crop failure.'},
    'Tomato___Tomato_mosaic_virus':                {'severity': 'high',     'quality_impact': 60, 'description': 'Causes mosaic patterns, leaf distortion, and reduced fruit quality.'},
    'Tomato___healthy':                            {'severity': 'none',     'quality_impact': 0,  'description': 'No disease detected. Plant is in healthy condition.'},
}

# Indian market wholesale prices in ₹ per kg (approximate 2025-2026 rates)
MARKET_PRICES_INR = {
    'Apple':    {'base_price': 120, 'unit': 'kg'},
    'Blueberry':{'base_price': 800, 'unit': 'kg'},
    'Cherry':   {'base_price': 350, 'unit': 'kg'},
    'Corn':     {'base_price': 25,  'unit': 'kg'},
    'Grape':    {'base_price': 80,  'unit': 'kg'},
    'Orange':   {'base_price': 60,  'unit': 'kg'},
    'Peach':    {'base_price': 150, 'unit': 'kg'},
    'Pepper':   {'base_price': 50,  'unit': 'kg'},
    'Potato':   {'base_price': 30,  'unit': 'kg'},
    'Raspberry':{'base_price': 600, 'unit': 'kg'},
    'Soybean':  {'base_price': 55,  'unit': 'kg'},
    'Squash':   {'base_price': 35,  'unit': 'kg'},
    'Strawberry':{'base_price': 250,'unit': 'kg'},
    'Tomato':   {'base_price': 40,  'unit': 'kg'},
}

def compute_quality_assessment(pred_class: str, confidence: float):
    """Compute quality index, grade, severity info, and estimated price in INR."""
    info = DISEASE_INFO.get(pred_class, {'severity': 'unknown', 'quality_impact': 50, 'description': 'Unknown disease.'})

    # Quality index: 100 = perfect, lower = worse
    raw_quality = 100 - info['quality_impact']
    # Scale by confidence — if AI is uncertain, moderate the impact
    quality_index = round(raw_quality * (confidence / 100) + (100 - confidence) * 0.5, 1)
    quality_index = max(0, min(100, quality_index))

    # Grade
    if quality_index >= 85:
        quality_grade = 'A'
    elif quality_index >= 70:
        quality_grade = 'B'
    elif quality_index >= 50:
        quality_grade = 'C'
    elif quality_index >= 30:
        quality_grade = 'D'
    else:
        quality_grade = 'F'

    severity = info['severity']
    is_deadly = severity == 'deadly'

    # Price estimation
    parts = pred_class.split('___')
    plant_key = parts[0].replace('_', ' ').replace(',', '').strip() if parts else 'Unknown'
    # Normalize plant keys (handle "Pepper  bell" -> "Pepper", "Cherry (including sour)" -> "Cherry", "Corn (maize)" -> "Corn")
    plant_lookup = plant_key.split('(')[0].split(' ')[0].strip()

    market = MARKET_PRICES_INR.get(plant_lookup, {'base_price': 50, 'unit': 'kg'})
    base_price = market['base_price']

    # Price adjustment based on quality
    price_multiplier = quality_index / 100
    estimated_price = round(base_price * price_multiplier, 2)
    price_min = round(estimated_price * 0.9, 2)
    price_max = round(estimated_price * 1.1, 2)

    return {
        'severity': severity,
        'severity_label': {
            'none': 'No Threat',
            'low': 'Low Risk',
            'moderate': 'Moderate Risk',
            'high': 'High Risk',
            'deadly': 'Critical / Deadly',
            'unknown': 'Unknown'
        }.get(severity, 'Unknown'),
        'is_deadly': is_deadly,
        'disease_description': info['description'],
        'quality_index': quality_index,
        'quality_grade': quality_grade,
        'base_price_inr': base_price,
        'estimated_price_inr': estimated_price,
        'price_range_inr': {'min': price_min, 'max': price_max},
        'currency': 'INR',
        'price_unit': market['unit'],
        'plant_key': plant_lookup,
    }


def analyze_image_real(image_bytes: bytes):
    """
    Perform real Deep Learning inference and CV analysis:
    1. DL Classification: Verify if the object is a plant/natural thing.
    2. CV Analysis: Estimate health based on color distribution (greenness vs spotting).
    """
    # Load and preprocess for DL
    img = Image.open(io.BytesIO(image_bytes)).convert('RGB')
    img_resized = img.resize((224, 224))
    x = np.array(img_resized)
    x = np.expand_dims(x, axis=0)
    x = preprocess_input(x)

    # 1. DL Inference
    preds = mobilenet_model.predict(x, verbose=0)
    decoded = decode_predictions(preds, top=5)[0]
    
    # Check if any top prediction is plant-related (simplified proxy)
    plant_keywords = ['leaf', 'corn', 'zucchini', 'cucumber', 'lemon', 'bell pepper', 'pomegranate', 'pineapple', 'banana', 'corn', 'ear', 'maize', 'hay', 'grass', 'pot', 'tree']
    is_plant = any(any(k in label.lower() for k in plant_keywords) for (_, label, _) in decoded)
    
    # 2. CV Health Analysis (Greenery Index)
    img_cv = cv2.cvtColor(np.array(img), cv2.COLOR_RGB2BGR)
    hsv = cv2.cvtColor(img_cv, cv2.COLOR_BGR2HSV)
    
    # Range for healthy green
    lower_green = np.array([35, 40, 40])
    upper_green = np.array([85, 255, 255])
    
    # Range for yellow/brown (disease/dieback)
    lower_brown = np.array([10, 50, 50])
    upper_brown = np.array([30, 255, 255])
    
    mask_green = cv2.inRange(hsv, lower_green, upper_green)
    mask_brown = cv2.inRange(hsv, lower_brown, upper_brown)
    
    green_pixels = cv2.countNonZero(mask_green)
    brown_pixels = cv2.countNonZero(mask_brown)
    total_pixels = img_cv.shape[0] * img_cv.shape[1]
    
    # Calculate health score: Ratio of green to (green + brown)
    # If not much plant detected, base score on green ratio
    if (green_pixels + brown_pixels) > 0:
        health_ratio = green_pixels / (green_pixels + brown_pixels)
    else:
        health_ratio = green_pixels / total_pixels if total_pixels > 0 else 0
        
    health_score = int(health_ratio * 100)
    
    # Boost/Clamp score based on DL results
    if not is_plant:
        health_score = int(health_score * 0.7) # Penalty if it doesn't look like vegetation
    
    health_score = max(5, min(99, health_score)) # Keep in 5-99 range
    
    # Determine Grade
    grade = "A" if health_score > 85 else "B" if health_score > 70 else "C" if health_score > 50 else "D"
    
    return health_score, grade, decoded[0][1]

@app.post("/analyze")
async def analyze_crop(
    crop_type: str = Form(...),
    land_size: float = Form(..., description="Land size in acres"),
    images: List[UploadFile] = File(...)
):
    if not TF_AVAILABLE or mobilenet_model is None:
        return {"error": "TensorFlow/MobileNetV2 not available. Install tensorflow to use this endpoint."}
    if not images or len(images) > 10:
        return {"error": "Provide between 1 and 10 images"}
        
    total_health = 0
    grades_tally = {"A": 0, "B": 0, "C": 0, "D": 0}
    classifications = []
    
    for img in images:
        contents = await img.read()
        score, grade, classification = analyze_image_real(contents)
        total_health += score
        grades_tally[grade] += 1
        classifications.append(classification)
        
    avg_health = round(total_health / len(images), 2)
    final_grade = max(grades_tally, key=grades_tally.get)
    
    base_yield = 800 if crop_type.lower() == "wheat" else 600
    estimated_yield = round((base_yield * land_size) * (avg_health / 100), 2)
    
    base_price = 0.50 
    price_multiplier = 1.25 if final_grade == "A" else 1.05 if final_grade == "B" else 0.85
    suggested_price_min = round(base_price * price_multiplier, 2)
    suggested_price_max = round(suggested_price_min * 1.20, 2)
    
    return {
        "status": "success",
        "crop_type": crop_type,
        "health_score": avg_health,
        "quality_grade": final_grade,
        "ai_classification": classifications[0] if classifications else "Unknown",
        "estimated_yield_kg": estimated_yield,
        "suggested_price_range": {
            "min": suggested_price_min,
            "max": suggested_price_max,
            "currency": "USD"
        },
        "engine": "MobileNetV2"
    }


# ================================================
# NEW: Plant Disease Prediction Endpoint (PyTorch)
# ================================================
@app.post("/predict-disease")
async def predict_disease(image: UploadFile = File(...)):
    """Upload a single plant leaf image and get a disease prediction."""
    if disease_model is None:
        return {
            "status": "error",
            "message": f"Disease model not loaded. Place plant-disease-model.pth at: {DISEASE_MODEL_PATH}"
        }

    contents = await image.read()
    img = Image.open(io.BytesIO(contents)).convert("RGB")
    img_resized = img.resize((256, 256))
    img_tensor = disease_transform(img_resized).unsqueeze(0).to(device)

    with torch.no_grad():
        outputs = disease_model(img_tensor)
        probs = torch.softmax(outputs, dim=1)
        pred_idx = torch.argmax(probs, dim=1).item()
        pred_class = DISEASE_CLASSES[pred_idx]
        confidence = round(probs[0][pred_idx].item() * 100, 2)

    # Parse the class name into plant and disease
    parts = pred_class.split("___")
    plant = parts[0].replace("_", " ") if len(parts) > 0 else "Unknown"
    disease = parts[1].replace("_", " ") if len(parts) > 1 else "Unknown"
    is_healthy = "healthy" in pred_class.lower()

    # Compute quality assessment, severity, and price estimation
    quality = compute_quality_assessment(pred_class, confidence)

    return {
        "status": "success",
        "plant": plant,
        "disease": disease,
        "raw_class": pred_class,
        "confidence": confidence,
        "is_healthy": is_healthy,
        "engine": "ResNet9-PlantVillage",
        **quality
    }

if __name__ == "__main__":
    import uvicorn
    # Using 0.0.0.0 for easier access in some environments
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
