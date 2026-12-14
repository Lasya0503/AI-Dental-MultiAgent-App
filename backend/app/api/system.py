from fastapi import APIRouter


router = APIRouter(prefix="/api", tags=["System"])


@router.get("/system/modules")
def system_modules():
    return {
        "status": "success",
        "data": [
            {"name": "dental_analysis", "available": False, "status": "integration_pending"},
            {"name": "oral_screening", "available": False, "status": "integration_pending"},
            {"name": "clinical_consultation", "available": False, "status": "integration_pending"},
        ],
    }
