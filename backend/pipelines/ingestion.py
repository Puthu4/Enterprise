"""
ingestion.py — Handles PDF and CSV ingestion into ChromaDB using
HuggingFace sentence-transformer embeddings and LangChain text splitters.
"""

import os
import uuid
import pandas as pd
from pathlib import Path
from dotenv import load_dotenv

from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.document_loaders import PyPDFLoader, CSVLoader
from langchain_community.vectorstores import Chroma
from langchain_community.embeddings import HuggingFaceEmbeddings

load_dotenv()

CHROMA_DB_PATH = os.getenv("CHROMA_DB_PATH", "./chroma_db")
EMBED_MODEL = os.getenv("HUGGINGFACE_MODEL", "all-MiniLM-L6-v2")

_embeddings = None


def get_embeddings() -> HuggingFaceEmbeddings:
    global _embeddings
    if _embeddings is None:
        _embeddings = HuggingFaceEmbeddings(model_name=EMBED_MODEL)
    return _embeddings


def ingest_document(file_path: str, collection_name: str) -> dict:
    """
    Load, split, and embed a PDF or CSV file into ChromaDB.

    Returns a dict with status and chunk count.
    """
    path = Path(file_path)
    suffix = path.suffix.lower()

    if suffix == ".pdf":
        loader = PyPDFLoader(str(path))
        docs = loader.load()
    elif suffix == ".csv":
        loader = CSVLoader(file_path=str(path))
        docs = loader.load()
    else:
        raise ValueError(f"Unsupported file type: {suffix}")

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=800,
        chunk_overlap=100,
        separators=["\n\n", "\n", ".", " ", ""],
    )
    chunks = splitter.split_documents(docs)

    if not chunks:
        return {"status": "error", "detail": "No content extracted from file.", "chunks": 0}

    embeddings = get_embeddings()
    Chroma.from_documents(
        documents=chunks,
        embedding=embeddings,
        collection_name=collection_name,
        persist_directory=CHROMA_DB_PATH,
    )

    return {
        "status": "success",
        "collection_name": collection_name,
        "chunks": len(chunks),
        "file": path.name,
    }


def get_vectorstore(collection_name: str) -> Chroma:
    """Return a Chroma vectorstore handle for the given collection."""
    return Chroma(
        collection_name=collection_name,
        embedding_function=get_embeddings(),
        persist_directory=CHROMA_DB_PATH,
    )
