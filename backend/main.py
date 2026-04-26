"""
main.py — EnterpriseIQ FastAPI backend.

Endpoints:
  POST /api/upload   — ingest PDF or CSV into ChromaDB
  POST /api/chat     — answer a question using the supervisor agent
  GET  /api/metrics  — return analytics from query_logs
"""

import os
import time
import uuid
import shutil
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, File, UploadFile, Form, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import func, text
from dotenv import load_dotenv

from models.query_log import QueryLog, init_db, get_db
from pipelines.ingestion import ingest_document
from agents.supervisor import run_supervisor

load_dotenv()

# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------
app = FastAPI(title="EnterpriseIQ API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = Path("./uploads")
UPLOAD_DIR.mkdir(exist_ok=True)


@app.on_event("startup")
def on_startup():
    init_db()


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------
class ChatRequest(BaseModel):
    query: str
    collection_name: str = "default"


class ChatResponse(BaseModel):
    answer: str
    agent: str
    faithfulness: float
    answer_relevancy: float
    context_recall: float
    flagged_hallucination: bool
    flagged_toxicity: bool
    latency_ms: float
    cost_usd: float


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.get("/")
def root():
    return {"status": "EnterpriseIQ API is running"}


@app.post("/api/upload")
async def upload_file(
    file: UploadFile = File(...),
    collection_name: Optional[str] = Form("default"),
):
    """Accept a PDF or CSV, save it, then ingest into ChromaDB."""
    allowed = {".pdf", ".csv"}
    suffix = Path(file.filename).suffix.lower()
    if suffix not in allowed:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {suffix}")

    save_path = UPLOAD_DIR / f"{uuid.uuid4().hex}_{file.filename}"
    with open(save_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    try:
        result = ingest_document(str(save_path), collection_name)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

    return result


@app.post("/api/chat", response_model=ChatResponse)
def chat(
    body: ChatRequest,
    db: Session = Depends(get_db),
):
    """Route query through supervisor → agent → guardrails."""
    start = time.time()

    try:
        result = run_supervisor(body.query, body.collection_name, db)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

    latency_ms = round((time.time() - start) * 1000, 2)

    # Rough cost estimate: ~$0.0001 per 1k tokens at Groq free tier pricing
    word_count = len(result["answer"].split())
    cost_usd = round(word_count / 1000 * 0.0001, 6)

    # Persist log
    log = QueryLog(
        query=body.query,
        answer=result["answer"],
        agent_used=result.get("agent", "rag"),
        collection_name=body.collection_name,
        latency_ms=latency_ms,
        cost_usd=cost_usd,
        faithfulness=result.get("faithfulness"),
        answer_relevancy=result.get("answer_relevancy"),
        context_recall=result.get("context_recall"),
        flagged_hallucination=int(result.get("flagged_hallucination", False)),
        flagged_toxicity=int(result.get("flagged_toxicity", False)),
    )
    db.add(log)
    db.commit()

    return ChatResponse(
        answer=result["answer"],
        agent=result.get("agent", "rag"),
        faithfulness=result.get("faithfulness", 0.0),
        answer_relevancy=result.get("answer_relevancy", 0.0),
        context_recall=result.get("context_recall", 0.0),
        flagged_hallucination=bool(result.get("flagged_hallucination", False)),
        flagged_toxicity=bool(result.get("flagged_toxicity", False)),
        latency_ms=latency_ms,
        cost_usd=cost_usd,
    )


@app.get("/api/metrics")
def get_metrics(db: Session = Depends(get_db)):
    """Return aggregated analytics from query_logs."""
    total_queries = db.query(func.count(QueryLog.id)).scalar() or 0
    avg_latency = db.query(func.avg(QueryLog.latency_ms)).scalar() or 0.0
    total_cost = db.query(func.sum(QueryLog.cost_usd)).scalar() or 0.0

    # Agent distribution
    agent_rows = (
        db.query(QueryLog.agent_used, func.count(QueryLog.id))
        .group_by(QueryLog.agent_used)
        .all()
    )
    agent_distribution = [
        {"agent": row[0] or "rag", "count": row[1]} for row in agent_rows
    ]

    # Avg eval scores
    avg_faith = db.query(func.avg(QueryLog.faithfulness)).scalar() or 0.0
    avg_relevancy = db.query(func.avg(QueryLog.answer_relevancy)).scalar() or 0.0
    avg_recall = db.query(func.avg(QueryLog.context_recall)).scalar() or 0.0

    return {
        "total_queries": total_queries,
        "avg_latency_ms": round(avg_latency, 2),
        "total_cost_usd": round(total_cost, 6),
        "agent_distribution": agent_distribution,
        "avg_faithfulness": round(avg_faith, 3),
        "avg_answer_relevancy": round(avg_relevancy, 3),
        "avg_context_recall": round(avg_recall, 3),
    }
