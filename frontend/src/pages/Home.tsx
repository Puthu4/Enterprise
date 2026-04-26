import React, { useState } from 'react';
import FileUpload from '../components/FileUpload';
import ChatWindow from '../components/ChatWindow';

export default function Home() {
  const [collectionName, setCollectionName] = useState(
  localStorage.getItem('iq_collection') || 'default'
);

  return (
    <div className="page-content" style={{ padding: 0, height: 'calc(100vh - 58px)', display: 'flex', overflow: 'hidden' }}>
      {/* Left sidebar — upload */}
      <div style={{
        width: 340,
        flexShrink: 0,
        borderRight: '1px solid var(--border)',
        overflowY: 'auto',
        padding: 24,
        background: 'var(--bg-surface)',
      }}>
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
            Document Intelligence
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Upload a PDF or CSV to index it, then ask questions in the chat.
          </p>
        </div>

        <FileUpload onUploaded={name => {
  setCollectionName(name);
  localStorage.setItem('iq_collection', name);
}} />

        {/* Collection selector */}
        <div style={{ marginTop: 20 }}>
          <div className="card-title">🗄 Chat Collection</div>
          <input
            className="form-input"
            value={collectionName}
            onChange={e => setCollectionName(e.target.value)}
            placeholder="Collection to query"
          />
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
            Change this to query a different indexed collection.
          </p>
        </div>

        {/* Quick tips */}
        <div style={{ marginTop: 24, padding: 16, background: 'var(--bg-base)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
          <div className="card-title">💡 Tips</div>
          <ul style={{ fontSize: 12, color: 'var(--text-secondary)', paddingLeft: 16, lineHeight: 2 }}>
            <li>PDFs are split into 800-token chunks</li>
            <li>MMR retrieval minimizes redundancy</li>
            <li>SQL-style questions route to the SQL agent</li>
            <li>All queries are logged to SQLite</li>
          </ul>
        </div>
      </div>

      {/* Right — chat window */}
      <div style={{ flex: 1, overflow: 'hidden' }}>
        <ChatWindow collectionName={collectionName} />
      </div>
    </div>
  );
}
