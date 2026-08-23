# backend/app/main.py

from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.db.session import get_db
from app.api.routes import upload, analyze, inspections, auth, items, suppliers, analytics, settings

app = FastAPI(
    title="AI Packaging Inspection System",
    version="1.1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

app.include_router(auth.router)
app.include_router(upload.router)
app.include_router(analyze.router)
app.include_router(inspections.router)
app.include_router(items.router)
app.include_router(suppliers.router)
app.include_router(analytics.router)
app.include_router(settings.router)      # ← new

@app.get("/")
def read_root():
    return {"message": "Server is running! Step 1 complete."}

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/db-check")
def db_check(db: Session = Depends(get_db)):
    result = db.execute(text("SELECT 1")).scalar()
    return {"database_connected": True, "test_query_result": result}