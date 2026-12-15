# DocuMind — AI Document Workspace

A full-stack document workspace with a React + TypeScript frontend and FastAPI backend.
Upload PDF, DOCX and TXT files, inspect extracted text, and ask questions grounded in uploaded documents.

## Features
- Dashboard with document/activity metrics and charts
- Document library with search, type filters, upload, delete and preview
- PDF/DOCX/TXT text extraction
- Chunking and local TF-IDF retrieval (no API key required)
- Grounded answers with source document and page/chunk references
- Chat sessions and message history
- Responsive UI, dark mode, forms, validation and query caching
- API health check and Docker Compose setup
- Frontend unit tests, browser test scaffold and backend tests

## Screenshots
The following captures use synthetic sample data; local documents, conversations and databases are not included.

### Dashboard
![DocuMind dashboard](screenshots/dashboard.png)

### Document library
![DocuMind document library](screenshots/documents.png)

## Requirements
- Node.js 20+
- Python 3.10+
- (Optional) Docker Desktop
- (Optional) Ollama for a locally hosted answer model

## Quick start — Windows PowerShell

### 1. Backend
```powershell
cd backend
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```
API: http://127.0.0.1:8000  
Swagger: http://127.0.0.1:8000/docs

### 2. Frontend (new terminal)
```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```
Open the URL printed by Vite (normally http://localhost:5173).

## Optional local LLM with Ollama
Install Ollama, then:
```powershell
ollama pull qwen2.5:3b
```
Set `OLLAMA_ENABLED=true` and `OLLAMA_MODEL=qwen2.5:3b` in `backend/.env`, restart the API.
Without Ollama, DocuMind uses extractive retrieval-based answers and still works offline.

## Docker
From the project root:
```bash
docker compose up --build
```
Frontend: http://localhost:8080  
API: http://localhost:8000

## Notes
- Local development stores metadata in `backend/documind.db` and uploaded files in `backend/storage/`.
- The built-in retrieval is a lightweight TF-IDF baseline. It is suitable for a demo and small collections, not a replacement for production vector infrastructure.
- FAISS and Sentence Transformers are listed as optional upgrade paths in `backend/requirements-optional.txt`; they are not required to run this starter.
- For production, add authentication/authorization, malware scanning, object storage, rate limits, encryption, migrations, audit logging and background processing.
- Do not upload confidential documents to an untrusted deployment.

## Useful commands
Frontend: `npm run lint`, `npm run test`, `npm run build`, `npm run test:e2e`  
Backend: `pytest`
