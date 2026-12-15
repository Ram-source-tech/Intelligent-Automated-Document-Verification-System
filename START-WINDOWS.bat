@echo off
start cmd /k "cd backend && py -3 -m venv .venv && .venv\Scripts\activate && pip install -r requirements.txt && uvicorn app.main:app --reload"
timeout /t 3 >nul
start cmd /k "cd frontend && npm install && npm run dev"
