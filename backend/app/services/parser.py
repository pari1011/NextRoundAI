import re
import io
from pypdf import PdfReader
from docx import Document
from typing import Dict, Any, List

# Core skill list for standard classifications
TECH_SKILLS = [
    "python", "javascript", "typescript", "java", "c\\+\\+", "c#", "go", "rust", "ruby", "php", "sql", "nosql",
    "react", "next.js", "vue", "angular", "node.js", "express", "fastapi", "django", "flask", "spring boot",
    "aws", "azure", "gcp", "docker", "kubernetes", "terraform", "ci/cd", "git",
    "pytorch", "tensorflow", "scikit-learn", "numpy", "pandas", "machine learning", "deep learning", "nlp", "llm", "langchain",
    "html", "css", "tailwind", "redux", "graphql", "mongodb", "postgresql", "mysql", "redis", "elasticsearch"
]

def extract_text_from_pdf(file_bytes: bytes) -> str:
    pdf_file = io.BytesIO(file_bytes)
    reader = PdfReader(pdf_file)
    text = ""
    for page in reader.pages:
        page_text = page.extract_text()
        if page_text:
            text += page_text + "\n"
    return text

def extract_text_from_docx(file_bytes: bytes) -> str:
    docx_file = io.BytesIO(file_bytes)
    doc = Document(docx_file)
    text = ""
    for para in doc.paragraphs:
        text += para.text + "\n"
    return text

def parse_resume_text(text: str) -> Dict[str, Any]:
    # Normalize text for searches
    normalized_text = text.lower()
    
    # 1. Extract contact details (email, phone)
    email_match = re.search(r'[\w\.-]+@[\w\.-]+\.\w+', text)
    email = email_match.group(0) if email_match else None
    
    phone_match = re.search(r'\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}', text)
    phone = phone_match.group(0) if phone_match else None
    
    # 2. Extract Skills
    skills = []
    for skill in TECH_SKILLS:
        if re.search(r'\b' + skill + r'\b', normalized_text):
            # Format nicely
            formatted = skill.replace("\\+", "+").title()
            # Special formatting cases
            if formatted == "Next.Js": formatted = "Next.js"
            if formatted == "Ci/Cd": formatted = "CI/CD"
            if formatted == "Aws": formatted = "AWS"
            if formatted == "Gcp": formatted = "GCP"
            if formatted == "Nlp": formatted = "NLP"
            if formatted == "Llm": formatted = "LLM"
            skills.append(formatted)
            
    # 3. Extract Education (heuristics)
    education = []
    edu_keywords = ["university", "college", "institute", "bachelor", "master", "phd", "b.s", "m.s", "b.tech", "m.tech", "degree"]
    lines = text.split("\n")
    for line in lines:
        if any(keyword in line.lower() for keyword in edu_keywords):
            cleaned = line.strip()
            if len(cleaned) > 5 and len(cleaned) < 150:
                education.append(cleaned)
                
    # Limit education items to top 3
    education = education[:3]

    # 4. Extract Experience & Projects headings (heuristics for overview)
    experience = []
    projects = []
    
    current_section = None
    for line in lines:
        line_clean = line.strip()
        if not line_clean:
            continue
        
        # Check section boundaries
        line_lower = line_clean.lower()
        if any(h in line_lower for h in ["experience", "work history", "employment", "professional history"]):
            current_section = "experience"
            continue
        elif any(h in line_lower for h in ["projects", "personal projects", "academic projects"]):
            current_section = "projects"
            continue
        elif any(h in line_lower for h in ["education", "academic background", "qualifications"]):
            current_section = "education"
            continue
        elif any(h in line_lower for h in ["skills", "technical skills", "technologies"]):
            current_section = "skills"
            continue
            
        # Collect items under sections
        if current_section == "experience" and len(experience) < 5:
            # Bullet point or job title line
            if len(line_clean) > 15:
                experience.append(line_clean)
        elif current_section == "projects" and len(projects) < 5:
            if len(line_clean) > 15:
                projects.append(line_clean)
                
    return {
        "email": email,
        "phone": phone,
        "skills": list(set(skills)),
        "education": education,
        "experience": experience,
        "projects": projects
    }
