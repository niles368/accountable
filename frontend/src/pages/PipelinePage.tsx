import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, Deal } from '../lib/api';
import { formatUSD, expectedRevenue } from '../lib/currency';

const STAGES: string[] = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'];

const todayKey = () => new Date().toISOString().slice(0, 10);

const isLate = (deal: Deal) =>
  deal.stage !== 'Won' &&
  deal.stage !== 'Lost' &&
  !!deal.expected_close_date &&
  deal.expected_close_date < todayKey();

function DealCard({
  deal,
  draggingId,
  onDragStart,
  onDragEnd,
}: {
  deal: Deal;
  draggingId: string | null;
  onDragStart: (e: React.DragEvent, dealId: number) => void;
  onDragEnd: () => void;
}) {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, deal.id)}
      onDragEnd={onDragEnd}
      style={{
        background: '#fff',
        border: '1px solid #d7dde2',
        borderRadius: 10,
        padding: 10,
        marginBottom: 8,
        cursor: 'grab',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        opacity: draggingId === String(deal.id) ? 0.5 : 1,
      }}
    >
      <Link
        to={`/deals/${deal.id}`}
        style={{ color: 'var(--ink)', fontWeight: 600, textDecoration: 'none' }}
      >
        {deal.name}
      </Link>
      <div
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 6 }}
      >
        <span className="money small">{formatUSD(deal.value_cents)}</span>
      </div>
      <div className="small" style={{ color: '#6b7a82' }}>
        {deal.expected_close_date ? (
          <span>
            Expected {new Date(deal.expected_close_date).toLocaleDateString()}
            {isLate(deal) && (
              <span className="text-raspberry" style={{ marginLeft: 6, fontWeight: 700 }}>
                {' '}
                — late
              </span>
            )}
          </span>
        ) : (
          'No close date'
        )}
      </div>
    </div>
  );
}

