from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import numpy as np
from PIL import Image, ImageOps
import base64
import io
from tensorflow.keras.models import load_model

app = FastAPI(title="MNIST Digit Recognizer API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

model = None

@app.on_event("startup")
def load_digit_model():
    global model
    model = load_model("digit_model.keras", compile=False)
    print("Model loaded successfully.")

class PredictRequest(BaseModel):
    image: str  # base64-encoded image (data URL or raw base64)

class DigitProbability(BaseModel):
    digit: int
    probability: float

class PredictResponse(BaseModel):
    digit: int
    confidence: float
    probabilities: list[DigitProbability]

@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": model is not None}

@app.post("/predict", response_model=PredictResponse)
def predict(req: PredictRequest):
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded yet.")

    try:
        # Strip data URL prefix if present
        raw = req.image
        if "," in raw:
            raw = raw.split(",", 1)[1]

        img_bytes = base64.b64decode(raw)
        image = Image.open(io.BytesIO(img_bytes))

        # Grayscale → resize → numpy
        image = ImageOps.grayscale(image)
        image = image.resize((28, 28))
        img_array = np.array(image, dtype=np.float32)

        # Invert if background is dark (MNIST expects white digit on black)
        if img_array.mean() > 127:
            img_array = 255 - img_array

        img_array = img_array / 255.0

        # Auto-detect model input shape:
        # Dense/MLP models expect (1, 784) — flat
        # CNN models expect (1, 28, 28, 1) — 3D
        input_shape = model.input_shape  # e.g. (None, 784) or (None, 28, 28, 1)
        if len(input_shape) == 2:
            # Dense model — flatten to 784
            img_array = img_array.reshape(1, 784)
        else:
            # CNN model — keep spatial dims
            img_array = img_array.reshape(1, 28, 28, 1)

        prediction = model.predict(img_array, verbose=0)[0]
        digit = int(np.argmax(prediction))
        confidence = float(np.max(prediction) * 100)

        probabilities = [
            DigitProbability(digit=i, probability=round(float(p * 100), 2))
            for i, p in enumerate(prediction)
        ]

        return PredictResponse(
            digit=digit,
            confidence=round(confidence, 2),
            probabilities=probabilities,
        )

    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Prediction failed: {str(e)}")
