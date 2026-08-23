# backend/app/api/routes/upload.py

import uuid
from pathlib import Path
from fastapi import APIRouter, UploadFile, File
import shutil

router = APIRouter(prefix="/upload", tags=["Upload"])

UPLOAD_DIR = "uploads/raw"

@router.post("/")
async def upload_image(image: UploadFile = File(...)):
    # Make sure the folder exists
    Path(UPLOAD_DIR).mkdir(parents=True, exist_ok=True)

    # Give the file a unique name so uploads never overwrite each other
    file_extension = Path(image.filename).suffix or ".jpg"
    unique_name = f"{uuid.uuid4().hex}{file_extension}"
    save_path = Path(UPLOAD_DIR) / unique_name

    # Save the file to disk
    with open(save_path, "wb") as buffer:
        shutil.copyfileobj(image.file, buffer)

    return {
        "original_filename": image.filename,
        "saved_as": unique_name,
        "saved_path": str(save_path)
    }