import React, { useEffect, useState } from 'react';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, Tooltip,
} from 'recharts';

const API = 'http://localhost:8000';

interface EvalData {
  avg_faithfulness: number;
  avg_answer_relevancy: number;
  avg_context_recall: number;
}

const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--bg-elevated)',
      border: '1px solid var(--border-bright)',
      borderRadius: 8,
      padding: '8px 12px',
      fontFamily: 'var(--font-mono)',
      fontSize: 12,
      color: 'var(--accent-cyan)',
    }}>
      {(payload[0].value * 100).toFixed(1)}%
    </div>
  );
};

export default function EvalMetrics() {
  const [data, setData] = useState<EvalData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch(`${API}/api/metrics`);
        if (!res.ok) throw new Error();
        const json = await res.json();
        setData({
          avg_faithfulness: json.avg_faithfulness,
          avg_answer_relevancy: json.avg_answer_relevancy,
          avg_context_recall: json.avg_context_recall,
        });
      } catch {
        // Use placeholder values for empty state
        setData({ avg_faithfulness: 0, avg_answer_relevancy: 0, avg_context_recall: 0 });
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, []);

  const radarData = data
    ? [
        { metric: 'Faithfulness', score: data.avg_faithfulness || 0 },
        { metric: 'Answer Relevancy', score: data.avg_answer_relevancy || 0 },
        { metric: 'Context Recall', score: data.avg_context_recall || 0 },
      ]
    : [];

  const allZero = radarData.every(d => d.score === 0);

  return (
    <div className="card" style={{ height: '100%' }}>
      <div className="card-title">⚡ Eval Metrics (RAGAS)</div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
          <div className="spinner" style={{ margin: '0 auto' }} />
        </div>
      ) : allZero ? (
        <div className="empty-state" style={{ height: 260 }}>
          <div className="empty-state-icon" style={{ fontSize: 28 }}>🎯</div>
          <p>Eval scores will appear after your first query.</p>
        </div>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={260}>
            <RadarChart data={radarData} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis
                dataKey="metric"
                tick={{ fontSize: 11, fontFamily: 'Space Mono', fill: 'var(--text-secondary)' }}
              />
              <PolarRadiusAxis
                angle={90}
                domain={[0, 1]}
                tickCount={4}
                tick={{ fontSize: 9, fontFamily: 'Space Mono', fill: 'var(--text-muted)' }}
                tickFormatter={v => `${(v * 100).toFixed(0)}%`}
              />
              <Radar
                dataKey="score"
                stroke="var(--accent-cyan)"
                fill="var(--accent-cyan)"
                fillOpacity={0.18}
                strokeWidth={2}
                dot={{ r: 4, fill: 'var(--accent-cyan)' }}
              />
              <Tooltip content={<CustomTooltip />} />
            </RadarChart>
          </ResponsiveContainer>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginTop: 8 }}>
            {radarData.map(d => (
              <div key={d.metric} style={{ textAlign: 'center' }}>
                <div style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 18,
                  fontWeight: 700,
                  color: d.score > 0.8 ? 'var(--accent-green)' : d.score > 0.6 ? 'var(--accent-amber)' : 'var(--accent-red)',
                }}>
                  {(d.score * 100).toFixed(0)}%
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  {d.metric.split(' ').map(w => w[0]).join('')}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
