#!/usr/bin/env python3
import os
import zipfile
import sys
import shutil
import argparse
import yaml
from ultralytics import YOLO

WORKSPACE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(WORKSPACE_DIR, "data")
ZIP_PATH = os.path.join(WORKSPACE_DIR, "PPE_Safety_Dataset.zip")
DATASET_DIR = os.path.join(DATA_DIR, "PPE_Safety_Dataset")
YAML_PATH = os.path.join(DATASET_DIR, "dataset.yaml")
FINAL_MODEL_PATH = os.path.join(DATA_DIR, "ppe_best.pt")

def main():
    parser = argparse.ArgumentParser(description="Train YOLOv8 model for PPE Safety detection.")
    parser.add_argument(
        "--quick", action="store_true", 
        help="Train a quick, lightweight model on a subset of data for validation."
    )
    args = parser.parse_args()

    print("--- Training PPE Safety Gear YOLOv8 Detector ---")
    
    # 1. Ensure directories exist
    os.makedirs(DATA_DIR, exist_ok=True)
    
    # 2. Extract dataset if not present
    if not os.path.exists(DATASET_DIR):
        if not os.path.exists(ZIP_PATH):
            print(f"Error: Could not find {ZIP_PATH}!")
            return
        print(f"Extracting {ZIP_PATH} to {DATA_DIR}...")
        with zipfile.ZipFile(ZIP_PATH, 'r') as zip_ref:
            zip_ref.extractall(DATA_DIR)
            
    if not os.path.exists(DATASET_DIR):
        print("Error: Extraction failed, directory not found.")
        return

    # 3. Configure dataset.yaml with absolute paths for YOLOv8
    print("Configuring dataset.yaml...")
    try:
        with open(YAML_PATH, 'r') as f:
            yaml_data = yaml.safe_load(f)
            
        yaml_data["path"] = DATASET_DIR
        yaml_data["train"] = "train/images"
        yaml_data["val"] = "val/images"
        
        # If --quick is specified, we will construct a temporary dataset directory
        if args.quick:
            print("Quick mode active. Preparing a tiny subset of images (50 train, 10 val)...")
            quick_dir = os.path.join(DATA_DIR, "PPE_Safety_Dataset_Quick")
            if os.path.exists(quick_dir):
                shutil.rmtree(quick_dir)
                
            os.makedirs(os.path.join(quick_dir, "train", "images"), exist_ok=True)
            os.makedirs(os.path.join(quick_dir, "train", "labels"), exist_ok=True)
            os.makedirs(os.path.join(quick_dir, "val", "images"), exist_ok=True)
            os.makedirs(os.path.join(quick_dir, "val", "labels"), exist_ok=True)
            
            # Copy first 50 train images/labels
            train_images_src = os.path.join(DATASET_DIR, "train", "images")
            train_labels_src = os.path.join(DATASET_DIR, "train", "labels")
            train_files = sorted(os.listdir(train_images_src))[:50]
            for file in train_files:
                base_name = os.path.splitext(file)[0]
                shutil.copy(os.path.join(train_images_src, file), os.path.join(quick_dir, "train", "images", file))
                label_file = base_name + ".txt"
                if os.path.exists(os.path.join(train_labels_src, label_file)):
                    shutil.copy(os.path.join(train_labels_src, label_file), os.path.join(quick_dir, "train", "labels", label_file))
                    
            # Copy first 10 val images/labels
            val_images_src = os.path.join(DATASET_DIR, "val", "images")
            val_labels_src = os.path.join(DATASET_DIR, "val", "labels")
            val_files = sorted(os.listdir(val_images_src))[:10]
            for file in val_files:
                base_name = os.path.splitext(file)[0]
                shutil.copy(os.path.join(val_images_src, file), os.path.join(quick_dir, "val", "images", file))
                label_file = base_name + ".txt"
                if os.path.exists(os.path.join(val_labels_src, label_file)):
                    shutil.copy(os.path.join(val_labels_src, label_file), os.path.join(quick_dir, "val", "labels", label_file))
                    
            # Update yaml data path to quick directory
            yaml_data["path"] = quick_dir
            yaml_quick_path = os.path.join(quick_dir, "dataset.yaml")
            with open(yaml_quick_path, 'w') as f_out:
                yaml.dump(yaml_data, f_out)
            train_yaml_path = yaml_quick_path
        else:
            with open(YAML_PATH, 'w') as f_out:
                yaml.dump(yaml_data, f_out)
            train_yaml_path = YAML_PATH
            
    except Exception as e:
        print(f"Error preparing dataset.yaml: {e}")
        return

    # 4. Train the YOLOv8 model
    print("Loading base YOLOv8 model...")
    # Clean output directories if runs/ exists to ensure a predictable export path
    runs_dir = os.path.join(WORKSPACE_DIR, "runs")
    if os.path.exists(runs_dir):
        try:
            shutil.rmtree(runs_dir)
        except Exception:
            pass

    # Use yolov8n.pt that is already in root
    base_model = os.path.join(WORKSPACE_DIR, "yolov8n.pt")
    if not os.path.exists(base_model):
        base_model = "yolov8n.pt"

    model = YOLO(base_model)
    
    epochs = 2 if args.quick else 10
    print(f"Starting training for {epochs} epochs...")
    try:
        # Run training
        model.train(
            data=train_yaml_path,
            epochs=epochs,
            imgsz=128,
            batch=8,
            workers=0,
            project="runs/detect",
            name="train_ppe"
        )
        
        # Copy the trained weights to data/
        best_weights = os.path.join(WORKSPACE_DIR, "runs", "detect", "train_ppe", "weights", "best.pt")
        if os.path.exists(best_weights):
            shutil.copy(best_weights, FINAL_MODEL_PATH)
            print(f"\nModel trained successfully. Exported weights to: {FINAL_MODEL_PATH}")
        else:
            # Fallback check
            print("Warning: could not locate best.pt. Saving model check...")
            model.save(FINAL_MODEL_PATH)
            print(f"Exported model to: {FINAL_MODEL_PATH}")
            
    except Exception as err:
        print(f"Error during YOLOv8 training: {err}")
        return
        
    print("PPE Safety training completed successfully.")

if __name__ == "__main__":
    main()
