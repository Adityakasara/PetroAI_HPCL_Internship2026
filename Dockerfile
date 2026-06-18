# Use a lightweight official Python image
FROM python:3.10-slim

# Set environment variables
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PORT=7860

# Set the working directory
WORKDIR /app

# Install system dependencies needed for compiling and running packages
# - build-essential & python3-dev are needed for building compiled extensions (e.g. Prophet dependencies)
# - libgl1-mesa-glx & libglib2.0-0 are needed for OpenCV (headless version still requires some libraries sometimes, or standard OpenCV does)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    python3-dev \
    libgl1-mesa-glx \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

# Copy the requirements file and install dependencies
COPY requirements.txt /app/
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt && \
    pip install --no-cache-dir gunicorn

# Copy the rest of the application files
COPY . /app/

# Generate datasets and train models dynamically during image build
RUN python generate_datasets.py && \
    python train_equipment.py && \
    python train_crude.py && \
    python train_bot.py && \
    python train_ppe.py --quick

# Grant full read/write permissions for Hugging Face's non-root container user
RUN chmod -R 777 /app

# Expose the port the app runs on
EXPOSE 7860

# Command to run the application
# We use Gunicorn with 1 worker and threads to:
# 1. Avoid loading multiple heavy PyTorch/YOLO/Prophet models (which would multiply memory usage)
# 2. Prevent race conditions on the local machines.json file (since SQLite/file locks are not shared across separate worker processes)
CMD ["gunicorn", "--bind", "0.0.0.0:7860", "--workers", "1", "--threads", "4", "--timeout", "120", "server:app"]
