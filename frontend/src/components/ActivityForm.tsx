import { useState } from 'react';
import { Activity } from '../lib/api';

export interface ActivityFormProps {
  open: boolean;
  onSave: (activity: Omit<Activity, 'id' | 'created_at' | 'updated_at'>) => void;
  onCancel: () => void;
  defaultType?: Activity['type'];
  defaultContactId?: number | null;
  defaultDealId?: number | null;
}

export function ActivityForm({
  open,
  onSave,
  onCancel,
  defaultType = 'note',
  defaultContactId = null,
  defaultDealId = null,
}: ActivityFormProps) {
  const [form, setForm] = useState({
    type: defaultType,
    contact_id: defaultContactId,
    deal_id: defaultDealId,
    description: '',
    happened_at: '',
    follow_up_date: '',
    done: false,
  });

  if (!open) return null;

  const today = new Date().toISOString().slice(0, 16);
  return (
    <div
      className="overlay"
      role="button"
      aria-label="Close activity"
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
      <div className="card" style={{ maxWidth: 560, margin: '120px auto', padding: 0 }}>
        <div className="card-body" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: 16 }}>Log activity</h2>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="activity-type">Type</label>
              <select
                id="activity-type"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as Activity['type'] })}
              >
                <option value="note">Note</option>
                <option value="call">Call</option>
                <option value="email">Email</option>
              </select>
            </div>
            <div className="field" style={{ gridColumn: 'span 2' }}>
              <label htmlFor="activity-description">Description</label>
              <textarea
                id="activity-description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="activity-happened-at">When it happened</label>
              <input
                id="activity-happened-at"
                type="datetime-local"
                value={form.happened_at || today}
                onChange={(e) => setForm({ ...form, happened_at: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="activity-follow-up-date">Follow-up date (optional)</label>
              <input
                id="activity-follow-up-date"
                type="date"
                value={form.follow_up_date}
                onChange={(e) => setForm({ ...form, follow_up_date: e.target.value })}
              />
            </div>
            <div
              className="field"
              style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 16 }}
            >
              <input
                id="activity-done"
                type="checkbox"
                checked={form.done}
                onChange={(e) => setForm({ ...form, done: e.target.checked })}
              />
              <label
                htmlFor="activity-done"
                style={{ margin: 0, fontWeight: 500, textTransform: 'none', fontSize: '0.95rem' }}
              >
                Mark as done
              </label>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 20 }}>
            <button className="btn btn-outline" onClick={onCancel}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={() => onSave({ ...form, happened_at: form.happened_at || today })}
            >
              Save activity
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
