import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .initialize import initialize_database
from .routers import admin_router, analytics_router, auth_router, complaints_router, notifications_router


@asynccontextmanager
async def lifespan(_app):
    initialize_database()
    yield


app = FastAPI(title="CampusVoice – SWSC", description="Student grievance management and community voting",
              version="1.0.0", lifespan=lifespan)

origins = os.environ.get("CAMPUSVOICE_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in origins.split(",") if origin.strip() and origin.strip() != "*"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type", "X-CampusVoice-Request"],
)


@app.middleware("http")
async def protect_responses(request: Request, call_next):
    if request.method == "POST" and request.url.path == "/api/complaints":
        length = request.headers.get("content-length", "")
        if not length.isdecimal():
            return JSONResponse({"detail": "A Content-Length header is required for uploads"}, status_code=411)
        if len(length) > 10 or int(length) > complaints_router.MAX_IMAGE_BYTES + 65536:
            return JSONResponse({"detail": "Complaint upload exceeds the request size limit"}, status_code=413)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.exception_handler(RequestValidationError)
async def validation_error(_request, exception):
    return JSONResponse(status_code=422, content={"detail": [
        {"loc": item["loc"], "msg": item["msg"]} for item in exception.errors()
    ]})


for router in (auth_router, complaints_router, analytics_router, admin_router, notifications_router):
    app.include_router(router.router)


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "CampusVoice – SWSC"}
