export interface ConfirmDeleteDialogProps {
  open: boolean;
  recordName: string;
  affected: Array<{ label: string; count: number }>;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDeleteDialog({
  open,
  recordName,
  affected,
  onConfirm,
  onCancel,
}: ConfirmDeleteDialogProps) {
  if (!open) return null;
  return (
    <div
      className="overlay"
      role="button"
      aria-label="Close delete confirmation"
      tabIndex={0}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onCancel();
        }
      }}
    >
      <div className="card" style={{ maxWidth: 460, margin: '120px auto', padding: 0 }}>
        <div className="card-body" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: 12 }}>Delete “{recordName}”?</h2>
          <p style={{ color: 'var(--muted)', fontSize: '0.95rem', marginBottom: 16 }}>
            This will remove the record and clear its link on the following linked records (they
            stay, only the link is cleared):
          </p>
          <ul style={{ margin: '0 0 20px 18px', color: 'var(--ink-soft)' }}>
            {affected.map((a) => {
              const plural = a.count !== 1 ? 's' : '';
              return (
                <li key={a.label} style={{ marginBottom: 6 }}>
                  {a.count} {a.label}
                  {plural}
                </li>
              );
            })}
          </ul>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-outline" onClick={onCancel}>
              Cancel
            </button>
            <button className="btn btn-danger" onClick={onConfirm}>
              Delete “{recordName}”
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
