# 🌾 Smart Agri — AI Crop Advisor

Full-stack web app for Indian farmers.
**Stack:** React (Vite) + Node.js (Express) + Python (Flask ML) + MongoDB

---

## Project Structure

```
smart_agri/
│
├── ml-service/                  ← Python Flask ML service (port 5001)
│   ├── ml_service.py            ← RandomForest model + all prediction logic
│   ├── requirements.txt
│   └── data/                    ← PUT YOUR CSV FILES HERE
│       ├── CropDataset-Enhanced.csv
│       └── Season_Price_Arrival_02-03-2026_10-13-11_AM.csv
│
├── backend/                     ← Node.js Express API (port 4000)
│   ├── server.js                ← Entry point
│   ├── package.json
│   ├── .env                     ← MongoDB URI + JWT secret
│   ├── config/
│   │   └── db.js                ← MongoDB connection
│   ├── models/
│   │   ├── Farmer.js            ← Mongoose farmer schema
│   │   └── Prediction.js        ← Mongoose prediction schema
│   ├── middleware/
│   │   └── auth.js              ← JWT protect middleware
│   └── routes/
│       ├── farmerRoutes.js      ← Register, login, profile
│       ├── predictionRoutes.js  ← Predict, history
│       └── dataRoutes.js        ← States, districts, weather
│
└── frontend/                    ← React + Vite (port 3000)
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── main.jsx
        ├── App.jsx              ← Routes + providers
        ├── i18n/
        │   └── translations.js  ← 12 language translations
        ├── hooks/
        │   ├── useAuth.js       ← Auth context
        │   └── useLang.js       ← Language context
        ├── utils/
        │   └── api.js           ← All axios API calls
        ├── components/
        │   └── Navbar.jsx
        └── pages/
            ├── LandingPage.jsx
            ├── AuthPage.jsx     ← Register + Login
            ├── PredictPage.jsx  ← Prediction form
            ├── ResultPage.jsx   ← Full results display
            └── HistoryPage.jsx  ← Past predictions
```

---

## Step-by-Step Setup in VS Code

### Prerequisites
- Node.js 18+ — https://nodejs.org
- Python 3.10+ — https://python.org
- MongoDB — Running locally (MongoDB Compass connects to mongodb://localhost:27017)

---

### Step 1 — Set up Python ML Service

```bash
cd ml-service

# Create data folder and copy your CSV files into it
mkdir data
# Copy both CSVs into ml-service/data/

# Create virtual environment
python -m venv venv

# Activate (Windows)
venv\Scripts\activate

# Activate (Mac/Linux)
source venv/bin/activate

# Install packages
pip install -r requirements.txt

# Start ML service
python ml_service.py
# Runs on http://localhost:5001
# Wait for: "[ML] Trained | acc=..." before moving on
```

---

### Step 2 — Set up MongoDB

1. Open **MongoDB Compass**
2. Connect to `mongodb://localhost:27017`
3. Create a database named **smart_agri**
4. Create two collections: **farmers** and **predictions**
5. That's it — Mongoose will manage the schemas

---

### Step 3 — Set up Node.js Backend

```bash
cd backend

# Install packages
npm install

# Check .env file has correct values:
# PORT=4000
# MONGO_URI=mongodb://localhost:27017/smart_agri
# JWT_SECRET=smartagri_jwt_secret_2025
# ML_SERVICE_URL=http://localhost:5001

# Start backend
npm run dev
# Runs on http://localhost:4000
# You should see: [MongoDB] Connected: localhost
```

---

### Step 4 — Set up React Frontend

```bash
cd frontend

# Install packages
npm install

# Start frontend
npm run dev
# Opens at http://localhost:3000
```

---

## Running All Three Services

Open **3 separate terminals** in VS Code:

| Terminal | Command | Port |
|----------|---------|------|
| 1 (ML)   | `cd ml-service && python ml_service.py` | 5001 |
| 2 (API)  | `cd backend && npm run dev` | 4000 |
| 3 (UI)   | `cd frontend && npm run dev` | 3000 |

Then open **http://localhost:3000** in your browser.

---

## API Reference

### Public
| Method | URL | Description |
|--------|-----|-------------|
| GET | /api/data/states | All Indian states |
| GET | /api/data/districts?state=Telangana | Districts by state |
| GET | /api/data/weather?city=Adilabad | Live weather |

### Auth required (Bearer token)
| Method | URL | Description |
|--------|-----|-------------|
| POST | /api/farmers/register | Register farmer |
| POST | /api/farmers/login | Login |
| GET | /api/farmers/me | Profile |
| POST | /api/predict | Get crop recommendation |
| GET | /api/predict/history | Past predictions |

### POST /api/predict body:
```json
{
  "district": "Adilabad",
  "season": "kharif",
  "soilType": "neutral",
  "acres": 2.5,
  "city": "Adilabad"
}
```

---

## ML Model Details

- **Algorithm:** RandomForestClassifier (500 trees, scikit-learn)
- **Features:** N score, P score, K score, pH (weighted from % columns)
- **Target:** Crop name (canonical)
- **Training data:** 730 district rows × multiple crops each
- **Season filter:** Strict — only kharif or rabi crops shown per selection
- **Ranking:** Local+Season (6pts) > Local (4pts) > Season+Soil (5pts) > Season (3pts)
- **Prices:** Real market + MSP data from CSV (2025-26)

---

## MongoDB Collections (viewed in Compass)

**farmers**
```
{ name, phone, password(hashed), state, district, place, acres, soilType, language, createdAt }
```

**predictions**
```
{ farmer(ObjectId), district, season, acres, soilType, weather, result(full ML output), createdAt }
```

---

## Supported Languages
English, Telugu, Hindi, Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia, Assamese
