"""
supervisor.py — Routes incoming queries to the correct agent.

Routing logic:
  • SQL keywords → sql_agent
  • Everything else → rag_agent
"""

import re

SQL_PATTERN = re.compile(
    r"\b(how many|count|average|total|sum|min|max|trend|compare|list all|show me|analytics|metric|statistic)\b",
    re.IGNORECASE,
)


def route_query(query: str) -> str:
    """Return 'sql' or 'rag' based on query content."""
    if SQL_PATTERN.search(query):
        return "sql"
    return "rag"


def run_supervisor(query: str, collection_name: str, db_session) -> dict:
    """
    Supervisor entry-point.

    1. Determine the agent.
    2. Delegate to that agent.
    3. Return the unified result dict.
    """
    agent_name = route_query(query)

    if agent_name == "sql":
        from agents.sql_agent import run_sql_agent
        result = run_sql_agent(query, db_session)
    else:
        from agents.rag_agent import run_rag_agent
        result = run_rag_agent(query, collection_name)

    return result
