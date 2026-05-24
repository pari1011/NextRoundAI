import sys
import os
import datetime

# Add app to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database import SessionLocal, Base, engine
from app.models import User, Resume, JobMatch, InterviewSession, InterviewMessage, InterviewFeedback
from app.auth import get_password_hash

def seed_database():
    db = SessionLocal()
    
    # 1. Create tables
    Base.metadata.create_all(bind=engine)
    print("Database tables ensured.")
    
    # 2. Check if candidate already exists
    candidate_email = "candidate@nextround.ai"
    existing_user = db.query(User).filter(User.email == candidate_email).first()
    if existing_user:
        print("Database already contains seeded data.")
        db.close()
        return

    # 3. Create Candidate
    hashed_pass = get_password_hash("CandidatePassword123!")
    candidate = User(
        email=candidate_email,
        hashed_password=hashed_pass,
        full_name="Alex Mercer",
        role="user",
        is_active=True
    )
    db.add(candidate)
    db.commit()
    db.refresh(candidate)
    print(f"Candidate created: {candidate.email} (Password: CandidatePassword123!)")

    # 4. Add mock resumes
    mock_resume = Resume(
        user_id=candidate.id,
        filename="Alex_Mercer_SDE_Resume.pdf",
        file_path="./uploads/seed_alex_sde.pdf",
        parsed_data={
            "email": "candidate@nextround.ai",
            "phone": "(555) 019-2834",
            "skills": ["Python", "Go", "React", "FastAPI", "PostgreSQL", "Docker", "Kubernetes", "Redis", "Git"],
            "education": ["BS in Computer Science, Stanford University (GPA 3.8)"],
            "experience": [
                "Software Engineer Intern at Stripe (May 2025 - August 2025)",
                "Full Stack Developer at Campus Ventures (September 2024 - April 2025)"
            ],
            "projects": [
                "Real-time Analytics Engine: Distributed messaging system with Kafka and Redis.",
                "E-Commerce Microservices Architecture: Fully decoupled backend using FastAPI and Docker."
            ]
        },
        ats_score=84.0,
        role_scores={
            "Software Engineer (SDE)": 88.0,
            "Machine Learning Engineer (ML)": 52.0,
            "Data Scientist": 60.0,
            "DevOps Engineer": 78.0,
            "Product Manager": 45.0
        },
        feedback={
            "structure": "Strong, clear formatting with readable sections. Logical chronology.",
            "grammar": "Outstanding technical phrasing. Used action-oriented verbs correctly.",
            "sections": {
                "education": "Excellent degree credentials. Consider adding honors details.",
                "experience": "Solid internship traces. Try detailing specific throughput scaling parameters.",
                "skills": "Well-balanced language matrix. Consider grouping by domain.",
                "projects": "Strong architectural challenges. Highlight deployment metrics."
            }
        },
        created_at=datetime.datetime.utcnow() - datetime.timedelta(days=5)
    )
    db.add(mock_resume)
    db.commit()
    db.refresh(mock_resume)
    print(f"Mock SDE Resume seeded with score {mock_resume.ats_score}%")

    # 5. Add Job Matching History
    match_data = JobMatch(
        user_id=candidate.id,
        resume_id=mock_resume.id,
        job_title="Backend Software Engineer",
        job_description="We are looking for a Software Engineer to work on scalable distributed APIs. Skills required: Python, Docker, PostgreSQL, Redis, REST APIs, and system optimization.",
        match_score=89.5,
        matching_details={
            "match_score": 89.5,
            "matching_keywords": ["Python", "PostgreSQL", "Docker", "Redis"],
            "missing_keywords": ["REST APIs", "System optimization"],
            "suggestions": [
                "Add bullet points detailing REST API design specifications.",
                "Quantify optimization successes in project write-ups."
            ]
        },
        created_at=datetime.datetime.utcnow() - datetime.timedelta(days=4)
    )
    db.add(match_data)
    db.commit()
    print("Mock Job Match history seeded.")

    # 6. Add Completed Mock Interviews and Feedback
    # System Design Completed Session
    sys_session = InterviewSession(
        id="sd-session-uuid-1",
        user_id=candidate.id,
        role_type="System Design",
        difficulty="Medium",
        status="completed",
        final_score=78.0,
        current_question_index=5,
        created_at=datetime.datetime.utcnow() - datetime.timedelta(days=3)
    )
    db.add(sys_session)
    db.commit()
    
    # System Design messages
    sd_msgs = [
        InterviewMessage(session_id=sys_session.id, sender="ai", content="Design a global real-time notifications framework handling 10M active connections. Where would you start?"),
        InterviewMessage(session_id=sys_session.id, sender="user", content="I would start by choosing an communication channel like WebSockets. To support high connection scalability, I'd deploy a Node/Go adapter layer backed by Redis Pub/Sub.", analysis={"score": 80.0, "communication": 85.0, "technical_depth": 78.0, "confidence": 80.0, "filler_words": 1, "feedback": "Good initial design outline."}),
        InterviewMessage(session_id=sys_session.id, sender="ai", content="Excellent choice. How would you persist notifications when a client is offline?"),
        InterviewMessage(session_id=sys_session.id, sender="user", content="Offline messages would be written to a write-optimized database like Cassandra or MongoDB, and queried upon user reconnect.", analysis={"score": 76.0, "communication": 80.0, "technical_depth": 78.0, "confidence": 75.0, "filler_words": 2, "feedback": "Sensible storage options."})
    ]
    db.add_all(sd_msgs)
    db.commit()

    sd_feedback = InterviewFeedback(
        session_id=sys_session.id,
        overall_score=78.0,
        communication_score=82.5,
        technical_score=75.0,
        filler_word_count=4,
        detailed_analytics={
            "Coding Accuracy": 70.0,
            "Architectural Soundness": 78.0,
            "Behavioral Competence": 80.0,
            "Problem Solving": 75.0,
            "Clarity & Structure": 85.0
        },
        suggestions=[
            "Specify message delivery guarantees (at least once vs exactly once) explicitly.",
            "Outline horizontal load-balancing configurations for the WebSocket gateways.",
            "Compare Redis caching policies when storing hot notification timelines."
        ]
    )
    db.add(sd_feedback)
    db.commit()
    print("Mock completed System Design interview session and feedback report seeded.")

    # DSA Completed Session
    dsa_session = InterviewSession(
        id="dsa-session-uuid-2",
        user_id=candidate.id,
        role_type="DSA",
        difficulty="Hard",
        status="completed",
        final_score=85.0,
        current_question_index=5,
        created_at=datetime.datetime.utcnow() - datetime.timedelta(days=1)
    )
    db.add(dsa_session)
    db.commit()

    dsa_msgs = [
        InterviewMessage(session_id=dsa_session.id, sender="ai", content="Write a function to search inside a rotated sorted array. Time complexity must be O(log n)."),
        InterviewMessage(session_id=dsa_session.id, sender="user", content="I will use modified binary search. In a rotated sorted array, at least one half of the array is always sorted. I can decide which half by comparing values.", code_solution="def search(nums, target):\n    left, right = 0, len(nums) - 1\n    while left <= right:\n        mid = (left + right) // 2\n        if nums[mid] == target: return mid\n        # left half is sorted\n        if nums[left] <= nums[mid]:\n            if nums[left] <= target < nums[mid]:\n                right = mid - 1\n            else:\n                left = mid + 1\n        # right half is sorted\n        else:\n            if nums[mid] < target <= nums[right]:\n                left = mid + 1\n            else:\n                right = mid - 1\n    return -1", analysis={"score": 88.0, "communication": 82.0, "technical_depth": 92.0, "confidence": 85.0, "filler_words": 1, "feedback": "Optimal solution, correct complexity."})
    ]
    db.add_all(dsa_msgs)
    db.commit()

    dsa_feedback = InterviewFeedback(
        session_id=dsa_session.id,
        overall_score=85.0,
        communication_score=80.0,
        technical_score=90.0,
        filler_word_count=2,
        detailed_analytics={
            "Coding Accuracy": 95.0,
            "Architectural Soundness": 80.0,
            "Behavioral Competence": 75.0,
            "Problem Solving": 90.0,
            "Clarity & Structure": 80.0
        },
        suggestions=[
            "Verbalize your edge case checks (empty inputs, target out of range) clearly before writing code.",
            "Explain index boundaries during calculations aloud to assist the interviewer's trace."
        ]
    )
    db.add(dsa_feedback)
    db.commit()
    print("Mock completed DSA interview session and feedback report seeded.")
    
    db.close()
    print("Database seeding completed successfully.")

if __name__ == "__main__":
    seed_database()
