import os
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..models import User, Resume
from ..schemas import ResumeResponse
from ..auth import get_current_user
from ..services.parser import extract_text_from_pdf, extract_text_from_docx, parse_resume_text
from ..services.ai_service import AIService

router = APIRouter(prefix="/resumes", tags=["Resumes"])

UPLOAD_DIR = "./uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/upload", response_model=ResumeResponse, status_code=status.HTTP_201_CREATED)
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    filename = file.filename
    if not filename:
        raise HTTPException(status_code=400, detail="Filename cannot be empty")
        
    ext = os.path.splitext(filename)[1].lower()
    if ext not in [".pdf", ".docx"]:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Please upload a PDF or DOCX file."
        )
        
    # Read file bytes
    file_bytes = await file.read()
    
    # Extract text
    if ext == ".pdf":
        try:
            text = extract_text_from_pdf(file_bytes)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to read PDF: {str(e)}")
    else:
        try:
            text = extract_text_from_docx(file_bytes)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to read DOCX: {str(e)}")
            
    if not text.strip():
        raise HTTPException(status_code=400, detail="Could not extract any text from the document.")
        
    # Save file on disk
    file_path = os.path.join(UPLOAD_DIR, f"{current_user.id}_{int(os.path.getctime(UPLOAD_DIR))}_{filename}")
    with open(file_path, "wb") as f:
        f.write(file_bytes)
        
    # Run Parser
    parsed_data = parse_resume_text(text)
    
    # Run AI Analyzer for ATS rating
    ai_results = AIService.analyze_resume_ats(text)
    
    # Create DB entry
    db_resume = Resume(
        user_id=current_user.id,
        filename=filename,
        file_path=file_path,
        parsed_data=parsed_data,
        ats_score=ai_results.get("ats_score", 70.0),
        feedback=ai_results.get("feedback", {}),
        role_scores=ai_results.get("role_scores", {})
    )
    
    db.add(db_resume)
    db.commit()
    db.refresh(db_resume)
    
    return db_resume

@router.get("", response_model=List[ResumeResponse])
def get_user_resumes(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(Resume).filter(Resume.user_id == current_user.id).order_by(Resume.created_at.desc()).all()

@router.get("/{resume_id}", response_model=ResumeResponse)
def get_resume(resume_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    return resume

@router.delete("/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_resume(resume_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
        
    # Delete local file if it exists
    if os.path.exists(resume.file_path):
        try:
            os.remove(resume.file_path)
        except Exception:
            pass
            
    db.delete(resume)
    db.commit()
    return
