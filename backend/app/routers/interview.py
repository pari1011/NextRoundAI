import uuid
import json
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, status
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db, SessionLocal
from ..models import User, InterviewSession, InterviewMessage, InterviewFeedback
from ..schemas import InterviewSessionCreate, InterviewSessionResponse, InterviewFeedbackResponse, InterviewMessageResponse
from ..auth import get_current_user
from ..services.websocket_manager import manager
from ..services.ai_service import AIService

router = APIRouter(prefix="/interviews", tags=["Interviews"])

MAX_QUESTIONS = 5

@router.post("/sessions", response_model=InterviewSessionResponse, status_code=status.HTTP_201_CREATED)
def create_session(
    payload: InterviewSessionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    session_id = str(uuid.uuid4())
    new_session = InterviewSession(
        id=session_id,
        user_id=current_user.id,
        role_type=payload.role_type,
        difficulty=payload.difficulty,
        status="started"
    )
    db.add(new_session)
    db.commit()
    db.refresh(new_session)
    return new_session

@router.get("/sessions", response_model=List[InterviewSessionResponse])
def get_user_sessions(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(InterviewSession).filter(InterviewSession.user_id == current_user.id).order_by(InterviewSession.created_at.desc()).all()

@router.get("/sessions/{session_id}", response_model=InterviewSessionResponse)
def get_session(session_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    session = db.query(InterviewSession).filter(InterviewSession.id == session_id, InterviewSession.user_id == current_user.id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")
    return session

@router.get("/sessions/{session_id}/messages", response_model=List[InterviewMessageResponse])
def get_session_messages(session_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Verify ownership
    session = db.query(InterviewSession).filter(InterviewSession.id == session_id, InterviewSession.user_id == current_user.id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")
    return db.query(InterviewMessage).filter(InterviewMessage.session_id == session_id).order_by(InterviewMessage.timestamp.ascii() if hasattr(InterviewMessage.timestamp, 'ascii') else InterviewMessage.timestamp).all()

@router.get("/sessions/{session_id}/feedback", response_model=InterviewFeedbackResponse)
def get_session_feedback(session_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    session = db.query(InterviewSession).filter(InterviewSession.id == session_id, InterviewSession.user_id == current_user.id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")
    feedback = db.query(InterviewFeedback).filter(InterviewFeedback.session_id == session_id).first()
    if not feedback:
        raise HTTPException(status_code=404, detail="Feedback not compiled yet. Please complete the interview first.")
    return feedback

# WebSockets Endpoint
@router.websocket("/ws/{session_id}")
async def interview_websocket(websocket: WebSocket, session_id: str):
    db = SessionLocal()
    # Check session
    session = db.query(InterviewSession).filter(InterviewSession.id == session_id).first()
    if not session:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        db.close()
        return

    # Connect WebSocket
    await manager.connect(websocket, session_id)
    
    # Store latest code solution in-memory
    current_code = ""

    try:
        # Check if we need to send the first question
        existing_messages = db.query(InterviewMessage).filter(InterviewMessage.session_id == session_id).all()
        if not existing_messages:
            # Generate first question
            role = session.role_type
            difficulty = session.difficulty
            
            # Send typing indicator
            await manager.broadcast_to_session(session_id, {
                "event": "typing",
                "typing": True
            })
            
            # First question template
            intro = f"Hi! Welcome to your mock {role} interview ({difficulty} level). I'll be your interviewer. Let's start with: "
            first_q = AIService.generate_next_interview_question(role, difficulty, [])
            full_msg = intro + first_q
            
            new_msg = InterviewMessage(
                session_id=session_id,
                sender="ai",
                content=full_msg
            )
            db.add(new_msg)
            session.current_question_index = 1
            db.commit()
            
            # Send message and turn off typing
            await manager.broadcast_to_session(session_id, {
                "event": "message",
                "id": new_msg.id,
                "sender": "ai",
                "content": full_msg,
                "timestamp": str(new_msg.timestamp)
            })
            await manager.broadcast_to_session(session_id, {
                "event": "typing",
                "typing": False
            })

        while True:
            # Receive event from client
            data = await websocket.receive_text()
            event_data = json.loads(data)
            event_type = event_data.get("event")
            
            if event_type == "chat_message":
                # Candidate sent an answer
                content = event_data.get("content", "")
                
                # Save message
                user_msg = InterviewMessage(
                    session_id=session_id,
                    sender="user",
                    content=content,
                    code_solution=current_code
                )
                db.add(user_msg)
                db.commit()
                db.refresh(user_msg)
                
                # Echo message back to room
                await manager.broadcast_to_session(session_id, {
                    "event": "message",
                    "id": user_msg.id,
                    "sender": "user",
                    "content": content,
                    "code_solution": current_code,
                    "timestamp": str(user_msg.timestamp)
                })
                
                # Turn typing ON
                await manager.broadcast_to_session(session_id, {
                    "event": "typing",
                    "typing": True
                })
                
                # Retrieve question history for analysis
                all_messages = db.query(InterviewMessage).filter(InterviewMessage.session_id == session_id).order_by(InterviewMessage.id).all()
                msg_list_dict = [{"sender": m.sender, "content": m.content, "code_solution": m.code_solution} for m in all_messages]
                
                # Find last AI question
                last_ai_q = "Please introduce yourself."
                for m in reversed(all_messages[:-1]):
                    if m.sender == "ai":
                        last_ai_q = m.content
                        break
                
                # Evaluate last answer
                eval_metrics = AIService.evaluate_interview_answer(last_ai_q, content, current_code)
                user_msg.analysis = eval_metrics
                db.commit()
                
                # Count AI turns
                ai_turn_count = len([m for m in all_messages if m.sender == "ai"])
                
                if ai_turn_count < MAX_QUESTIONS:
                    # Generate next question
                    next_q = AIService.generate_next_interview_question(
                        session.role_type,
                        session.difficulty,
                        msg_list_dict,
                        current_code
                    )
                    
                    ai_msg = InterviewMessage(
                        session_id=session_id,
                        sender="ai",
                        content=next_q
                    )
                    db.add(ai_msg)
                    session.current_question_index = ai_turn_count + 1
                    db.commit()
                    db.refresh(ai_msg)
                    
                    # Send next question
                    await manager.broadcast_to_session(session_id, {
                        "event": "message",
                        "id": ai_msg.id,
                        "sender": "ai",
                        "content": next_q,
                        "timestamp": str(ai_msg.timestamp)
                    })
                    await manager.broadcast_to_session(session_id, {
                        "event": "typing",
                        "typing": False
                    })
                else:
                    # Limit reached - Wrap up & generate final summary feedback
                    await manager.broadcast_to_session(session_id, {
                        "event": "info",
                        "content": "Interview finished. Compiling evaluation dashboard..."
                    })
                    
                    final_feedback_data = AIService.generate_final_interview_feedback(
                        session.role_type,
                        session.difficulty,
                        msg_list_dict
                    )
                    
                    # Create Feedback row
                    new_feedback = InterviewFeedback(
                        session_id=session_id,
                        overall_score=final_feedback_data.get("overall_score", 70.0),
                        communication_score=final_feedback_data.get("communication_score", 70.0),
                        technical_score=final_feedback_data.get("technical_score", 70.0),
                        filler_word_count=final_feedback_data.get("filler_word_count", 0),
                        detailed_analytics=final_feedback_data.get("detailed_analytics", {}),
                        suggestions=final_feedback_data.get("suggestions", [])
                    )
                    db.add(new_feedback)
                    
                    # Update session status
                    session.status = "completed"
                    session.final_score = final_feedback_data.get("overall_score", 70.0)
                    db.commit()
                    
                    # Send completion event
                    await manager.broadcast_to_session(session_id, {
                        "event": "completed",
                        "feedback": {
                            "overall_score": new_feedback.overall_score,
                            "communication_score": new_feedback.communication_score,
                            "technical_score": new_feedback.technical_score,
                            "filler_word_count": new_feedback.filler_word_count,
                            "detailed_analytics": new_feedback.detailed_analytics,
                            "suggestions": new_feedback.suggestions
                        }
                    })
                    
            elif event_type == "editor_change":
                # User typing in editor, cache locally and sync with other sockets in session
                current_code = event_data.get("code", "")
                await manager.broadcast_to_session(session_id, {
                    "event": "editor_sync",
                    "code": current_code
                })
                
    except WebSocketDisconnect:
        manager.disconnect(websocket, session_id)
    except Exception as e:
        print(f"WebSocket Error: {e}")
        manager.disconnect(websocket, session_id)
    finally:
        db.close()
