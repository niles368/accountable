import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { api, Activity, Contact, Deal, DealCreateInput, Organization } from '../lib/api';
import { formatUSD } from '../lib/currency';
import { DataTable, Column } from '../components/DataTable';
import { ConfirmDeleteDialog } from '../components/ConfirmDeleteDialog';
import { ActivityTimeline } from '../components/ActivityTimeline';
import { ActivityForm } from '../components/ActivityForm';

const STAGE_ORDER: string[] = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'];

export function DealsPage() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [allContacts, setAllContacts] = useState<Contact[]>([]);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string | 'all'>('all');
  const [sortKey, setSortKey] = useState('ord');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [, setLoading] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Deal | null>(null);
  const [form, setForm] = useState({
    name: '',
    organization_id: null as number | null,
    contact_id: null as number | null,
    stage: 'New',
    value_cents: 0,
    probability: 10,
    expected_close_date: '',
    actual_close_date: '',
  });

  const [delOpen, setDelOpen] = useState(false);
  const [delTarget, setDelTarget] = useState<{ id: number; name: string } | null>(null);
  const [affected, setAffected] = useState<Array<{ label: string; count: number }>>([]);

  const orgName = (id: number | null) => organizations.find((o) => o.id === id)?.name ?? '';

  const columns: Column<Deal>[] = [
    {
      key: 'name',
      label: 'Name',
      sortable: true,
      render: (d) => <Link to={`/deals/${d.id}`}>{d.name}</Link>,
    },
    {
      key: 'stage',
      label: 'Stage',
      sortable: true,
      render: (d) => <span className={`badge badge-${d.stage.toLowerCase()}`}>{d.stage}</span>,
    },
    {
      key: 'value_cents',
      label: 'Value (USD)',
      sortable: true,
      render: (d) => <span className="money">{formatUSD(d.value_cents)}</span>,
    },
    {
      key: 'expected_close_date',
      label: 'Expected close',
      sortable: true,
      render: (d) =>
        d.expected_close_date ? new Date(d.expected_close_date).toLocaleDateString() : '—',
    },
    {
      key: 'organization_id',
      label: 'Organization',
      render: (d) => orgName(d.organization_id) || '—',
    },
  ];

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setDeals(await api.deals.list(search, stageFilter === 'all' ? undefined : stageFilter));
      setOrganizations(await api.organizations.list());
      setAllContacts(await api.contacts.list());
    } finally {
      setLoading(false);
    }
  }, [search, stageFilter]);

  useEffect(() => {
    let ignore = false;
    (async () => {
      setLoading(true);
      try {
        setDeals(await api.deals.list(search, stageFilter === 'all' ? undefined : stageFilter));
        setOrganizations(await api.organizations.list());
        setAllContacts(await api.contacts.list());
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [search, stageFilter]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const stage = form.stage;
    setLoading(true);
    try {
      const basePayload: DealCreateInput = {
        name: form.name,
        organization_id: form.organization_id,
        contact_id: form.contact_id,
        stage,
        value_cents: form.value_cents,
        expected_close_date: form.expected_close_date || null,
        actual_close_date: form.actual_close_date || null,
      };
      if (editing) {
        basePayload.probability = form.probability;
        basePayload.probability_is_default = false;
        await api.deals.update(editing.id, basePayload);
      } else {
        // 建立時不傳 probability，讓後端套用階段預設機率（FR-10）。
        await api.deals.create(basePayload);
      }
      setFormOpen(false);
      setEditing(null);
      setForm({
        name: '',
        organization_id: null,
        contact_id: null,
        stage: 'New',
        value_cents: 0,
        probability: 10,
        expected_close_date: '',
        actual_close_date: '',
      });
      await load();
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (d: Deal) => {
    setEditing(d);
    setForm({
      name: d.name,
      organization_id: d.organization_id,
      contact_id: d.contact_id,
      stage: d.stage,
      value_cents: d.value_cents,
      probability: d.probability,
      expected_close_date: d.expected_close_date || '',
      actual_close_date: d.actual_close_date || '',
    });
    setFormOpen(true);
  };

  const handleDeleteClick = async (d: Deal) => {
    try {
      const result = await api.deals.remove(d.id);
      const counts = (result as { affected?: { activities?: number } }).affected ?? {};
      setDelTarget({ id: d.id, name: d.name });
      setAffected([{ label: 'activity', count: counts.activities ?? 0 }]);
      setDelOpen(true);
    } catch (err) {
      alert('Could not delete: ' + (err as Error).message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!delTarget) return;
    try {
      await api.deals.remove(delTarget.id, true);
      setDelOpen(false);
      setDelTarget(null);
      await load();
    } catch (err) {
      alert('Could not delete: ' + (err as Error).message);
    }
  };

  const stageOptions = STAGE_ORDER.map((s) => ({ value: s, label: s }));

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Deals</h1>
          <p className="small">Potential sales with stage, value and expected close date.</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditing(null);
            setForm({
              name: '',
              organization_id: null,
              contact_id: null,
              stage: 'New',
              value_cents: 0,
              probability: 10,
              expected_close_date: '',
              actual_close_date: '',
            });
            setFormOpen(true);
          }}
        >
          + Add deal
        </button>
      </div>

      {formOpen && (
        <form onSubmit={handleSave} style={{ marginBottom: 20 }}>
          <div className="card">
            <div className="card-body">
              <h3 style={{ marginBottom: 12 }}>{editing ? 'Edit deal' : 'Add deal'}</h3>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="deal-name">Name</label>
                  <input
                    id="deal-name"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="deal-organization">Organization</label>
                  <select
                    id="deal-organization"
                    value={String(form.organization_id ?? '')}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        organization_id: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                  >
                    <option value="">None</option>
                    {organizations.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="deal-contact">Main contact</label>
                  <select
                    id="deal-contact"
                    value={String(form.contact_id ?? '')}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        contact_id: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                  >
                    <option value="">None</option>
                    {allContacts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="deal-stage">Stage</label>
                  <select
                    id="deal-stage"
                    value={form.stage}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        stage: e.target.value as
                          'New' | 'Qualified' | 'Proposal' | 'Negotiation' | 'Won' | 'Lost',
                      })
                    }
                  >
                    {stageOptions.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="deal-value">Value (USD)</label>
                  <input
                    id="deal-value"
                    type="number"
                    min="0"
                    value={form.value_cents}
                    onChange={(e) => setForm({ ...form, value_cents: Number(e.target.value) || 0 })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="deal-probability">Probability of close (%)</label>
                  <input
                    id="deal-probability"
                    type="number"
                    min="0"
                    max="100"
                    value={form.probability}
                    onChange={(e) => setForm({ ...form, probability: Number(e.target.value) || 0 })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="deal-expected-close">Expected close date</label>
                  <input
                    id="deal-expected-close"
                    type="date"
                    value={form.expected_close_date}
                    onChange={(e) => setForm({ ...form, expected_close_date: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                <button className="btn btn-primary" type="submit">
                  Save deal
                </button>
                <button
                  className="btn btn-outline"
                  type="button"
                  onClick={() => {
                    setFormOpen(false);
                    setEditing(null);
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          marginBottom: 16,
          flexWrap: 'wrap',
        }}
      >
        <input
          className="search"
          placeholder="Search by name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          style={{
            padding: '8px 12px',
            border: '1px solid #d7dde2',
            borderRadius: 10,
            background: '#fff',
          }}
        >
          <option value="all">All stages</option>
          {stageOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        items={deals}
        itemId={(d) => d.id}
        search={search}
        sortKey={sortKey}
        sortDir={sortDir}
        onSearch={setSearch}
        onSort={(key, dir) => {
          setSortKey(key);
          setSortDir(dir as 'asc' | 'desc');
        }}
        onAdd={() => {
          setEditing(null);
          setForm({
            name: '',
            organization_id: null,
            contact_id: null,
            stage: 'New',
            value_cents: 0,
            probability: 10,
            expected_close_date: '',
            actual_close_date: '',
          });
          setFormOpen(true);
        }}
        onEdit={(id) => {
          const d = deals.find((x) => x.id === id);
          if (d) handleEdit(d);
        }}
        onDelete={(id) => {
          const d = deals.find((x) => x.id === id);
          if (d) handleDeleteClick(d);
        }}
        addLabel="Add deal"
        emptyMessage="No deals match your search."
      />

      <ConfirmDeleteDialog
        open={delOpen}
        recordName={delTarget ? delTarget.name : ''}
        affected={affected}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setDelOpen(false);
          setDelTarget(null);
        }}
      />
    </>
  );
}

export function DealDetailPage() {
  const { id } = useParams<{ id: string }>();
  const dealId = Number(id);
  const navigate = useNavigate();
  const [detail, setDetail] = useState<{ deal: Deal; activities: Activity[] } | null>(null);
  const [, setLoading] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    organization_id: null as number | null,
    contact_id: null as number | null,
    value_cents: 0,
    probability: 10,
    expected_close_date: '',
    actual_close_date: '',
  });

  const [delOpen, setDelOpen] = useState(false);
  const [delTarget, setDelTarget] = useState<{ id: number; name: string } | null>(null);
  const [affected, setAffected] = useState<Array<{ label: string; count: number }>>([]);

  const [activityOpen, setActivityOpen] = useState(false);
  const [stageDropdownOpen, setStageDropdownOpen] = useState(false);

  const STAGE_ORDER: string[] = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'];

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setDetail(await api.deals.get(dealId));
    } finally {
      setLoading(false);
    }
  }, [dealId]);

  useEffect(() => {
    if (!dealId) return;
    let ignore = false;
    (async () => {
      setLoading(true);
      try {
        setDetail(await api.deals.get(dealId));
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [dealId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail?.deal || !form.name.trim()) return;
    setLoading(true);
    try {
      await api.deals.update(detail.deal.id, {
        name: form.name,
        organization_id: form.organization_id,
        contact_id: form.contact_id,
        value_cents: form.value_cents,
        probability: form.probability,
        expected_close_date: form.expected_close_date || null,
        actual_close_date: form.actual_close_date || null,
      });
      setFormOpen(false);
      await load();
    } finally {
      setLoading(false);
    }
  };

  const handleSaveActivity = async (
    activity: Omit<Activity, 'id' | 'created_at' | 'updated_at'>
  ) => {
    try {
      await api.activities.create(activity);
      setActivityOpen(false);
      await load();
    } catch (err) {
      alert('Could not log activity: ' + (err as Error).message);
    }
  };

  const handleStageChange = async (next: string) => {
    if (!detail?.deal || next === detail.deal.stage) return;
    try {
      await api.deals.update(dealId, { stage: next });
      setStageDropdownOpen(false);
      await load();
    } catch (err) {
      alert('Could not move stage: ' + (err as Error).message);
    }
  };

  const handleDeleteClick = async () => {
    if (!detail) return;
    try {
      const result = await api.deals.remove(detail.deal.id);
      const counts = (result as { affected?: { activities?: number } }).affected ?? {};
      setDelTarget({ id: detail.deal.id, name: detail.deal.name });
      setAffected([{ label: 'activity', count: counts.activities ?? 0 }]);
      setDelOpen(true);
    } catch (err) {
      alert('Could not delete: ' + (err as Error).message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!delTarget) return;
    try {
      await api.deals.remove(delTarget.id, true);
      setDelOpen(false);
      setDelTarget(null);
      navigate('/deals');
    } catch (err) {
      alert('Could not delete: ' + (err as Error).message);
    }
  };

  if (!detail) return <div className="page">Loading…</div>;
  const { deal, activities } = detail;
  const late =
    deal.stage !== 'Won' &&
    deal.stage !== 'Lost' &&
    deal.expected_close_date &&
    new Date(deal.expected_close_date) < new Date(new Date().setHours(0, 0, 0, 0));

  return (
    <>
      <div className="page-header">
        <div>
          <h1>{deal.name}</h1>
          <p className="small">
            <span className={`badge badge-${deal.stage.toLowerCase()}`}>{deal.stage}</span>{' '}
            {formatUSD(deal.value_cents)} · {deal.probability}% close probability ·{' '}
            {deal.expected_close_date
              ? new Date(deal.expected_close_date).toLocaleDateString()
              : 'No expected close date'}
            {late && (
              <span className="text-raspberry" style={{ marginLeft: 8, fontWeight: 700 }}>
                Late
              </span>
            )}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {deal.organization_id && (
            <Link to={`/organizations/${deal.organization_id}`} className="btn btn-outline">
              Organization
            </Link>
          )}
          {deal.contact_id && (
            <Link to={`/contacts/${deal.contact_id}`} className="btn btn-outline">
              Main contact
            </Link>
          )}
          <button
            className="btn btn-outline"
            onClick={() => {
              setForm({
                name: deal.name,
                organization_id: deal.organization_id,
                contact_id: deal.contact_id,
                value_cents: deal.value_cents,
                probability: deal.probability,
                expected_close_date: deal.expected_close_date || '',
                actual_close_date: deal.actual_close_date || '',
              });
              setFormOpen(true);
            }}
          >
            Edit
          </button>
          <button className="btn btn-danger" onClick={handleDeleteClick}>
            Delete
          </button>
          <button className="btn btn-sea" onClick={() => setActivityOpen(true)}>
            Log activity
          </button>
          <button
            className="btn btn-outline"
            onClick={() => setStageDropdownOpen(!stageDropdownOpen)}
          >
            Move stage
          </button>
          <Link to="/deals" className="btn btn-outline">
            Back to list
          </Link>
        </div>
      </div>

      {stageDropdownOpen && (
        <div className="card" style={{ display: 'inline-block', marginTop: 8 }}>
          <div className="card-body" style={{ padding: 12 }}>
            <div className="small" style={{ color: '#6b7a82', marginBottom: 8 }}>
              Move to stage (probability updates automatically)
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {STAGE_ORDER.map((s) => (
                <button
                  key={s}
                  className={`btn btn-sm btn-outline ${s === deal.stage ? 'btn-sea' : ''}`}
                  onClick={() => handleStageChange(s)}
                  style={{ padding: '6px 12px' }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {formOpen && (
        <form onSubmit={handleSave} style={{ marginBottom: 20 }}>
          <div className="card">
            <div className="card-body">
              <h3 style={{ marginBottom: 12 }}>Edit deal</h3>
              <div className="form-grid">
                <div className="field">
                  <label>Name</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Value (USD)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.value_cents}
                    onChange={(e) => setForm({ ...form, value_cents: Number(e.target.value) || 0 })}
                  />
                </div>
                <div className="field">
                  <label>Probability of close (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={form.probability}
                    onChange={(e) => setForm({ ...form, probability: Number(e.target.value) || 0 })}
                  />
                </div>
                <div className="field">
                  <label>Expected close date</label>
                  <input
                    type="date"
                    value={form.expected_close_date}
                    onChange={(e) => setForm({ ...form, expected_close_date: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Actual close date</label>
                  <input
                    type="date"
                    value={form.actual_close_date}
                    onChange={(e) => setForm({ ...form, actual_close_date: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                <button className="btn btn-primary" type="submit">
                  Save changes
                </button>
                <button
                  className="btn btn-outline"
                  type="button"
                  onClick={() => {
                    setFormOpen(false);
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      <ActivityTimeline activities={activities} />

      <ActivityForm
        open={activityOpen}
        defaultDealId={dealId}
        onSave={handleSaveActivity}
        onCancel={() => setActivityOpen(false)}
      />

      <ConfirmDeleteDialog
        open={delOpen}
        recordName={delTarget ? delTarget.name : ''}
        affected={affected}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setDelOpen(false);
          setDelTarget(null);
        }}
      />
    </>
  );
}
