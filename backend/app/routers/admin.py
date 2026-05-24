from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from ..database import get_db
from ..models import User, Resume, InterviewSession, RAGDocument
from ..auth import get_current_admin

router = APIRouter(prefix="/admin", tags=["Admin Panel"])

@router.get("/users", response_model=List[Dict[str, Any]])
def get_all_users(db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    users = db.query(User).all()
    user_list = []
    for u in users:
        resume_count = db.query(Resume).filter(Resume.user_id == u.id).count()
        interview_count = db.query(InterviewSession).filter(
            InterviewSession.user_id == u.id,
            InterviewSession.status == "completed"
        ).count()
        user_list.append({
            "id": u.id,
            "email": u.email,
            "full_name": u.full_name,
            "role": u.role,
            "is_active": u.is_active,
            "resumes_uploaded": resume_count,
            "interviews_completed": interview_count,
            "created_at": u.created_at
        })
    return user_list

@router.get("/interviews", response_model=List[Dict[str, Any]])
def get_all_interviews(db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    sessions = db.query(InterviewSession).all()
    session_list = []
    for s in sessions:
        user = db.query(User).filter(User.id == s.user_id).first()
        session_list.append({
            "id": s.id,
            "user_email": user.email if user else "Deleted User",
            "role_type": s.role_type,
            "difficulty": s.difficulty,
            "status": s.status,
            "final_score": s.final_score,
            "created_at": s.created_at
        })
    return session_list

@router.get("/stats")
def get_global_stats(db: Session = Depends(get_db), admin: User = Depends(get_current_admin)):
    total_users = db.query(User).count()
    total_resumes = db.query(Resume).count()
    total_interviews = db.query(InterviewSession).count()
    total_docs = db.query(RAGDocument).count()
    
    # Calculate averages
    resumes_with_score = db.query(Resume).filter(Resume.ats_score != None).all()
    avg_ats = sum(r.ats_score for r in resumes_with_score) / len(resumes_with_score) if resumes_with_score else 0.0
    
    interviews_completed = db.query(InterviewSession).filter(InterviewSession.status == "completed").all()
    avg_interview = sum(i.final_score for i in interviews_completed) / len(interviews_completed) if interviews_completed else 0.0
    
    return {
        "total_users": total_users,
        "total_resumes": total_resumes,
        "total_interviews": total_interviews,
        "total_rag_documents": total_docs,
        "average_ats_score": round(avg_ats, 1),
        "average_interview_score": round(avg_interview, 1)
    }
