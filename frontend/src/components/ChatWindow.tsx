import React, { useState, useRef, useEffect } from 'react';

const API = 'http://localhost:8000';

interface Message {
  role: 'user' | 'ai';
  text: string;
  agent?: string;
  faithfulness?: number;
  answer_relevancy?: number;
  context_recall?: number;
  latency_ms?: number;
  cost_usd?: number;
  flagged_hallucination?: boolean;
  flagged_toxicity?: boolean;
}

interface ChatWindowProps {
  collectionName: string;
}

export default function ChatWindow({ collectionName }: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const send = async () => {
    const q = input.trim();
    if (!q || loading) return;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: q }]);
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, collection_name: collectionName }),
      });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.detail || 'Chat request failed');
      }
      const data = await res.json();
      setMessages(prev => [
        ...prev,
        {
          role: 'ai',
          text: data.answer,
          agent: data.agent,
          faithfulness: data.faithfulness,
          answer_relevancy: data.answer_relevancy,
          context_recall: data.context_recall,
          latency_ms: data.latency_ms,
          cost_usd: data.cost_usd,
          flagged_hallucination: data.flagged_hallucination,
          flagged_toxicity: data.flagged_toxicity,
        },
      ]);
    } catch (e: any) {
      setMessages(prev => [...prev, { role: 'ai', text: `Error: ${e.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            Active Collection:
          </span>
          <span className="badge badge-cyan">🗄 {collectionName}</span>
        </div>
      </div>

      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon">💬</div>
            <h3>Ask a question</h3>
            <p>Upload a document and ask anything about it. The AI will retrieve relevant context and answer.</p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`msg-bubble msg-${msg.role}`}>
            <div>{msg.text}</div>

            {msg.role === 'ai' && msg.agent && (
              <div className="msg-meta">
                <span className="badge badge-cyan">
                  {msg.agent === 'rag' ? '🔍 RAG' : '🗃 SQL'}
                </span>
                {msg.faithfulness !== undefined && (
                  <span className="badge badge-purple">
                    Faith {(msg.faithfulness * 100).toFixed(0)}%
                  </span>
                )}
                {msg.answer_relevancy !== undefined && (
                  <span className="badge badge-green">
                    Rel {(msg.answer_relevancy * 100).toFixed(0)}%
                  </span>
                )}
                {msg.context_recall !== undefined && (
                  <span className="badge badge-amber">
                    Recall {(msg.context_recall * 100).toFixed(0)}%
                  </span>
                )}
                {msg.latency_ms !== undefined && (
                  <span className="badge badge-cyan">
                    ⏱ {msg.latency_ms.toFixed(0)}ms
                  </span>
                )}
                {msg.flagged_hallucination && (
                  <span className="badge badge-red">⚠️ Hallucination</span>
                )}
                {msg.flagged_toxicity && (
                  <span className="badge badge-red">🚫 Toxic</span>
                )}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="msg-bubble msg-ai">
            <div className="typing-dots">
              <span /><span /><span />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="chat-input-bar">
        <input
          className="chat-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
          placeholder={`Ask about your documents in "${collectionName}"…`}
        />
        <button className="btn btn-primary" onClick={send} disabled={loading || !input.trim()}>
          {loading ? <span className="spinner" /> : '→'}
        </button>
      </div>
    </div>
  );
}
