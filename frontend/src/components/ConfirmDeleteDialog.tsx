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
    <div className="overlay" onClick={onCancel}>
      <div
        className="card"
        style={{ maxWidth: 460, margin: '120px auto', padding: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="card-body" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: 12 }}>Delete “{recordName}”?</h2>
          <p style={{ color: '#6b7a82', fontSize: '0.95rem', marginBottom: 16 }}>
            This will remove the record and clear its link on the following linked records (they
            stay, only the link is cleared):
          </p>
          <ul style={{ margin: '0 0 20px 18px', color: '#33505a' }}>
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
