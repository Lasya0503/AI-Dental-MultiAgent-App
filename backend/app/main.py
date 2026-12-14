
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from app.database.connection import engine
from app.api.auth import router as auth_router
from app.api.consultations import router as consultations_router
from app.api.assessments import router as assessments_router
from app.api.patients import router as patients_router
from app.api.doctor_admin import router as doctor_admin_router
from app.api.dental import router as dental_router
from app.api.oral_screening import router as oral_screening_router
from app.api.system import router as system_router
from app.api.reports import router as reports_router
from app.api.clinical_review import router as clinical_review_router

app = FastAPI(
    title="Dental AI System",
    description="Multi-Agent Dental Diagnosis and Oral Cancer Screening",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(consultations_router)
app.include_router(assessments_router)
app.include_router(patients_router)
app.include_router(doctor_admin_router)
app.include_router(dental_router)
app.include_router(oral_screening_router)
app.include_router(system_router)
app.include_router(reports_router)
app.include_router(clinical_review_router)


ALLOWED_ORIGINS = {
    "http://localhost:3000",
    "http://127.0.0.1:3000",
}


@app.middleware("http")
async def validate_mutating_request_origin(request: Request, call_next):
    if request.method in {"POST", "PUT", "PATCH", "DELETE"}:
        origin = request.headers.get("origin")
        if origin and origin not in ALLOWED_ORIGINS:
            return JSONResponse(
                status_code=403,
                content={
                    "status": "error",
                    "detail": "Request origin is not allowed",
                },
            )
    return await call_next(request)


@app.get("/")
def root():
    return {
        "message": "Dental AI Backend is running",
        "status": "success"
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "Dental AI Backend",
        "version": "1.0.0"
    }


@app.get("/api/database/health")
def database_health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "success",
            "message": "MySQL connected successfully"
        }

    except Exception as e:
        print("Database Error:", type(e).__name__, str(e))

        raise HTTPException(
            status_code=503,
            detail="Database connection failed"
        )
