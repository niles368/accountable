import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { formatUSD } from '../lib/currency';
import { useTheme, type Theme } from '../lib/theme';
import { DashboardData, DashboardActivity } from '../lib/api';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  Cell,
} from 'recharts';

// Chart accent colors reuse the light-mode palette directly; in dark mode only
// the over-strong (dark) accents are lightened so they stay readable on the
// dark background. No second accent palette.
const STAGE_COLORS: Record<string, string> = {
  New: '#1f4e65',
  Qualified: '#b98400',
  Proposal: '#b98400',
  Negotiation: '#c25c33',
  Won: '#037a52',
  Lost: '#c25c33',
};

const DARK_STAGE_COLORS: Record<string, string> = {
  New: '#4d8fa8',
  Qualified: '#e3b34a',
  Proposal: '#e3b34a',
  Negotiation: '#e08467',
  Won: '#4cc393',
  Lost: '#e08467',
};

const stageColor = (theme: Theme, stage: string) =>
  theme === 'dark' ? (DARK_STAGE_COLORS[stage] ?? '#6b7a82') : (STAGE_COLORS[stage] ?? '#6b7a82');

function Kpi(props: { title: string; value: string; subtitle: string }) {
  return (
    <div className="card" style={{ padding: 16 }}>
      <p
        className="small"
        style={{
          color: 'var(--muted)',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          marginBottom: 6,
        }}
      >
        {props.title}
      </p>
      <div
        style={{
          fontSize: '1.75rem',
          fontWeight: 700,
          fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
          marginBottom: 4,
        }}
      >
        {props.value}
      </div>
      <p className="small" style={{ color: 'var(--muted)' }}>
        {props.subtitle}
      </p>
    </div>
  );
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const theme = useTheme();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await api.dashboard());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <div className="page">Loading…</div>;
  if (!data) return null;

  const kpis = data.kpis;
  const recent = data.recent_activity || [];
  const upcoming = data.follow_ups?.upcoming || [];
  const overdue = data.follow_ups?.overdue || [];

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="small">How sales are going at a glance.</p>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 16,
          marginBottom: 24,
        }}
      >
        <Kpi
          title="Open deals"
          value={String(kpis.open_deals)}
          subtitle="Deals not yet won or lost"
        />
        <Kpi
          title="Open pipeline"
          value={formatUSD(kpis.open_pipeline_value_cents)}
          subtitle="Total value of open deals"
        />
        <Kpi
          title="Expected revenue"
          value={formatUSD(kpis.expected_revenue_cents)}
          subtitle="Pipeline value weighted by close probability"
        />
        <Kpi
          title="Won revenue"
          value={formatUSD(kpis.won_revenue_cents)}
          subtitle="Total value of won deals"
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
        <div className="card">
          <div className="card-body" style={{ padding: 16 }}>
            <h2
              style={{
                fontSize: '1rem',
                marginBottom: 12,
                color: 'var(--muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Revenue won by month
            </h2>
            <div style={{ height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.monthly_won}>
                  <Tooltip />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="revenue_cents"
                    stroke={stageColor(theme, 'Won')}
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
              <div className="small" style={{ color: 'var(--muted)', marginTop: 6 }}>
                Values in USD.
              </div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-body" style={{ padding: 16 }}>
            <h2
              style={{
                fontSize: '1rem',
                marginBottom: 12,
                color: 'var(--muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Pipeline by stage
            </h2>
            <div style={{ height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.funnel}>
                  <Tooltip />
                  <XAxis dataKey="stage" />
                  <YAxis />
                  <Bar dataKey="value_cents" radius={[4, 4, 0, 0]}>
                    {data.funnel.map((entry) => (
                      <Cell key={entry.stage} fill={stageColor(theme, entry.stage)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div className="small" style={{ color: 'var(--muted)', marginTop: 6 }}>
                Total deal value by stage.
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        <div className="card">
          <div className="card-body">
            <h2
              style={{
                fontSize: '1rem',
                marginBottom: 12,
                color: 'var(--muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Recent activity
            </h2>
            {recent.length === 0 ? (
              <p style={{ color: 'var(--muted)' }}>No activity yet.</p>
            ) : (
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {recent.slice(0, 10).map((a: DashboardActivity) => (
                  <li key={a.id} style={{ padding: 10, borderBottom: '1px solid var(--line)' }}>
                    <span
                      className={`badge badge-${a.type}`}
                      style={{ marginRight: 8, fontSize: '0.75rem' }}
                    >
                      {a.type}
                    </span>
                    <p style={{ margin: 0, color: 'var(--ink-soft)' }}>{a.description}</p>
                    <span className="small mono">{new Date(a.happened_at).toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <h2
              style={{
                fontSize: '1rem',
                marginBottom: 12,
                color: 'var(--muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Follow-ups
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <h3 style={{ fontSize: '0.9rem', color: '#b98400', marginBottom: 8 }}>Upcoming</h3>
                {upcoming.length === 0 ? (
                  <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>None coming up.</p>
                ) : (
                  <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                    {upcoming.map((a: DashboardActivity) => (
                      <li key={a.id} style={{ padding: 8, borderBottom: '1px solid var(--line)' }}>
                        <p style={{ margin: 0, color: 'var(--ink-soft)' }}>{a.description}</p>
                        <span className="small mono">
                          Follow-up{' '}
                          {a.follow_up_date ? new Date(a.follow_up_date).toLocaleDateString() : '—'}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <h3 style={{ fontSize: '0.9rem', color: '#c25c33', marginBottom: 8 }}>Overdue</h3>
                {overdue.length === 0 ? (
                  <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>None overdue.</p>
                ) : (
                  <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                    {overdue.map((a: DashboardActivity) => (
                      <li key={a.id} style={{ padding: 8, borderBottom: '1px solid var(--line)' }}>
                        <p style={{ margin: 0, color: 'var(--ink-soft)' }}>{a.description}</p>
                        <span className="small text-raspberry">
                          Overdue since{' '}
                          {a.follow_up_date ? new Date(a.follow_up_date).toLocaleDateString() : '—'}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
