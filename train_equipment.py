#!/usr/bin/env python3
import os
import zipfile
import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest
import joblib

WORKSPACE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(WORKSPACE_DIR, "data")
ZIP_PATH = os.path.join(WORKSPACE_DIR, "Equipment_Health_Dataset.zip")
CSV_PATH = os.path.join(DATA_DIR, "equipment_telemetry_historical.csv")
MODEL_OUT = os.path.join(DATA_DIR, "equipment_models.joblib")

def main():
    print("--- Training Equipment Health Anomaly Detectors ---")
    
    # 1. Ensure directories exist
    os.makedirs(DATA_DIR, exist_ok=True)
    
    csv_path = CSV_PATH
    if not os.path.exists(csv_path):
        if not os.path.exists(ZIP_PATH):
            print(f"Error: Could not find {ZIP_PATH}!")
            return
        print(f"Extracting {ZIP_PATH} to {DATA_DIR}...")
        with zipfile.ZipFile(ZIP_PATH, 'r') as zip_ref:
            zip_ref.extractall(DATA_DIR)
            
    if not os.path.exists(csv_path):
        # The zip might contain the file directly or nested.
        # Let's search inside data directory for the csv.
        extracted_files = os.listdir(DATA_DIR)
        print(f"Extracted files: {extracted_files}")
        for file in extracted_files:
            if file.endswith(".csv"):
                csv_path = os.path.join(DATA_DIR, file)
                break
                
    print(f"Loading telemetry data from {csv_path}...")
    df = pd.read_csv(csv_path)
    print(f"Dataset loaded. Total rows: {len(df)}")
    
    machines = df["Machine_Name"].unique()
    print(f"Found machines: {list(machines)}")
    
    models = {}
    
    # Features mapped to Isolation Forest input: Temp, Vib, Press, Speed
    feature_cols = ["Temperature_C", "Vibration_mms", "Pressure_bar", "Speed_RPM"]
    
    for machine in machines:
        print(f"\nTraining model for: {machine}")
        m_df = df[df["Machine_Name"] == machine]
        
        # Train on nominal operational data (not in maintenance, and not near breakdown)
        # Using RUL_Hours > 48 to avoid training on degraded anomaly states
        normal_df = m_df[(m_df["Maintenance_Flag"] == 0) & (m_df["RUL_Hours"] > 48)]
        
        if len(normal_df) < 50:
            print(f"Warning: Insufficient nominal data for {machine}. Training on all records.")
            normal_df = m_df[m_df["Maintenance_Flag"] == 0]
            
        print(f"Nominal training samples: {len(normal_df)} / Total: {len(m_df)}")
        
        X = normal_df[feature_cols].values
        
        # Fit Isolation Forest
        model = IsolationForest(contamination=0.03, random_state=42)
        model.fit(X)
        
        models[machine] = model
        print(f"Successfully trained Isolation Forest for {machine}.")
        
    # Save the models
    joblib.dump(models, MODEL_OUT)
    print(f"\nSaved all models to {MODEL_OUT}")
    print("Equipment Health training completed successfully.")

if __name__ == "__main__":
    main()
