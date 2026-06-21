---
title: PetroAI
emoji: 🛢️
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 7860
pinned: false
---

# PetroAI — HPCL Operations Intelligence

An AI-powered operations and safety compliance assistant for the petroleum industry, built with Python (Flask) and a modern dark-themed web frontend.

🚀 **Live Interactive Demo:** [PetroAI on Hugging Face Spaces](https://huggingface.co/spaces/45ttiana/petroai)

---

## How to Run the Application

### Step 1 — Install Python Dependencies
Open your terminal in this project folder and run:
```bash
pip install -r requirements.txt
```

### Step 2 — Generate the Datasets (Optional)
If the dataset zip archives are not already present or if you want to regenerate them, run:
```bash
python generate_datasets.py
```
This programmatically constructs high-fidelity datasets with exactly **14,447 records** for each module (telemetry data, crude pricing, safety audit logs, and YOLOv8 image datasets) and packages them into ZIP archives in the root workspace.

### Step 3 — Train the Machine Learning Models
To make the "Real AI" operations functional, train the models using the respective scripts. This extracts the zipped historical datasets, trains/indexes the models, and writes the output parameters to the `data/` directory for the backend to read:

1. **Equipment Health (Anomaly Detection)**:
   ```bash
   python train_equipment.py
   ```
2. **Crude Advisor (Prophet Forecasting)**:
   ```bash
   python train_crude.py
   ```
3. **PetroBot (Safety Log Indexing)**:
   ```bash
   python train_bot.py
   ```
4. **PPE Safety (YOLOv8 Detection)**:
   You can run a quick, lightweight training session to verify the pipeline:
   ```bash
   python train_ppe.py --quick
   ```
   Or run the full training dataset:
   ```bash
   python train_ppe.py
   ```

### Step 4 — Start the Backend Server
Start the Flask application:
```bash
python server.py
```
The application will launch locally at `http://localhost:5001`. Open this address in your web browser.

**Admin Credentials**:
*   **Admin ID**: `admin`
*   **Password**: `hpcl2026`

---

## What Each Page Does

| Page | What it does | Real AI Used | Pre-trained Models |
| :--- | :--- | :--- | :--- |
| **Home** | Overview dashboard with urgent alerts and plant operational gauges | — | — |
| **Equipment Health** | Streams sensor feeds (vibration, temp, pressure, speed) and flags anomalies | Isolation Forest (`scikit-learn`) | `data/equipment_models.joblib` |
| **PPE Safety** | Scans uploaded photos to check for worker safety gear compliance (helmets, vests, boots) | YOLOv8 (`ultralytics` COCO base / custom weights + HSV heuristics) | `data/ppe_best.pt` |
| **Crude Advisor** | Pulls live oil prices, charts forecasts, and models geopolitics/OPEC shock events | Facebook Prophet (`prophet` + `yfinance`) | `data/crude_model.json` |
| **PetroBot** | Answers safety standard questions (OISD / API codes) | Google Gemini API (fallback to TF-IDF audit log index) | `data/petrobot_index.joblib` |

---

## Features Showcase & Screenshots

### 1. Main Dashboard
Overview dashboard showing plant status, active alert monitoring logs, and real-time operational gauges.
![Main Dashboard](report/images/home.png)

---

### 2. Equipment Health (Unsupervised Anomaly Detection)
Streams real-time telemetry feeds (vibration, temperature, pressure, speed) and flags anomalous behavior using an unsupervised Isolation Forest model.
![Equipment Health](report/images/equipment.png)

---

### 3. PPE Safety Compliance (Computer Vision)
Uses a custom YOLOv8 model combined with HSV color masks to audit workers for safety gear (helmets, high-visibility vests) in real-time.
![PPE Safety](report/images/ppe.png)

---

### 4. Crude Advisor (Time-Series Forecasting)
Integrates live Brent oil prices with Facebook Prophet to forecast pricing trends and simulate macroeconomic geopolitical market shock events.
![Crude Advisor](report/images/crude.png)

---

### 5. PetroBot (AI Regulations Chatbot)
Retrieval-Augmented Generation (RAG) assistant powered by Google Gemini, querying OISD safety standards with a local TF-IDF index fallback.
![PetroBot](report/images/petrobot.png)

---

## Getting a Gemini API Key (for PetroBot)
1. Go to [aistudio.google.com](https://aistudio.google.com) and sign in.
2. Click "Get API key" → "Create API key".
3. Copy the key and export it as an environment variable in your terminal:
   ```bash
   export GEMINI_API_KEY="your_copied_key_here"
   ```
   (Alternatively, the backend server falls back to searching its historical safety log index database if no key is provided).

---

## Project Structure
```
Internship/
├── server.py              ← Flask backend API and static server
├── index.html             ← Main dashboard single-page interface
├── script.js              ← Frontend controller (streams APIs, renders charts)
├── style.css              ← Styling sheet (premium dark theme layout)
├── generate_datasets.py   ← Generates synthetic 14,447-record historical datasets
├── train_equipment.py     ← Training script for Isolation Forest anomaly models
├── train_crude.py         ← Training script for Prophet pricing forecast model
├── train_bot.py           ← Training script for PetroBot safety logs search index
├── train_ppe.py           ← Training script for YOLOv8 PPE object detection model
├── data/                  ← Model weights, configurations, and data CSVs
│   ├── machines.json      ← Machinery configuration data
│   ├── equipment_models.joblib  ← Saved Isolation Forest models
│   ├── crude_model.json   ← Saved Facebook Prophet model JSON
│   ├── petrobot_index.joblib    ← Saved TF-IDF search index
│   └── ppe_best.pt        ← Saved fine-tuned YOLOv8 model weights
├── static/                ← Demo images used for safety compliance scanning
└── requirements.txt       ← Python library dependencies
```
# PetroAI_HPCL_Internship2026
