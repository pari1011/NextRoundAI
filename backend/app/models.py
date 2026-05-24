from sqlalchemy import Column, Integer, String, Text, Float, DateTime, ForeignKey, JSON, Boolean
from sqlalchemy.orm import relationship
import datetime
from .database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=True)
    full_name = Column(String, nullable=True)
    role = Column(String, default="user")  # admin, user
    google_id = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    resumes = relationship("Resume", back_populates="user", cascade="all, delete-orphan")
    job_matches = relationship("JobMatch", back_populates="user", cascade="all, delete-orphan")
    interviews = relationship("InterviewSession", back_populates="user", cascade="all, delete-orphan")
    rag_documents = relationship("RAGDocument", back_populates="user", cascade="all, delete-orphan")

class Resume(Base):
    __tablename__ = "resumes"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    filename = Column(String, nullable=False)
    file_path = Column(String, nullable=False)
    parsed_data = Column(JSON, nullable=True)  # skills, experience, education, projects
    ats_score = Column(Float, nullable=True)
    feedback = Column(JSON, nullable=True)  # structure, grammar, sections feedback
    role_scores = Column(JSON, nullable=True)  # scores for SDE, ML, etc.
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    user = relationship("User", back_populates="resumes")
    job_matches = relationship("JobMatch", back_populates="resume", cascade="all, delete-orphan")

class JobMatch(Base):
    __tablename__ = "job_matches"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    resume_id = Column(Integer, ForeignKey("resumes.id"), nullable=False)
    job_title = Column(String, nullable=True)
    job_description = Column(Text, nullable=False)
    match_score = Column(Float, nullable=True)
    matching_details = Column(JSON, nullable=True)  # missing keywords, improvements
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    user = relationship("User", back_populates="job_matches")
    resume = relationship("Resume", back_populates="job_matches")

class InterviewSession(Base):
    __tablename__ = "interview_sessions"
    
    id = Column(String, primary_key=True, index=True)  # UUID or custom string
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    role_type = Column(String, nullable=False)  # HR, Technical, Behavioral, DSA, System Design
    difficulty = Column(String, default="Medium")  # Easy, Medium, Hard
    status = Column(String, default="started")  # started, ongoing, completed
    final_score = Column(Float, nullable=True)
    current_question_index = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    user = relationship("User", back_populates="interviews")
    messages = relationship("InterviewMessage", back_populates="session", cascade="all, delete-orphan")
    feedback = relationship("InterviewFeedback", back_populates="session", uselist=False, cascade="all, delete-orphan")

class InterviewMessage(Base):
    __tablename__ = "interview_messages"
    
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String, ForeignKey("interview_sessions.id"), nullable=False)
    sender = Column(String, nullable=False)  # ai, user
    content = Column(Text, nullable=False)
    analysis = Column(JSON, nullable=True)  # technical depth, communication, filler words, etc.
    code_solution = Column(Text, nullable=True)  # code typed by user (if coding session)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    
    session = relationship("InterviewSession", back_populates="messages")

class InterviewFeedback(Base):
    __tablename__ = "interview_feedbacks"
    
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String, ForeignKey("interview_sessions.id"), nullable=False)
    overall_score = Column(Float, nullable=False)
    communication_score = Column(Float, nullable=False)
    technical_score = Column(Float, nullable=False)
    filler_word_count = Column(Integer, default=0)
    detailed_analytics = Column(JSON, nullable=True)  # graphable sub-scores
    suggestions = Column(JSON, nullable=True)  # areas of improvement list
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    session = relationship("InterviewSession", back_populates="feedback")

class RAGDocument(Base):
    __tablename__ = "rag_documents"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    filename = Column(String, nullable=False)
    collection_name = Column(String, nullable=False)  # name of ChromaDB collection
    doc_metadata = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    user = relationship("User", back_populates="rag_documents")
