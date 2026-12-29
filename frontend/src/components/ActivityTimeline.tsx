import { Activity } from '../lib/api';

const TYPE_LABEL: Record<string, string> = { note: 'Note', call: 'Call', email: 'Email' };
const TYPE_BADGE: Record<string, string> = {
  note: 'badge-qualified',
  call: 'badge-proposal',
  email: 'badge-negotiation',
};

export function ActivityTimeline({ activities }: { activities: Activity[] }) {
  const ordered = [...activities].sort(
    (a, b) => new Date(b.happened_at).getTime() - new Date(a.happened_at).getTime()
  );

  return (
    <div className="card">
      <div className="card-body">
        <h2
          style={{
            fontSize: '1rem',
            marginBottom: 14,
            color: 'var(--muted)',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}
        >
          Timeline
        </h2>
        {ordered.length === 0 ? (
          <p style={{ color: 'var(--muted)', fontSize: '0.95rem' }}>No activity yet.</p>
        ) : (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {ordered.map((a) => {
              const overdue =
                a.follow_up_date &&
                !a.done &&
                new Date(a.follow_up_date) < new Date(new Date().setHours(0, 0, 0, 0));
              return (
                <li
                  key={a.id}
                  style={{
                    borderLeft: '3px solid var(--line)',
                    paddingLeft: 12,
                    marginBottom: 14,
                    position: 'relative',
                  }}
                >
                  <div
                    style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 4 }}
                  >
                    <span className={`badge ${TYPE_BADGE[a.type] ?? 'badge-qualified'}`}>
                      {TYPE_LABEL[a.type]}
                    </span>
                    <span className="small mono">
                      {new Date(a.happened_at).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                    {a.follow_up_date && !a.done && (
                      <span
                        className={`small ${overdue ? 'text-raspberry' : ''}`}
                        style={{ fontWeight: 700 }}
                      >
                        {overdue
                          ? 'Overdue follow-up'
                          : `Follow-up ${new Date(a.follow_up_date).toLocaleDateString()}`}
                      </span>
                    )}
                    {a.done && (
                      <span className="small" style={{ color: 'var(--sea-dark)' }}>
                        Done
                      </span>
                    )}
                  </div>
                  <p style={{ margin: 0, color: 'var(--ink-soft)' }}>{a.description}</p>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
