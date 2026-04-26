# ⚡ EnterpriseIQ — AI Document Intelligence Platform

A full-stack RAG-powered enterprise application: upload PDFs/CSVs, chat with them using Groq LLM, and track AI quality metrics on a live analytics dashboard.

---

## Architecture

```
enterpriseiq/
├── backend/
│   ├── main.py                  ← FastAPI app, 3 endpoints
│   ├── .env                     ← API keys & config
│   ├── requirements.txt
│   ├── agents/
│   │   ├── supervisor.py        ← Routes queries → rag | sql agent
│   │   ├── rag_agent.py         ← Retrieval + Groq LLM generation
│   │   └── sql_agent.py         ← SQL analytics agent (stub)
│   ├── pipelines/
│   │   ├── ingestion.py         ← PDF/CSV → ChromaDB via HuggingFace embeddings
│   │   ├── retrieval.py         ← MMR retrieval from ChromaDB
│   │   └── guardrails.py        ← Hallucination + toxicity detection
│   └── models/
│       └── query_log.py         ← SQLAlchemy model + SQLite setup
│
└── frontend/
    ├── package.json
    ├── tsconfig.json
    ├── public/index.html
    └── src/
        ├── App.tsx              ← Router + Navbar
        ├── App.css              ← Full design system (dark theme)
        ├── index.tsx
        ├── pages/
        │   ├── Home.tsx         ← Upload sidebar + Chat panel
        │   └── Analytics.tsx    ← Dashboard + eval charts
        └── components/
            ├── FileUpload.tsx   ← Drag-drop upload with progress
            ├── ChatWindow.tsx   ← AI chat with eval badge overlay
            ├── Dashboard.tsx    ← Stat cards + agent bar chart
            └── EvalMetrics.tsx  ← RAGAS radar chart
```

---

## Quickstart

### 1. Prerequisites

| Tool | Version |
|---|---|
| Python | 3.11 (not 3.12+) |
| Node.js | 18+ |
| npm | 9+ |

### 2. Get a Groq API Key

Sign up free at [console.groq.com](https://console.groq.com) and copy your key.

### 3. Configure environment

```bash
cd backend
cp .env .env.backup   # already templated
```

Edit `backend/.env`:
```env
GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
HUGGINGFACE_MODEL=all-MiniLM-L6-v2
CHROMA_DB_PATH=./chroma_db
SQLITE_DB_PATH=./enterpriseiq.db
LLM_MODEL=llama3-8b-8192
```

### 4. One-command start

```bash
chmod +x start.sh
./start.sh
```

Or start manually:

**Backend:**
```bash
cd backend
python3.11 -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

**Frontend (new terminal):**
```bash
cd frontend
npm install
npm start
```

Open **http://localhost:3000**

---

## API Reference

### `POST /api/upload`
Upload a PDF or CSV for ingestion into ChromaDB.

**Form data:**
| Field | Type | Default |
|---|---|---|
| `file` | File | required |
| `collection_name` | string | `"default"` |

**Response:**
```json
{
  "status": "success",
  "collection_name": "quarterly-reports",
  "chunks": 47,
  "file": "report.pdf"
}
```

---

### `POST /api/chat`
Ask a question against an indexed collection.

**Body:**
```json
{
  "query": "What was the revenue in Q3?",
  "collection_name": "quarterly-reports"
}
```

**Response:**
```json
{
  "answer": "Based on the documents, Q3 revenue was $4.2M…",
  "agent": "rag",
  "faithfulness": 0.91,
  "answer_relevancy": 0.88,
  "context_recall": 0.84,
  "flagged_hallucination": false,
  "flagged_toxicity": false,
  "latency_ms": 1240.5,
  "cost_usd": 0.000012
}
```

---

### `GET /api/metrics`
Return aggregated analytics.

**Response:**
```json
{
  "total_queries": 128,
  "avg_latency_ms": 1380.2,
  "total_cost_usd": 0.00154,
  "agent_distribution": [
    {"agent": "rag", "count": 115},
    {"agent": "sql", "count": 13}
  ],
  "avg_faithfulness": 0.872,
  "avg_answer_relevancy": 0.891,
  "avg_context_recall": 0.813
}
```

---

## How It Works

### Document Ingestion Pipeline
1. File saved to `./uploads/`
2. `PyPDFLoader` or `CSVLoader` extracts text
3. `RecursiveCharacterTextSplitter` chunks at 800 tokens (100 overlap)
4. `all-MiniLM-L6-v2` embeddings via HuggingFace
5. Chunks stored in ChromaDB under the named collection

### Query Pipeline
1. **Supervisor** keyword-matches the query → routes to `rag` or `sql` agent
2. **RAG Agent**: MMR retrieval (k=5, fetch_k=20) → Groq `llama3-8b-8192` generation
3. **Guardrails**: token-overlap hallucination check + regex toxicity filter
4. Result logged to SQLite via SQLAlchemy

### Supervisor Routing
Queries containing words like `how many`, `count`, `total`, `average`, `compare`, `metric` → **SQL agent**. Everything else → **RAG agent**.

---

## Extending the Project

| Feature | Where |
|---|---|
| Real RAGAS eval scores | Replace `_fake_eval_scores()` in `rag_agent.py` |
| Full NL→SQL agent | Expand `sql_agent.py` with `create_sql_agent` |
| Auth / multi-user | Add FastAPI `Depends` middleware in `main.py` |
| Production embeddings | Swap HuggingFace for OpenAI/Cohere in `ingestion.py` |
| Better toxicity filter | Replace regex in `guardrails.py` with a classifier |
| Query history UI | Add a `/api/history` endpoint + `History.tsx` page |

---

## Tech Stack

| Layer | Technology |
|---|---|
| LLM | Groq `llama3-8b-8192` via LangChain-Groq |
| Embeddings | HuggingFace `all-MiniLM-L6-v2` |
| Vector Store | ChromaDB (local) |
| Backend | FastAPI + Uvicorn |
| ORM / DB | SQLAlchemy + SQLite |
| Frontend | React 18 + TypeScript |
| Charts | Recharts 2.10 |
| Routing | react-router-dom 6 |
