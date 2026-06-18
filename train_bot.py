#!/usr/bin/env python3
import os
import zipfile
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
import joblib

WORKSPACE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(WORKSPACE_DIR, "data")
ZIP_PATH = os.path.join(WORKSPACE_DIR, "PetroBot_Dataset.zip")
CSV_PATH = os.path.join(DATA_DIR, "petrobot_safety_audit_logs.csv")
INDEX_OUT = os.path.join(DATA_DIR, "petrobot_index.joblib")

def main():
    print("--- Training/Indexing PetroBot Safety Audit Logs ---")
    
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
                
    print(f"Loading safety audit logs from {csv_path}...")
    df = pd.read_csv(csv_path)
    print(f"Dataset loaded. Total rows: {len(df)}")
    
    # Create a unified text field for indexing
    print("Building indexing strings...")
    indexing_texts = []
    for idx, row in df.iterrows():
        text = (
            f"Standard: {row['Standard_Code']} | "
            f"Equipment: {row['Equipment_Unit']} | "
            f"Observation: {row['Observation_Details']} | "
            f"Status: {row['Compliance_Status']} | "
            f"Inspector: {row['Inspector_Name']}"
        )
        indexing_texts.append(text)
        
    df["Index_Text"] = indexing_texts
    
    print("Fitting TF-IDF Vectorizer on safety logs...")
    vectorizer = TfidfVectorizer(stop_words='english', max_features=10000)
    tfidf_matrix = vectorizer.fit_transform(df["Index_Text"])
    
    print(f"Index matrix shape: {tfidf_matrix.shape}")
    
    # Save the index artifacts
    # We save the vectorizer, the precomputed tfidf matrix, and the dataframe
    print(f"Saving search index to {INDEX_OUT}...")
    index_data = {
        "vectorizer": vectorizer,
        "tfidf_matrix": tfidf_matrix,
        "df": df[["Log_ID", "Timestamp", "Standard_Code", "Equipment_Unit", "Observation_Details", "Compliance_Status", "Safety_Rating"]]
    }
    
    joblib.dump(index_data, INDEX_OUT)
    print("PetroBot indexing completed successfully.")

if __name__ == "__main__":
    main()
