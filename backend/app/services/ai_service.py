import json
import re
from typing import Dict, Any, List, Optional
from ..config import settings

# Attempt to configure Gemini or OpenAI
gemini_available = False
if settings.GEMINI_API_KEY:
    try:
        import google.generativeai as genai
        genai.configure(api_key=settings.GEMINI_API_KEY)
        gemini_available = True
    except Exception as e:
        print(f"Error configuring Gemini: {e}")

openai_available = False
if settings.OPENAI_API_KEY:
    try:
        from openai import OpenAI
        openai_client = OpenAI(api_key=settings.OPENAI_API_KEY)
        openai_available = True
    except Exception as e:
        print(f"Error configuring OpenAI: {e}")

class AIService:
    @staticmethod
    def _call_llm(prompt: str, system_instruction: Optional[str] = None) -> str:
        """Helper to invoke the configured AI API (Gemini preferred, then OpenAI, with heuristic fallback)"""
        if gemini_available:
            try:
                model_name = "gemini-1.5-flash"
                if system_instruction:
                    model = genai.GenerativeModel(
                        model_name=model_name,
                        system_instruction=system_instruction
                    )
                else:
                    model = genai.GenerativeModel(model_name=model_name)
                
                response = model.generate_content(prompt)
                return response.text
            except Exception as e:
                print(f"Gemini API execution error: {e}. Falling back...")
                
        if openai_available:
            try:
                messages = []
                if system_instruction:
                    messages.append({"role": "system", "content": system_instruction})
                messages.append({"role": "user", "content": prompt})
                
                response = openai_client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=messages,
                    temperature=0.7
                )
                return response.choices[0].message.content or ""
            except Exception as e:
                print(f"OpenAI API execution error: {e}. Falling back...")
                
        # If no AI keys are present or all APIs failed, run standard heuristic fallback
        return ""

    @classmethod
    def analyze_resume_ats(cls, resume_text: str) -> Dict[str, Any]:
        prompt = f"""
        Analyze the following resume and return a JSON object with ATS scores, feedback, role-specific scores (SDE, ML, Data Science, DevOps, Product Manager), grammar/formatting analysis, and keyword optimizations.
        
        Resume text:
        {resume_text[:4000]}
        
        Return ONLY a raw JSON format (no markdown code blocks, just raw JSON text) matching the schema:
        {{
            "ats_score": 75.5,
            "role_scores": {{
                "Software Engineer (SDE)": 80.0,
                "Machine Learning Engineer (ML)": 45.0,
                "Data Scientist": 50.0,
                "DevOps Engineer": 60.0,
                "Product Manager": 35.0
            }},
            "feedback": {{
                "structure": "Brief feedback about organization",
                "grammar": "Formatting or grammatical checks summary",
                "sections": {{
                    "education": "Feedback on education section",
                    "experience": "Feedback on experience section",
                    "skills": "Feedback on skills section",
                    "projects": "Feedback on projects section"
                }}
            }},
            "keyword_optimization": [
                {{"keyword": "CI/CD", "importance": "High", "reason": "Missing automation tools"}},
                {{"keyword": "System Design", "importance": "Medium", "reason": "Mention engineering design principles"}}
            ]
        }}
        """
        
        system_instruction = "You are an expert ATS (Applicant Tracking System) parser and professional technical recruiter."
        llm_response = cls._call_llm(prompt, system_instruction)
        
        if llm_response:
            try:
                # Clean markdown wrapper if exists
                cleaned = re.sub(r"```json\s*", "", llm_response)
                cleaned = re.sub(r"\s*```", "", cleaned).strip()
                return json.loads(cleaned)
            except Exception as e:
                print(f"Failed to parse LLM JSON: {e}")
                
        # Heuristic/Mock fallback
        # Calculate some pseudo-scores based on keyword count
        words = resume_text.lower().split()
        word_count = len(words)
        score = min(max(int(word_count / 10), 30), 92) # basic heuristic score
        
        # Calculate role scores dynamically
        sde_score = 70.0 + (5.0 if "react" in resume_text.lower() else 0.0) + (5.0 if "python" in resume_text.lower() else 0.0)
        ml_score = 40.0 + (25.0 if "pytorch" in resume_text.lower() or "tensorflow" in resume_text.lower() or "machine learning" in resume_text.lower() else 0.0)
        ds_score = 45.0 + (20.0 if "pandas" in resume_text.lower() or "sql" in resume_text.lower() else 0.0)
        devops_score = 50.0 + (20.0 if "docker" in resume_text.lower() or "kubernetes" in resume_text.lower() or "aws" in resume_text.lower() else 0.0)
        pm_score = 40.0 + (20.0 if "agile" in resume_text.lower() or "product" in resume_text.lower() or "scrum" in resume_text.lower() else 0.0)

        return {
            "ats_score": float(score),
            "role_scores": {
                "Software Engineer (SDE)": min(sde_score, 100.0),
                "Machine Learning Engineer (ML)": min(ml_score, 100.0),
                "Data Scientist": min(ds_score, 100.0),
                "DevOps Engineer": min(devops_score, 100.0),
                "Product Manager": min(pm_score, 100.0)
            },
            "feedback": {
                "structure": "The layout is clean and generally parsable. Ensure consistent date formatting across all sections.",
                "grammar": "No major spelling errors found, but try using stronger action verbs (e.g., 'Spearheaded', 'Optimized') instead of passive ones.",
                "sections": {
                    "education": "Listed clearly. Consider adding relevant coursework if it matches the targeting role.",
                    "experience": "Solid work history. Try quantifying your achievements (e.g., 'improved performance by 25%').",
                    "skills": "Well organized. Group your skills into categories like Languages, Frameworks, and Tools for readability.",
                    "projects": "Strong project list, but highlight the impact and the specific technologies utilized in each project."
                }
            },
            "keyword_optimization": [
                {"keyword": "Docker & Kubernetes", "importance": "High", "reason": "Crucial for modern cloud deployment and containerization roles."},
                {"keyword": "CI/CD pipelines", "importance": "Medium", "reason": "Frequently requested for agile and automated testing environments."},
                {"keyword": "REST API Design", "importance": "High", "reason": "Standard for backend communication architectures."}
            ]
        }

    @classmethod
    def match_job_description(cls, resume_text: str, job_description: str) -> Dict[str, Any]:
        prompt = f"""
        Compare the resume text with the job description and compute a semantic similarity match score (%), extract missing keywords, and suggest improvements.
        
        Resume text:
        {resume_text[:3000]}
        
        Job Description:
        {job_description[:3000]}
        
        Return ONLY a raw JSON format matching the schema:
        {{
            "match_score": 82.5,
            "matching_keywords": ["Python", "SQL", "React"],
            "missing_keywords": ["Docker", "Kubernetes", "AWS"],
            "suggestions": [
                "Incorporate your experience building containerized applications using Docker.",
                "Mention cloud experiences specifically with AWS services like EC2 or S3."
            ]
        }}
        """
        
        system_instruction = "You are a professional technical recruiter matching resumes to specific job postings."
        llm_response = cls._call_llm(prompt, system_instruction)
        
        if llm_response:
            try:
                cleaned = re.sub(r"```json\s*", "", llm_response)
                cleaned = re.sub(r"\s*```", "", cleaned).strip()
                return json.loads(cleaned)
            except Exception as e:
                print(f"Failed to parse Match JSON: {e}")
                
        # Heuristic fallback
        resume_words = set(re.findall(r'\w+', resume_text.lower()))
        job_words = set(re.findall(r'\w+', job_description.lower()))
        
        common_keywords = ["python", "javascript", "react", "node", "docker", "kubernetes", "aws", "sql", "postgresql", "fastapi", "django", "typescript", "git", "ci/cd", "agile", "css", "html"]
        matching = [kw.capitalize() for kw in common_keywords if kw in resume_words and kw in job_words]
        missing = [kw.capitalize() for kw in common_keywords if kw in job_words and kw not in resume_words]
        
        # calculate simple Jaccard-like or token match score
        job_comm_words = [w for w in job_words if len(w) > 3]
        matching_count = sum(1 for w in job_comm_words if w in resume_words)
        score = int((matching_count / len(job_comm_words)) * 100) if job_comm_words else 50
        score = min(max(score, 25), 95)
        
        return {
            "match_score": float(score),
            "matching_keywords": matching[:10],
            "missing_keywords": missing[:10] if missing else ["Cloud Deployment", "Microservices"],
            "suggestions": [
                f"Try including keywords like {', '.join(missing[:3])} which appear in the job description but are absent in your resume.",
                "Detail your experiences using quantitative metrics (e.g., 'reduced API latency by 30%') to appeal to this hiring manager.",
                "Update your professional summary to reflect the specific engineering challenges listed in this job post."
            ]
        }

    @classmethod
    def generate_next_interview_question(cls, role_type: str, difficulty: str, messages: List[Dict[str, Any]], code_solution: Optional[str] = None) -> str:
        # Build conversational history for context
        history = ""
        for m in messages:
            sender_label = "Interviewer (AI)" if m.get("sender") == "ai" else "Candidate"
            history += f"{sender_label}: {m.get('content')}\n"
            if m.get("code_solution"):
                history += f"[Candidate Code]:\n{m.get('code_solution')}\n"
        
        prompt = f"""
        You are conducting a live interactive {role_type} mock interview at {difficulty} difficulty level.
        Review the interview history so far and generate the NEXT single question or follow-up.
        
        Rules:
        1. Adapt to the candidate's last answers. If they were vague, ask a challenging follow-up question.
        2. If this is a Technical, System Design, or DSA interview, ask the user to write code or outline components.
        3. Do NOT provide the answer. Ask only one question at a time.
        4. Maintain a professional, polite, yet rigorous tone.
        
        Interview History:
        {history}
        
        Next interviewer response:
        """
        
        system_instruction = f"You are a professional technical interviewer conducting a mock {role_type} interview."
        llm_response = cls._call_llm(prompt, system_instruction)
        
        if llm_response:
            return llm_response.strip()
            
        # Heuristic fallback
        question_index = len([m for m in messages if m.get("sender") == "ai"])
        
        # A list of progressive questions based on role type
        questions_map = {
            "Technical": [
                "Could you explain the difference between a process and a thread, and how concurrency is managed in your preferred programming language?",
                "What is a memory leak, and how do you profile and detect memory leaks in a running production service?",
                "Can you discuss the pros and cons of using WebSockets versus polling, particularly in terms of server resource usage?",
                "How would you optimize a database query that is running slowly because of a large table join?",
                "Explain the concept of database indexing. When does it help, and when does it degrade performance?"
            ],
            "DSA": [
                "Let's write a function. Given an array of integers, find the length of the longest consecutive elements sequence in O(n) time.",
                "Could you walk me through the code of your solution and state the time and space complexity?",
                "Excellent. How would your code handle negative numbers, duplicates, or massive inputs that exceed RAM size?",
                "What data structure would you use to implement a LRU (Least Recently Used) cache, and why?",
                "Can you write a thread-safe implementation of that cache?"
            ],
            "System Design": [
                "Let's design a real-time notification service (like for rides or chats) that handles millions of active users daily.",
                "How would you handle push notifications if a user goes offline? What message broker (e.g. RabbitMQ, Kafka) would you choose and why?",
                "How do you ensure notifications are delivered 'at least once'? How would you design for deduplication?",
                "What database structure would you use to store notification histories, and how would you shard it?",
                "Explain how you would monitor the health of this system and load balance incoming requests."
            ],
            "Behavioral": [
                "Tell me about a time you had a technical disagreement with a team member. How did you handle it and what was the outcome?",
                "Can you describe a situation where you had to work with tight deadlines and incomplete requirements?",
                "Describe a project you worked on that failed. What did you learn and how did you apply that to future projects?",
                "How do you manage feedback from stakeholders who are non-technical?",
                "Tell me about a time you took initiative to fix a complex, legacy bug without being asked."
            ],
            "HR": [
                "Why are you interested in joining NextRound AI, and what value do you think you can bring to our product engineering team?",
                "Where do you see yourself in five years, both technically and professionally?",
                "What is your expected salary, and what are your key criteria for choosing your next role?",
                "How do you maintain a healthy work-life balance while working in a high-growth startup environment?",
                "Do you have any questions for us regarding the culture or technical growth path?"
            ]
        }
        
        role_questions = questions_map.get(role_type, questions_map["Technical"])
        idx = min(question_index, len(role_questions) - 1)
        return role_questions[idx]

    @classmethod
    def evaluate_interview_answer(cls, question: str, answer: str, code_solution: Optional[str] = None) -> Dict[str, Any]:
        prompt = f"""
        Evaluate the candidate's answer to the given question. Count filler words, judge communication quality, analyze technical depth, and rate confidence.
        
        Question:
        {question}
        
        Candidate's Answer:
        {answer}
        
        Candidate's Code (if any):
        {code_solution or 'None'}
        
        Return ONLY a raw JSON matching the schema:
        {{
            "score": 85.0,
            "communication": 90.0,
            "technical_depth": 80.0,
            "confidence": 85.0,
            "filler_words": 2,
            "feedback": "Specific constructive feedback about the response."
        }}
        """
        
        system_instruction = "You are an analytical assistant assessing candidate performance metrics during an interview."
        llm_response = cls._call_llm(prompt, system_instruction)
        
        if llm_response:
            try:
                cleaned = re.sub(r"```json\s*", "", llm_response)
                cleaned = re.sub(r"\s*```", "", cleaned).strip()
                return json.loads(cleaned)
            except Exception as e:
                print(f"Failed to parse evaluation JSON: {e}")
                
        # Heuristic fallback
        # Count filler words
        fillers = ["um", "uh", "like", "basically", "you know", "actually", "sort of"]
        filler_count = 0
        answer_lower = answer.lower()
        for f in fillers:
            filler_count += len(re.findall(r'\b' + f + r'\b', answer_lower))
            
        words = answer.split()
        word_count = len(words)
        
        # Calculate technical depth score based on length and typical tech terms
        tech_terms = ["use", "database", "design", "concurrency", "optimize", "cache", "index", "complexity", "tradeoff", "scale"]
        term_matches = sum(1 for t in tech_terms if t in answer_lower)
        
        tech_score = 50.0 + min(term_matches * 8.0, 45.0)
        comm_score = max(95.0 - (filler_count * 5.0), 40.0)
        conf_score = 60.0 + min(word_count / 3.0, 35.0)
        if filler_count > 3:
            conf_score -= 10.0
            
        overall = (tech_score + comm_score + conf_score) / 3
        
        feedback = "Good start! "
        if filler_count > 2:
            feedback += f"Try to avoid repeating filler words like 'like' or 'you know'. "
        if word_count < 20:
            feedback += "The answer was a bit short. Try expanding on your reasoning and explaining your architectural choices."
        else:
            feedback += "You structured the response nicely and showed logical progression."
            
        return {
            "score": round(overall, 1),
            "communication": round(comm_score, 1),
            "technical_depth": round(tech_score, 1),
            "confidence": round(conf_score, 1),
            "filler_words": filler_count,
            "feedback": feedback
        }

    @classmethod
    def generate_final_interview_feedback(cls, role_type: str, difficulty: str, messages: List[Dict[str, Any]]) -> Dict[str, Any]:
        # Aggregate feedback based on history
        history = ""
        for m in messages:
            sender_label = "Interviewer (AI)" if m.get("sender") == "ai" else "Candidate"
            history += f"{sender_label}: {m.get('content')}\n"
            if m.get("analysis"):
                history += f"[Metrics]: {json.dumps(m.get('analysis'))}\n"
        
        prompt = f"""
        Provide a detailed final interview feedback and review report for a mock {role_type} interview ({difficulty}).
        Compile the results into scores and constructive suggestions.
        
        Interview history:
        {history}
        
        Return ONLY a raw JSON matching the schema:
        {{
            "overall_score": 78.5,
            "communication_score": 82.0,
            "technical_score": 75.0,
            "filler_word_count": 12,
            "detailed_analytics": {{
                "Coding Accuracy": 80.0,
                "Architectural Soundness": 70.0,
                "Behavioral Competence": 85.0,
                "Problem Solving": 75.0,
                "Clarity & Structure": 80.0
            }},
            "suggestions": [
                "Slow down your speaking speed to reduce filler words.",
                "Detail your choice of message broker in the system design component.",
                "Remember to discuss edge cases before leaping into coding answers."
            ]
        }}
        """
        
        system_instruction = "You are a professional talent acquisition auditor compiling interview metrics."
        llm_response = cls._call_llm(prompt, system_instruction)
        
        if llm_response:
            try:
                cleaned = re.sub(r"```json\s*", "", llm_response)
                cleaned = re.sub(r"\s*```", "", cleaned).strip()
                return json.loads(cleaned)
            except Exception as e:
                print(f"Failed to parse final feedback JSON: {e}")
                
        # Heuristic fallback
        filler_sum = 0
        comm_sum = 0.0
        tech_sum = 0.0
        overall_sum = 0.0
        count = 0
        
        for m in messages:
            analysis = m.get("analysis")
            if analysis:
                filler_sum += analysis.get("filler_words", 0)
                comm_sum += analysis.get("communication", 70.0)
                tech_sum += analysis.get("technical_depth", 70.0)
                overall_sum += analysis.get("score", 70.0)
                count += 1
                
        if count > 0:
            avg_comm = comm_sum / count
            avg_tech = tech_sum / count
            avg_overall = overall_sum / count
        else:
            avg_comm = 75.0
            avg_tech = 70.0
            avg_overall = 72.5
            
        return {
            "overall_score": round(avg_overall, 1),
            "communication_score": round(avg_comm, 1),
            "technical_score": round(avg_tech, 1),
            "filler_word_count": filler_sum,
            "detailed_analytics": {
                "Coding Accuracy": round(avg_tech + 2, 1),
                "Architectural Soundness": round(avg_tech - 3, 1),
                "Behavioral Competence": round(avg_comm + 4, 1),
                "Problem Solving": round(avg_overall, 1),
                "Clarity & Structure": round(avg_comm - 2, 1)
            },
            "suggestions": [
                "Practice structural answering models like STAR (Situation, Task, Action, Result) for behavioral prompts.",
                "In technical questions, describe your design choices explicitly before typing out code files.",
                "Minimize filler usage by pausing slightly before switching to a new topic."
            ]
        }
