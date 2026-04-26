import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';

const API = 'http://localhost:8000';

interface Metrics {
  total_queries: number;
  avg_latency_ms: number;
  total_cost_usd: number;
  agent_distribution: { agent: string; count: number }[];
  avg_faithfulness: number;
  avg_answer_relevancy: number;
  avg_context_recall: number;
}

const COLORS: Record<string, string> = {
  rag: 'var(--accent-cyan)',
  sql: 'var(--accent-purple)',
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--bg-elevated)',
      border: '1px solid var(--border-bright)',
      borderRadius: 8,
      padding: '10px 14px',
      fontFamily: 'var(--font-mono)',
      fontSize: 12,
    }}>
      <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
      <div style={{ color: 'var(--accent-cyan)' }}>Queries: {payload[0].value}</div>
    </div>
  );
};

export default function Dashboard() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API}/api/metrics`);
      if (!res.ok) throw new Error('Failed to fetch metrics');
      setMetrics(await res.json());
      setError(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
    const interval = setInterval(fetchMetrics, 15000);
    return () => clearInterval(interval);
  }, []);

  if (loading && !metrics) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
        <div className="spinner" style={{ margin: '0 auto 12px' }} />
        Loading metrics…
      </div>
    );
  }

  if (error) {
    return <div className="notice notice-error" style={{ margin: 20 }}>⚠️ {error}</div>;
  }

  if (!metrics) return null;

  const stats = [
    { label: 'Total Queries', value: metrics.total_queries, cls: 'cyan' },
    { label: 'Avg Latency', value: `${metrics.avg_latency_ms.toFixed(0)}ms`, cls: 'blue' },
    { label: 'Total Cost', value: `$${metrics.total_cost_usd.toFixed(4)}`, cls: 'amber' },
    { label: 'Agents Active', value: metrics.agent_distribution.length, cls: 'green' },
  ];

  const chartData = metrics.agent_distribution.map(d => ({
    name: d.agent.toUpperCase(),
    queries: d.count,
    agent: d.agent,
  }));

  return (
    <div>
      {/* Stat Cards */}
      <div className="stat-grid">
        {stats.map(s => (
          <div className="stat-card" key={s.label}>
            <div className="stat-label">{s.label}</div>
            <div className={`stat-value ${s.cls}`}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Agent Distribution Chart */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div className="card-title" style={{ marginBottom: 0 }}>Agent Distribution</div>
          <button className="btn btn-ghost" style={{ fontSize: 12, padding: '5px 12px' }} onClick={fetchMetrics}>
            ↻ Refresh
          </button>
        </div>

        {chartData.length === 0 ? (
          <div className="empty-state" style={{ height: 200 }}>
            <div className="empty-state-icon" style={{ fontSize: 32 }}>📊</div>
            <p>No queries yet. Start chatting to see agent usage.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} barCategoryGap="40%">
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fontFamily: 'Space Mono' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fontFamily: 'Space Mono' }} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
              <Bar dataKey="queries" radius={[6, 6, 0, 0]}>
                {chartData.map((entry, i) => (
                  <Cell key={i} fill={COLORS[entry.agent] || 'var(--accent-blue)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
