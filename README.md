# MNIST Digit Recognizer — React + FastAPI

## Folder structure

```
mnist-app/
├── backend/
│   ├── main.py              ← FastAPI app
│   ├── requirements.txt
│   └── digit_model.keras    ← your existing model (copy here)
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── App.css
        └── index.css
```

---

## 1. Backend setup

```bash
cd backend

# Copy your model into this folder
cp /path/to/digit_model.keras .

# Create a virtual environment (recommended)
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start the API
uvicorn main:app --reload --port 8000
```

API will be live at **http://localhost:8000**  
Swagger docs at **http://localhost:8000/docs**

---

## 2. Frontend setup

```bash
cd frontend

npm install
npm run dev
```

App will be live at **http://localhost:5173**

Vite proxies `/predict` and `/health` to `http://localhost:8000` automatically — no CORS setup needed in dev.

---

## 3. How it works

1. User drops or selects an image in the browser.
2. React reads it as a base64 data URL and sends a `POST /predict` request.
3. FastAPI decodes the image, converts to 28×28 grayscale, inverts if needed, normalises, and runs the Keras model.
4. The API returns `{ digit, confidence, probabilities[] }`.
5. React displays the predicted digit, confidence bar, and a bar chart of all 10 digit probabilities.

---

## API reference

### `POST /predict`

**Request body:**
```json
{ "image": "<base64 data URL or raw base64>" }
```

**Response:**
```json
{
  "digit": 7,
  "confidence": 98.43,
  "probabilities": [
    { "digit": 0, "probability": 0.01 },
    ...
    { "digit": 7, "probability": 98.43 },
    ...
  ]
}
```

### `GET /health`
```json
{ "status": "ok", "model_loaded": true }
```

---

## Production deployment

- **Backend**: deploy with `uvicorn main:app --host 0.0.0.0 --port 8000` behind nginx or on Railway/Render.
- **Frontend**: run `npm run build`, serve the `dist/` folder from any static host (Vercel, Netlify, GitHub Pages).
- Update `API_BASE` in `src/App.jsx` to your deployed backend URL when not using the Vite proxy.
