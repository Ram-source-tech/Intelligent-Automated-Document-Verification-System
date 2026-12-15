import re, json, requests
from pathlib import Path
from docx import Document as DocxDocument
import fitz
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from .config import settings

def extract_file(path: Path, ext: str):
    if ext == ".pdf":
        doc = fitz.open(path)
        pages = [(i + 1, page.get_text("text")) for i, page in enumerate(doc)]
        return pages
    if ext == ".docx":
        doc = DocxDocument(path)
        text = "\n".join(p.text for p in doc.paragraphs if p.text.strip())
        return [(1, text)]
    if ext == ".txt":
        return [(1, path.read_text(encoding="utf-8", errors="ignore"))]
    raise ValueError("Unsupported file type. Upload PDF, DOCX or TXT.")

def make_chunks(pages, size=1100, overlap=160):
    chunks = []
    for page, text in pages:
        clean = re.sub(r"\s+", " ", text).strip()
        if not clean:
            continue
        start = 0
        while start < len(clean):
            part = clean[start:start + size].strip()
            if part:
                chunks.append((page, part))
            start += max(1, size - overlap)
    return chunks

def retrieve(question, rows, limit=5):
    if not rows:
        return []
    corpus = [r.content for r in rows]
    try:
        matrix = TfidfVectorizer(stop_words="english", ngram_range=(1, 2)).fit_transform(corpus + [question])
        scores = cosine_similarity(matrix[-1], matrix[:-1]).ravel()
        ranked = sorted(zip(rows, scores), key=lambda x: float(x[1]), reverse=True)
        return [(row, float(score)) for row, score in ranked[:limit] if score > 0.015]
    except ValueError:
        return []

def answer_with_ollama(question, contexts):
    if not settings.ollama_enabled:
        return None
    prompt = "Answer only using the supplied document excerpts. If they do not contain the answer, say so. Cite sources as [S1], [S2].\n\n"
    for i, item in enumerate(contexts, 1):
        prompt += f"[S{i}] {item['filename']} page {item['page']}: {item['content']}\n\n"
    prompt += f"Question: {question}"
    try:
        response = requests.post(
            f"{settings.ollama_base_url.rstrip('/')}/api/generate",
            json={"model": settings.ollama_model, "prompt": prompt, "stream": False},
            timeout=120,
        )
        response.raise_for_status()
        return response.json().get("response", "").strip()
    except requests.RequestException:
        return None

def extractive_answer(question, contexts):
    if not contexts:
        return "I couldn't find relevant information in the selected documents. Try rephrasing the question or uploading a document that covers this topic."
    pieces = []
    for item in contexts[:3]:
        snippet = item["content"].strip()
        if len(snippet) > 420:
            snippet = snippet[:420].rsplit(" ", 1)[0] + "…"
        pieces.append(f'{snippet} [{item["citation"]}]')
    return "Here are the most relevant passages I found.\n\n" + "\n\n".join(pieces) + "\n\nThis is a retrieval-based summary, not a verified interpretation. Check the cited passages in the original document."
