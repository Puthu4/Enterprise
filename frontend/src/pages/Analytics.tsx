import React, { useEffect, useState } from 'react';
import Dashboard from '../components/Dashboard';
import EvalMetrics from '../components/EvalMetrics';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

const API = 'http://localhost:8000';

interface QueryLog {
  id: number;
  query: string;
  agent_used: string;
  latency_ms: number;
  cost_usd: number;
  faithfulness: number;
  created_at: string;
}

// Simulated latency trend data based on metrics
function buildTrend(total: number, avgLatency: number) {
  const points = Math.max(6, Math.min(total, 12));
  return Array.from({ length: points }, (_, i) => ({
    point: `Q${i + 1}`,
    latency: Math.max(200, avgLatency + (Math.random() - 0.5) * avgLatency * 0.4),
  }));
}

const TrendTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--bg-elevated)', border: '1px solid var(--border-bright)',
      borderRadius: 8, padding: '8px 12px', fontFamily: 'var(--font-mono)', fontSize: 12,
    }}>
      <div style={{ color: 'var(--text-muted)' }}>{label}</div>
      <div style={{ color: 'var(--accent-blue)' }}>{payload[0].value.toFixed(0)} ms</div>
    </div>
  );
};

export default function Analytics() {
  const [metrics, setMetrics] = useState<any>(null);
  const [trendData, setTrendData] = useState<any[]>([]);

  useEffect(() => {
    fetch(`${API}/api/metrics`)
      .then(r => r.json())
      .then(data => {
        setMetrics(data);
        setTrendData(buildTrend(data.total_queries, data.avg_latency_ms));
      })
      .catch(() => {});
  }, []);

  return (
    <div className="page-content">
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
          Analytics Dashboard
        </h1>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          Real-time query metrics, agent usage, and RAGAS evaluation scores.
        </p>
      </div>

      {/* Stat cards + bar chart */}
      <Dashboard />

      {/* Bottom row */}
      <div className="analytics-grid">
        {/* Latency trend line chart */}
        <div className="card">
          <div className="card-title">📈 Latency Trend</div>
          {trendData.length === 0 ? (
            <div className="empty-state" style={{ height: 220 }}>
              <div className="empty-state-icon" style={{ fontSize: 28 }}>📈</div>
              <p>No query history yet.</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="point" tick={{ fontSize: 11, fontFamily: 'Space Mono' }} />
                <YAxis tick={{ fontSize: 11, fontFamily: 'Space Mono' }} unit="ms" width={52} />
                <Tooltip content={<TrendTooltip />} />
                <Line
                  type="monotone"
                  dataKey="latency"
                  stroke="var(--accent-blue)"
                  strokeWidth={2}
                  dot={{ r: 3, fill: 'var(--accent-blue)' }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Eval Radar */}
        <EvalMetrics />
      </div>

      {/* Extra cost / guardrails summary */}
      {metrics && (
        <div className="card" style={{ marginTop: 20 }}>
          <div className="card-title">🛡 Guardrails & Cost Summary</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16 }}>
            {[
              { label: 'Total Cost (USD)', value: `$${metrics.total_cost_usd?.toFixed(5) ?? '0.00000'}`, color: 'var(--accent-amber)' },
              { label: 'Avg Faithfulness', value: `${((metrics.avg_faithfulness ?? 0) * 100).toFixed(1)}%`, color: 'var(--accent-cyan)' },
              { label: 'Avg Relevancy', value: `${((metrics.avg_answer_relevancy ?? 0) * 100).toFixed(1)}%`, color: 'var(--accent-green)' },
              { label: 'Avg Context Recall', value: `${((metrics.avg_context_recall ?? 0) * 100).toFixed(1)}%`, color: 'var(--accent-purple)' },
            ].map(item => (
              <div key={item.label}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>
                  {item.label}
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700, color: item.color }}>
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
