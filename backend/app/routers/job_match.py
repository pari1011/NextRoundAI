from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..models import User, Resume, JobMatch
from ..schemas import JobMatchRequest, JobMatchResponse
from ..auth import get_current_user
from ..services.ai_service import AIService
from ..services.parser import extract_text_from_pdf, extract_text_from_docx
import os

router = APIRouter(prefix="/match", tags=["Job Matching"])

@router.post("", response_model=JobMatchResponse, status_code=status.HTTP_201_CREATED)
def match_job_description(
    payload: JobMatchRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    resume = db.query(Resume).filter(Resume.id == payload.resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
        
    # Read resume text from disk
    if not os.path.exists(resume.file_path):
        raise HTTPException(status_code=400, detail="Saved resume file was not found on server storage.")
        
    ext = os.path.splitext(resume.file_path)[1].lower()
    try:
        with open(resume.file_path, "rb") as f:
            file_bytes = f.read()
        if ext == ".pdf":
            text = extract_text_from_pdf(file_bytes)
        else:
            text = extract_text_from_docx(file_bytes)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to read resume file: {str(e)}")
        
    # Run matching service
    ai_results = AIService.match_job_description(text, payload.job_description)
    
    # Save match results
    new_match = JobMatch(
        user_id=current_user.id,
        resume_id=resume.id,
        job_title=payload.job_title or "Target Position",
        job_description=payload.job_description,
        match_score=ai_results.get("match_score", 50.0),
        matching_details=ai_results
    )
    
    db.add(new_match)
    db.commit()
    db.refresh(new_match)
    
    return new_match

@router.get("/history", response_model=List[JobMatchResponse])
def get_match_history(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(JobMatch).filter(JobMatch.user_id == current_user.id).order_by(JobMatch.created_at.desc()).all()
