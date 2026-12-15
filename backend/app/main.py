import os, uuid, json
from pathlib import Path
from fastapi import FastAPI, Depends, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import desc
from .database import Base, engine, get_db
from .models import Document, Chunk, ChatSession, ChatMessage
from .schemas import DocumentOut, AskRequest, AskResponse, SourceOut, SessionOut
from .config import settings
from .services import extract_file, make_chunks, retrieve, answer_with_ollama, extractive_answer

Base.metadata.create_all(bind=engine)
STORAGE = Path(settings.storage_dir)
STORAGE.mkdir(parents=True, exist_ok=True)
app = FastAPI(title="DocuMind API", version="1.0.0", description="Document ingestion and grounded Q&A API")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:8080"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "DocuMind API"}

@app.get("/api/stats")
def stats(db: Session = Depends(get_db)):
    docs = db.query(Document).count()
    chats = db.query(ChatSession).count()
    chunks = db.query(Chunk).count()
    total = db.query(Document).with_entities(__import__("sqlalchemy").func.sum(Document.size_bytes)).scalar() or 0
    return {"documents": docs, "conversations": chats, "chunks": chunks, "storage_bytes": total}

@app.get("/api/documents", response_model=list[DocumentOut])
def list_documents(db: Session = Depends(get_db)):
    return db.query(Document).order_by(desc(Document.created_at)).all()

@app.post("/api/documents", response_model=DocumentOut)
async def upload_document(file: UploadFile = File(...), db: Session = Depends(get_db)):
    filename = Path(file.filename or "upload").name
    ext = Path(filename).suffix.lower()
    if ext not in {".pdf", ".docx", ".txt"}:
        raise HTTPException(400, "Only PDF, DOCX and TXT files are supported.")
    content = await file.read()
    if not content:
        raise HTTPException(400, "The uploaded file is empty.")
    if len(content) > settings.max_upload_mb * 1024 * 1024:
        raise HTTPException(413, f"File exceeds {settings.max_upload_mb} MB limit.")
    stored = f"{uuid.uuid4().hex}{ext}"
    path = STORAGE / stored
    path.write_bytes(content)
    try:
        pages = extract_file(path, ext)
        extracted = "\n".join(text for _, text in pages).strip()
        if not extracted:
            raise ValueError("No selectable text was found. Scanned PDFs need OCR before they can be searched.")
        doc = Document(filename=filename, stored_name=stored, file_type=ext[1:], size_bytes=len(content), extracted_text=extracted)
        db.add(doc); db.flush()
        for index, (page, part) in enumerate(make_chunks(pages)):
            db.add(Chunk(document_id=doc.id, chunk_index=index, page_number=page, content=part))
        db.commit(); db.refresh(doc)
        return doc
    except Exception as exc:
        db.rollback()
        path.unlink(missing_ok=True)
        raise HTTPException(422, str(exc))

@app.get("/api/documents/{document_id}")
def get_document(document_id: int, db: Session = Depends(get_db)):
    doc = db.get(Document, document_id)
    if not doc: raise HTTPException(404, "Document not found")
    return {"id": doc.id, "filename": doc.filename, "file_type": doc.file_type, "text": doc.extracted_text[:30000]}

@app.delete("/api/documents/{document_id}")
def delete_document(document_id: int, db: Session = Depends(get_db)):
    doc = db.get(Document, document_id)
    if not doc: raise HTTPException(404, "Document not found")
    (STORAGE / doc.stored_name).unlink(missing_ok=True)
    db.delete(doc); db.commit()
    return {"deleted": True}

@app.get("/api/chats", response_model=list[SessionOut])
def list_chats(db: Session = Depends(get_db)):
    return db.query(ChatSession).order_by(desc(ChatSession.created_at)).all()

@app.get("/api/chats/{session_id}")
def get_chat(session_id: int, db: Session = Depends(get_db)):
    session = db.get(ChatSession, session_id)
    if not session: raise HTTPException(404, "Conversation not found")
    return {"id": session.id, "title": session.title, "messages": [{"id": m.id, "role": m.role, "content": m.content, "sources": json.loads(m.sources_json or "[]")} for m in session.messages]}

@app.post("/api/ask", response_model=AskResponse)
def ask(payload: AskRequest, db: Session = Depends(get_db)):
    question = payload.question.strip()
    if not question: raise HTTPException(400, "Question cannot be empty")
    query = db.query(Chunk).join(Document)
    if payload.document_ids:
        query = query.filter(Chunk.document_id.in_(payload.document_ids))
    rows = query.all()
    ranked = retrieve(question, rows)
    contexts = []
    for row, score in ranked:
        contexts.append({"content": row.content, "filename": row.document.filename, "document_id": row.document_id, "page": row.page_number, "score": round(score, 4), "citation": f"S{len(contexts)+1}"})
    answer = answer_with_ollama(question, contexts) or extractive_answer(question, contexts)
    session = db.get(ChatSession, payload.session_id) if payload.session_id else None
    if payload.session_id and not session: raise HTTPException(404, "Conversation not found")
    if not session:
        session = ChatSession(title=question[:70])
        db.add(session); db.flush()
    sources = [SourceOut(document_id=x["document_id"], filename=x["filename"], page=x["page"], excerpt=x["content"][:280], score=x["score"]) for x in contexts]
    db.add(ChatMessage(session_id=session.id, role="user", content=question, sources_json="[]"))
    db.add(ChatMessage(session_id=session.id, role="assistant", content=answer, sources_json=json.dumps([s.model_dump() for s in sources])))
    db.commit()
    return {"answer": answer, "session_id": session.id, "sources": sources}

@app.get("/api/config")
def public_config():
    return {"ollama_enabled": settings.ollama_enabled, "model": settings.ollama_model if settings.ollama_enabled else None}
