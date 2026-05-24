# NextRound AI

NextRound AI is a production-grade, AI-powered interview and resume intelligence platform. It helps candidates analyze resumes for ATS compatibility, match their experience against job descriptions semantically, practice coding inside a real-time WebSocket mock interview room, get dynamic evaluation metrics, and query customized background materials using a RAG Knowledge Assistant.

---

## 🚀 Tech Stack

*   **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
*   **Backend**: FastAPI (Python) + WebSockets
*   **Databases**: PostgreSQL (Relational) + ChromaDB (Vector Store)
*   **Cache/Queue**: Redis
*   **AI Integration**: LangChain + Gemini / OpenAI APIs
*   **Orchestration**: Docker & Docker Compose

---

## 📁 Repository Structure

```
NextRoundAI/
├── backend/
│   ├── app/
│   │   ├── config.py           # Settings loader via pydantic-settings
│   │   ├── database.py         # SQLAlchemy engine setup (SQLite fallback)
│   │   ├── models.py           # SQLAlchemy tables schema
│   │   ├── schemas.py          # Pydantic schema declarations
│   │   ├── auth.py             # Security dependencies and JWT configs
│   │   ├── main.py             # FastAPI App declarations
│   │   ├── routers/            # API endpoints grouped by feature
│   │   └── services/           # PDF parsers, AI wrappers, RAG vectors
│   ├── requirements.txt        # Backend dependencies
│   ├── seed_db.py              # Telemetry & candidate seeding script
│   └── Dockerfile              # Backend compilation container
├── frontend/
│   ├── src/
│   │   ├── app/                # Next.js App Router (Layouts, Login, Dashboard)
│   │   ├── components/         # Shared items (Sidebar, Navbar)
│   │   └── lib/                # API fetch helpers
│   ├── package.json            # Node package configurations
│   └── Dockerfile              # Frontend distribution container
├── docker-compose.yml          # Container orchestration schema
├── .env.example                # Config templates
└── README.md                   # Setup documentation
```

---

## 🛠️ Local Startup (Without Docker)

You can run NextRound AI directly on your local system:

### 1. Configure Environment
Rename `.env.example` to `.env` and configure your API keys:
```bash
cp .env.example .env
```
*NextRound AI features smart heuristic fallbacks and mock templates. If no API keys are supplied, the platform remains fully functional for demonstration purposes.*

### 2. Startup Backend
Ensure you have Python 3.10+ installed:
```bash
# Navigate to backend
cd backend

# Create virtual environment
python -m venv venv
# Activate virtual environment (Windows)
.\venv\Scripts\activate

# Install requirements
pip install -r requirements.txt

# Run database seeder (seeds a default candidate with mock records)
python seed_db.py

# Start FastAPI server
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### 3. Startup Frontend
Ensure you have Node.js v20+ installed:
```bash
# Navigate to frontend
cd ../frontend

# Install dependencies
npm install

# Run dev server
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🐳 Docker Deployment (Production-Ready)

To spin up the entire cluster (PostgreSQL, Redis, FastAPI backend, Next.js frontend):

```bash
# Make sure Docker is running on your system
# Build and run container layers
docker-compose up --build -d
```
The cluster components will be initialized as follows:
*   **Next.js Webapp**: `http://localhost:3000`
*   **FastAPI Documentation (Swagger)**: `http://localhost:8000/docs`
*   **PostgreSQL Port**: `5432`
*   **Redis Cache Port**: `6379`

---

## 🔑 Demo Credentials

To bypass registrations and test the fully populated analytical dashboards, log in using:

*   **Role**: Platform Admin / Interview Evaluator
*   **Email**: `admin@nextround.ai`
*   **Password**: `AdminPassword123!`

OR

*   **Role**: Standard Candidate (Seeded with test metrics)
*   **Email**: `candidate@nextround.ai`
*   **Password**: `CandidatePassword123!`
