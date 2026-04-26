"""
retrieval.py — MMR-based retrieval from ChromaDB.
"""

from langchain_community.vectorstores import Chroma
from pipelines.ingestion import get_vectorstore


def retrieve_documents(query: str, collection_name: str, k: int = 5, fetch_k: int = 20):
    """
    Run MMR (Maximal Marginal Relevance) retrieval to get diverse,
    relevant document chunks for a query.

    Args:
        query: Natural-language question from the user.
        collection_name: ChromaDB collection to search.
        k: Number of final documents to return.
        fetch_k: Candidate pool size for MMR.

    Returns:
        List of LangChain Document objects.
    """
    vectorstore: Chroma = get_vectorstore(collection_name)
    retriever = vectorstore.as_retriever(
        search_type="mmr",
        search_kwargs={"k": k, "fetch_k": fetch_k},
    )
    docs = retriever.invoke(query)
    return docs


def format_context(docs) -> str:
    """Concatenate page_content of retrieved docs into a single context string."""
    return "\n\n---\n\n".join(d.page_content for d in docs)
