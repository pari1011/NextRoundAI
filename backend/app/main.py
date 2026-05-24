from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import engine, Base, SessionLocal
from .config import settings
from .routers import auth, resume, job_match, interview, rag, analytics, admin
from .routers.auth import seed_admin_user

# Create database tables
Base.metadata.create_all(bind=engine)

# Seed default admin
db = SessionLocal()
try:
    seed_admin_user(db)
finally:
    db.close()

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Backend API for NextRound AI - Resume parsing, job matching, and real-time interview simulator",
    version="1.0.0"
)

# CORS Policy configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify front-end domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Root status route
@app.get("/")
def read_root():
    return {
        "status": "healthy",
        "service": "NextRound AI API",
        "environment": settings.ENVIRONMENT
    }

# Include App API routers
api_prefix = "/api/v1"
app.include_router(auth.router, prefix=api_prefix)
app.include_router(resume.router, prefix=api_prefix)
app.include_router(job_match.router, prefix=api_prefix)
app.include_router(interview.router, prefix=api_prefix)
app.include_router(rag.router, prefix=api_prefix)
app.include_router(analytics.router, prefix=api_prefix)
app.include_router(admin.router, prefix=api_prefix)
