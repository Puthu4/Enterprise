import React, { useState, useRef } from 'react';

const API = 'http://localhost:8000';

interface UploadResult {
  status: string;
  collection_name: string;
  chunks: number;
  file: string;
}

interface FileUploadProps {
  onUploaded?: (collectionName: string) => void;
}

export default function FileUpload({ onUploaded }: FileUploadProps) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [collection, setCollection] = useState('default');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'csv'].includes(ext || '')) {
      setError('Only PDF and CSV files are supported.');
      return;
    }
    setError(null);
    setResult(null);
    setUploading(true);
    const form = new FormData();
    form.append('file', file);
    form.append('collection_name', collection);
    try {
      const res = await fetch(`${API}/api/upload`, { method: 'POST', body: form });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.detail || 'Upload failed');
      }
      const data: UploadResult = await res.json();
      setResult(data);
      onUploaded?.(data.collection_name);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="card" style={{ height: '100%' }}>
      <div className="card-title">📁 Upload Document</div>

      <div className="input-group">
        <label className="input-label">Collection Name</label>
        <input
          className="form-input"
          value={collection}
          onChange={e => setCollection(e.target.value)}
          placeholder="e.g. quarterly-reports"
        />
      </div>

      <div
        className={`upload-zone ${dragging ? 'dragging' : ''}`}
        onClick={() => fileRef.current?.click()}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files[0];
          if (file) handleFile(file);
        }}
      >
        <div className="upload-icon">{uploading ? '⏳' : '📄'}</div>
        {uploading ? (
          <div style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            <div className="spinner" style={{ display: 'inline-block', marginRight: 8 }} />
            Ingesting into ChromaDB…
          </div>
        ) : (
          <>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>Drop a PDF or CSV here</div>
            <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
              or click to browse
            </div>
          </>
        )}
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.csv"
          style={{ display: 'none' }}
          onChange={e => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }}
        />
      </div>

      {error && (
        <div className="notice notice-error">⚠️ {error}</div>
      )}

      {result && (
        <div className="notice notice-success">
          ✅ <strong>{result.file}</strong> ingested — {result.chunks} chunks → <code style={{ fontFamily: 'var(--font-mono)' }}>{result.collection_name}</code>
        </div>
      )}

      {result && (
        <div style={{ marginTop: 16 }}>
          <div className="card-title">Ingestion Summary</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[
              { label: 'File', value: result.file },
              { label: 'Collection', value: result.collection_name },
              { label: 'Chunks', value: String(result.chunks) },
              { label: 'Status', value: result.status.toUpperCase() },
            ].map(({ label, value }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 11 }}>{label}</span>
                <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: 11 }}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
