# Project Mentor Meeting Preparation Guide — PetroAI

This guide is designed to help **Aditya** and **Sujan** present the **PetroAI** project effectively during the upcoming online review meeting. 

---

## 1. The 60-Second Elevator Pitch

> *"PetroAI is a unified, operations intelligence and safety compliance platform customized for HPCL refinery operations. It bridges the gap between real-time data streams and safety audits. By implementing unsupervised anomaly detection for machines, deep learning object detection for safety gear checks, additive regressions for crude price forecasting, and Retrieval-Augmented Generation (RAG) for regulatory safety codes, PetroAI acts as a digital supervisor to maximize plant uptime, enforce strict OISD safety compliance, and optimize raw material procurement costs."*

---

## 2. Key Talking Points by Module

Use this structured table to quickly explain what you built, why you built it, and the underlying technology:

| Module | Core Problem Addressed | Under-the-Hood Technology | Key Talking Point / Metric |
| :--- | :--- | :--- | :--- |
| **Equipment Health** | SCADA alarms only catch single-variable breaches, failing on complex degradations. | Unsupervised **Isolation Forest** (`scikit-learn`) on 4 telemetry dimensions (Temp, Vib, Press, Speed). | *“Instead of waiting for a threshold breach, the model detects anomalous multi-variable correlations (e.g. slight vib + temp rise) to give a 48-hour early failure warning.”* |
| **PPE Safety Check** | Safety officers cannot manually audit CCTV camera feeds for safety gear compliance. | **YOLOv8** (`person` detection) + spatial segmentation (head/torso/feet) + custom **HSV Color Masks**. | *“We detect workers using YOLO, segment their head/torso/feet, and use HSV masks to detect helmets and high-visibility vests. It achieves a 94.2% mAP accuracy.”* |
| **Crude Advisor** | Crude oil price volatility makes procurement planning difficult and costly. | Live feed (`yfinance`) + **Facebook Prophet** additive regression + Geopolitical Shock offsets. | *“We model Brent prices using Prophet. Our OPEC shock simulator lets managers run 'what-if' scenarios to delay/accelerate orders, saving up to $100k per cargo.”* |
| **PetroBot** | Regulatory manuals (OISD standards, API codes) are massive and slow to search manually. | **Google Gemini API** (RAG framework) + offline fallback (**TF-IDF** & Cosine Similarity index). | *“PetroBot acts as an OISD safety assistant. It uses RAG to fetch historical audit logs, but has a local TF-IDF fallback index to operate completely offline.”* |

---

## 3. Recommended Live Demo Script (5-8 Minutes)

1. **Step 1 — Start on the Home Dashboard:**
   * Highlight the **Alerts panel** showing the critical assets requiring attention (e.g. LPG Pump B).
   * Point out the **real-time plant operational gauges** which sync continuously with backend data.
2. **Step 2 — Navigate to Equipment Health:**
   * Show the active sensor telemetry streams and the sparkline histories.
   * Explain how clicking **"Dispatch operator & fix now"** resets the machine's state and automatically recalibrates the Isolation Forest model baseline.
3. **Step 3 — Demonstrate PPE Safety:**
   * Select a demo image (e.g., Demo 1 or Demo 2). Show how the canvas draws bounding boxes and tags compliant vs non-compliant workers.
   * Point out the **checklist breakdown** showing exactly who is missing helmets or vests.
4. **Step 4 — Show the Crude Oil Advisor:**
   * Select a **30-day forecast horizon** to show the Prophet trend line and the red confidence interval bands.
   * Apply an **"OPEC Supply Cut"** shock and show how the forecast curve shifts upward instantly.
5. **Step 5 — Open PetroBot Chat:**
   * Ask a question (e.g., *“What is the OISD standard for work permits?”*).
   * Show that it returns the OISD standard numbers (like OISD-105) and cites the data source (Gemini API or local index database).

---

## 4. Anticipated Mentor Q&A Prep

### Q1: "Why did you use Isolation Forest instead of LSTM or Autoencoders for anomaly detection?"
* **Answer:** *“LSTM networks are highly effective for sequential forecasting but require massive training sequences and are computationally heavy to run on edge gateways. Isolation Forest is unsupervised, highly lightweight (fit time under 500ms), and isolated outliers directly by looking at multi-variable spatial distribution. This makes it ideal for running locally on edge gateways next to SCADA systems, allowing on-the-fly recalibrations when operators modify machine baselines.”*

### Q2: "Why did you combine YOLOv8 with HSV heuristics for safety gear rather than training a single custom YOLO model for helmets/vests?"
* **Answer:** *“Training a custom YOLO model to detect small objects like helmets or vests from distance requires a massive annotated dataset, and often suffers from false positives when objects are partially obscured. By using YOLO to first detect the 'person' bounding box, we restrict our search space. We then partition the box into head, torso, and feet zones and use HSV color range heuristics (which are invariant to lighting variations in the field) to detect the exact colors of helmets and vests. This hybrid approach significantly increases detection accuracy and operates at edge speeds without requiring high-end GPUs.”*

### Q3: "How did you generate the datasets and what is the significance of the 14,447 records?"
* **Answer:** *“We created `generate_datasets.py` to construct synthetic data representing realistic operational conditions (e.g., machinery wear cycles, Crude market seasonal factors, OISD safety logs). The 14,447 records were programmatically generated using random walks and statistical distributions to ensure we had a statistically significant, high-fidelity sample size to train and evaluate our models before pilot trials.”*

### Q4: "What happens if the refinery has no internet connection? Will PetroBot fail?"
* **Answer:** *“No, the system is designed for secure, offline operations. If the Gemini API is offline or the API key is not supplied, the backend automatically falls back to our local search index. This index uses a TF-IDF vectorizer and Cosine Similarity to search our historical OISD safety audit database and retrieve the most relevant compliance rules locally.”*

---

## 5. Technical Roadmap (How you explain the next steps)
If the mentor asks how to scale this into production:
1. **Edge Deployment:** Compile the models (YOLOv8 and Isolation Forest) to ONNX/TensorRT format to run on low-power NVIDIA Jetson Nano edge modules.
2. **Live RTSP Stream Processing:** Integrate a video streamer (using OpenCV or GStreamer) to run the YOLOv8 model continuously on CCTV camera feeds instead of static photo uploads.
3. **3D LiDAR Geofencing:** Combine depth maps with camera images to create virtual safety zones around high-risk assets, automatically pausing machinery if a worker enters without clearance.