function PipelineColumn({
  stage,
  deals: stageDeals,
  onDrop,
  adding,
  setAdding,
  form,
  setForm,
  handleSave,
  draggingId,
  onDragStart,
  onDragEnd,
}: {
  stage: string;
  deals: Deal[];
  onDrop: (e: React.DragEvent) => void;
  adding: boolean;
  setAdding: (v: string | null) => void;
  form: { name: string; value_cents: number; expected_close_date: string };
  setForm: (v: { name: string; value_cents: number; expected_close_date: string }) => void;
  handleSave: (e: React.FormEvent) => void;
  draggingId: string | null;
  onDragStart: (e: React.DragEvent, dealId: number) => void;
  onDragEnd: () => void;
}) {
  const { value, expected } = stageDeals.reduce(
    (acc, d) => ({
      value: acc.value + (d.value_cents || 0),
      expected: acc.expected + expectedRevenue(d.value_cents || 0, d.probability || 0),
    }),
    { value: 0, expected: 0 }
  );

  return (
    <div style={{ flex: 1, minWidth: 260 }}>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body" style={{ padding: 12 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 10 }}>
            <span className={`badge badge-${stage.toLowerCase()}`}>{stage}</span>
            <span className="small mono">{formatUSD(value)}</span>
            <span className="small" style={{ color: '#6b7a82' }}>
              · expected {formatUSD(expected)}
            </span>
          </div>
          <div
            className="column"
            onDrop={onDrop}
            onDragOver={(e) => e.preventDefault()}
            style={{ minHeight: 300, padding: 8, borderRadius: 12 }}
          >
            {stageDeals.map((deal) => (
              <DealCard
                key={deal.id}
                deal={deal}
                draggingId={draggingId}
                onDragStart={onDragStart}
                onDragEnd={onDragEnd}
              />
            ))}
            {adding && (
              <form
                onSubmit={handleSave}
                style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}
              >
                <input
                  placeholder="New deal name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  style={{
                    padding: '6px 10px',
                    border: '1px solid #d7dde2',
                    borderRadius: 8,
                    fontSize: '0.95rem',
                  }}
                />
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    type="number"
                    min="0"
                    placeholder="Value"
                    value={form.value_cents}
                    onChange={(e) => setForm({ ...form, value_cents: Number(e.target.value) || 0 })}
                    style={{
                      padding: '6px 8px',
                      border: '1px solid #d7dde2',
                      borderRadius: 8,
                      width: 90,
                    }}
                  />
                  <input
                    type="date"
                    value={form.expected_close_date}
                    onChange={(e) => setForm({ ...form, expected_close_date: e.target.value })}
                    style={{ padding: '6px 8px', border: '1px solid #d7dde2', borderRadius: 8 }}
                  />
                  <button
                    className="btn btn-primary"
                    style={{ padding: '6px 12px', fontSize: '0.85rem' }}
                    type="submit"
                  >
                    Add
                  </button>
                  <button
                    className="btn btn-outline"
                    style={{ padding: '6px 12px', fontSize: '0.85rem' }}
                    type="button"
                    onClick={() => setAdding(null)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
            {!adding && (
              <button
                className="btn btn-sm btn-outline"
                onClick={() => setAdding(stage)}
                style={{ width: '100%', padding: '6px', fontSize: '0.85rem' }}
              >
                + Add deal
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PipelinePage() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [, setLoading] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [addingStage, setAddingStage] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', value_cents: 0, expected_close_date: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setDeals(await api.deals.list());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    (async () => {
      setLoading(true);
      try {
        setDeals(await api.deals.list());
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, []);

  const dealsByStage = (stage: string) =>
    deals.filter((d) => d.stage === stage).sort((a, b) => a.ord - b.ord);

  const handleDragStart = (e: React.DragEvent, dealId: number) => {
    e.dataTransfer.setData('text/plain', String(dealId));
    setDraggingId(String(dealId));
  };

  const handleDragEnd = () => setDraggingId(null);

  const openValue = deals.reduce(
    (s, d) => (d.stage !== 'Won' && d.stage !== 'Lost' ? s + (d.value_cents || 0) : s),
    0
  );
  const openExpected = deals.reduce(
    (s, d) =>
      d.stage !== 'Won' && d.stage !== 'Lost'
        ? s + expectedRevenue(d.value_cents || 0, d.probability || 0)
        : s,
    0
  );

  const handleDrop = async (e: React.DragEvent, targetStage: string) => {
    e.preventDefault();
    const dealId = Number(e.dataTransfer.getData('text/plain'));
    const deal = deals.find((d) => d.id === dealId);
    if (!deal) return;
    try {
      // Build the post-drop layout per column from current state, moving the dragged
      // deal into the target column. Persist both stage and ord via /api/deals/reorder
      // so the order survives a refresh (FR-14).
      const updatedDeals = deals.map((d) => (d.id === dealId ? { ...d, stage: targetStage } : d));
      const byStage: Record<string, number[]> = {};
      for (const s of STAGES) {
        byStage[s] = updatedDeals
          .filter((d) => d.stage === s)
          .sort((a, b) => a.ord - b.ord)
          .map((d) => d.id);
      }
      // The dragged deal lands at the end of the target column (its drop position).
      if (deal.stage !== targetStage) {
        byStage[deal.stage] = byStage[deal.stage].filter((id) => id !== dealId);
      }
      const targetColumn = byStage[targetStage];
      const draggedIdx = targetColumn.indexOf(dealId);
      if (draggedIdx > -1) targetColumn.splice(draggedIdx, 1);
      targetColumn.push(dealId);

      await api.deals.reorder(byStage);
      await load();
    } catch (err) {
      alert('Could not move deal: ' + (err as Error).message);
    }
  };

  const handleSave = async (e: React.FormEvent, stage: string) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setLoading(true);
    try {
      // Don't send probability: let the backend apply the target stage's default
      // (New 10% … Won 100% / Lost 0%) per FR-10.
      await api.deals.create({
        name: form.name,
        organization_id: null,
        contact_id: null,
        stage,
        value_cents: form.value_cents,
        expected_close_date: form.expected_close_date || null,
        actual_close_date: null,
      });
      setAddingStage(null);
      setForm({ name: '', value_cents: 0, expected_close_date: '' });
      await load();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Pipeline</h1>
          <p className="small">
            Deals as cards on a board — one column per stage. Drag a card to another column to
            change its stage.
          </p>
        </div>
        <div className="small" style={{ marginBottom: 16 }}>
          Open pipeline <span className="money">{formatUSD(openValue)}</span> · expected revenue{' '}
          <span className="money">{formatUSD(openExpected)}</span>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
        {STAGES.map((stage) => (
          <PipelineColumn
            key={stage}
            stage={stage}
            deals={dealsByStage(stage)}
            onDrop={(e) => handleDrop(e, stage)}
            adding={addingStage === stage}
            setAdding={setAddingStage}
            form={form}
            setForm={setForm}
            handleSave={(e) => handleSave(e, stage)}
            draggingId={draggingId}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          />
        ))}
      </div>
    </div>
  );
}
