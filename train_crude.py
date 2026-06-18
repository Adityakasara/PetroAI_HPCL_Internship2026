#!/usr/bin/env python3
import os
import zipfile
import pandas as pd
from prophet import Prophet
from prophet.serialize import model_to_json

WORKSPACE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(WORKSPACE_DIR, "data")
ZIP_PATH = os.path.join(WORKSPACE_DIR, "Crude_Advisor_Dataset.zip")
CSV_PATH = os.path.join(DATA_DIR, "crude_oil_prices_historical.csv")
MODEL_OUT = os.path.join(DATA_DIR, "crude_model.json")

def main():
    print("--- Training Crude Price Forecasting Model (Prophet) ---")
    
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
        extracted_files = os.listdir(DATA_DIR)
        print(f"Extracted files: {extracted_files}")
        for file in extracted_files:
            if file.endswith(".csv"):
                csv_path = os.path.join(DATA_DIR, file)
                break
                
    print(f"Loading crude oil pricing from {csv_path}...")
    df = pd.read_csv(csv_path)
    print(f"Dataset loaded. Total rows: {len(df)}")
    
    # Prepare Prophet format
    # Prophet requires 'ds' (datestamp) and 'y' (target metric value) columns
    prophet_df = df[['Date', 'Brent_Close']].rename(columns={'Date': 'ds', 'Brent_Close': 'y'})
    prophet_df['ds'] = pd.to_datetime(prophet_df['ds'])
    
    print("Fitting Facebook Prophet model on historical data...")
    # Suppress cmdstanpy / prophet verbose output
    import logging
    logging.getLogger('prophet').setLevel(logging.ERROR)
    
    model = Prophet(daily_seasonality=False, weekly_seasonality=True, yearly_seasonality=False)
    model.fit(prophet_df)
    print("Model fit completed successfully.")
    
    # Serialize model to JSON
    print(f"Serializing model and saving to {MODEL_OUT}...")
    with open(MODEL_OUT, 'w') as f:
        f.write(model_to_json(model))
        
    print("Crude Advisor training completed successfully.")

if __name__ == "__main__":
    main()
