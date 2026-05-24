from pydantic import BaseModel, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime

# --- AUTH SCHEMAS ---
class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    role: str
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    email: str
    full_name: Optional[str] = None

class TokenData(BaseModel):
    email: Optional[str] = None

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class OAuthRequest(BaseModel):
    token: str

# --- RESUME SCHEMAS ---
class ResumeResponse(BaseModel):
    id: int
    filename: str
    ats_score: Optional[float] = None
    parsed_data: Optional[Dict[str, Any]] = None
    feedback: Optional[Dict[str, Any]] = None
    role_scores: Optional[Dict[str, Any]] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

# --- JOB MATCH SCHEMAS ---
class JobMatchRequest(BaseModel):
    resume_id: int
    job_description: str
    job_title: Optional[str] = None

class JobMatchResponse(BaseModel):
    id: int
    resume_id: int
    job_title: Optional[str] = None
    match_score: float
    matching_details: Dict[str, Any]
    created_at: datetime
    
    class Config:
        from_attributes = True

# --- INTERVIEW SCHEMAS ---
class InterviewSessionCreate(BaseModel):
    role_type: str  # HR, Technical, Behavioral, DSA, System Design
    difficulty: str  # Easy, Medium, Hard

class InterviewSessionResponse(BaseModel):
    id: str
    role_type: str
    difficulty: str
    status: str
    final_score: Optional[float] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

class InterviewMessageResponse(BaseModel):
    id: int
    session_id: str
    sender: str
    content: str
    code_solution: Optional[str] = None
    analysis: Optional[Dict[str, Any]] = None
    timestamp: datetime
    
    class Config:
        from_attributes = True

class InterviewFeedbackResponse(BaseModel):
    session_id: str
    overall_score: float
    communication_score: float
    technical_score: float
    filler_word_count: int
    detailed_analytics: Dict[str, Any]
    suggestions: List[str]
    created_at: datetime
    
    class Config:
        from_attributes = True

# --- RAG SCHEMAS ---
class RAGQueryRequest(BaseModel):
    query: str

class RAGQueryResponse(BaseModel):
    answer: str
    sources: List[Dict[str, Any]]

# --- ANALYTICS SCHEMAS ---
class AnalyticsOverviewResponse(BaseModel):
    average_ats_score: float
    interviews_completed: int
    average_interview_score: float
    resume_score_trend: List[Dict[str, Any]]
    interview_performance: List[Dict[str, Any]]
    weak_topics: List[Dict[str, Any]]
    activity_heatmap: List[Dict[str, Any]]
