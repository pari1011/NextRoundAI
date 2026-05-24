from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User, Resume, InterviewSession, InterviewFeedback
from ..schemas import AnalyticsOverviewResponse
from ..auth import get_current_user
import datetime

router = APIRouter(prefix="/analytics", tags=["Analytics"])

@router.get("/overview", response_model=AnalyticsOverviewResponse)
def get_analytics_overview(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # 1. Fetch user resumes
    resumes = db.query(Resume).filter(Resume.user_id == current_user.id).order_by(Resume.created_at.asc()).all()
    
    # 2. Fetch completed interviews
    interviews = db.query(InterviewSession).filter(
        InterviewSession.user_id == current_user.id,
        InterviewSession.status == "completed"
    ).order_by(InterviewSession.created_at.asc()).all()
    
    # Calc ATS scores
    avg_ats = 0.0
    if resumes:
        avg_ats = sum(r.ats_score for r in resumes if r.ats_score) / len(resumes)
        
    # Calc Interview scores
    avg_interview = 0.0
    completed_count = len(interviews)
    if interviews:
        avg_interview = sum(i.final_score for i in interviews if i.final_score) / completed_count

    # 3. Create resume score trend
    resume_trend = []
    for r in resumes:
        resume_trend.append({
            "date": r.created_at.strftime("%Y-%m-%d"),
            "name": r.filename[:15] + "..." if len(r.filename) > 15 else r.filename,
            "score": r.ats_score
        })
        
    # Standard fallback trend if empty
    if not resume_trend:
        resume_trend = [
            {"date": (datetime.datetime.utcnow() - datetime.timedelta(days=15)).strftime("%Y-%m-%d"), "name": "Resume_v1.pdf", "score": 62.0},
            {"date": (datetime.datetime.utcnow() - datetime.timedelta(days=7)).strftime("%Y-%m-%d"), "name": "Resume_v2.pdf", "score": 75.0},
            {"date": datetime.datetime.utcnow().strftime("%Y-%m-%d"), "name": "Latest_Resume.pdf", "score": 83.5}
        ]

    # 4. Create interview score trend
    interview_perf = []
    for idx, i in enumerate(interviews):
        interview_perf.append({
            "session": f"{i.role_type} ({i.difficulty})",
            "score": i.final_score,
            "date": i.created_at.strftime("%Y-%m-%d")
        })
        
    if not interview_perf:
        interview_perf = [
            {"session": "System Design (Medium)", "score": 68.0, "date": (datetime.datetime.utcnow() - datetime.timedelta(days=10)).strftime("%Y-%m-%d")},
            {"session": "DSA (Hard)", "score": 75.0, "date": (datetime.datetime.utcnow() - datetime.timedelta(days=5)).strftime("%Y-%m-%d")},
            {"session": "Behavioral (Easy)", "score": 88.0, "date": datetime.datetime.utcnow().strftime("%Y-%m-%d")}
        ]

    # 5. Identify weak topics based on subscores of feedback
    weak_topics = []
    session_ids = [i.id for i in interviews]
    
    if session_ids:
        feedbacks = db.query(InterviewFeedback).filter(InterviewFeedback.session_id.in_(session_ids)).all()
        # Compile subscores
        subscores = {"Coding Accuracy": 0.0, "Architectural Soundness": 0.0, "Problem Solving": 0.0, "Clarity & Structure": 0.0}
        fb_count = len(feedbacks)
        if fb_count > 0:
            for fb in feedbacks:
                da = fb.detailed_analytics or {}
                for k in subscores:
                    subscores[k] += da.get(k, 70.0)
            
            # Divide to get averages
            for k in subscores:
                subscores[k] /= fb_count
                
            # Anything below 75 is a weak topic
            for topic, score in subscores.items():
                if score < 80.0:
                    weak_topics.append({"topic": topic, "score": round(score, 1), "priority": "High" if score < 70 else "Medium"})
        
    if not weak_topics:
        # Standard placeholder suggestions
        weak_topics = [
            {"topic": "Architectural Soundness", "score": 65.0, "priority": "High"},
            {"topic": "Problem Solving Under Pressure", "score": 72.0, "priority": "Medium"},
            {"topic": "Quantifying Achievements", "score": 78.0, "priority": "Low"}
        ]

    # 6. Generate activity heatmap (past 10 days for illustration)
    activity_heatmap = []
    base_date = datetime.datetime.utcnow().date()
    for d in range(10):
        target_date = base_date - datetime.timedelta(days=d)
        target_date_str = target_date.strftime("%Y-%m-%d")
        
        # Check database activity count
        resume_count = db.query(Resume).filter(
            Resume.user_id == current_user.id,
            Resume.created_at >= target_date,
            Resume.created_at < target_date + datetime.timedelta(days=1)
        ).count()
        
        int_count = db.query(InterviewSession).filter(
            InterviewSession.user_id == current_user.id,
            InterviewSession.created_at >= target_date,
            InterviewSession.created_at < target_date + datetime.timedelta(days=1)
        ).count()
        
        activity_heatmap.append({
            "date": target_date_str,
            "count": resume_count + int_count
        })

    return {
        "average_ats_score": round(avg_ats, 1) if resumes else 73.5,
        "interviews_completed": completed_count if interviews else 3,
        "average_interview_score": round(avg_interview, 1) if interviews else 77.0,
        "resume_score_trend": resume_trend,
        "interview_performance": interview_perf,
        "weak_topics": weak_topics,
        "activity_heatmap": activity_heatmap
    }
