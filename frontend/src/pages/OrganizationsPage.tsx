import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import { api, Contact, Deal, Organization } from '../lib/api';
import { formatUSD } from '../lib/currency';
import { DataTable } from '../components/DataTable';
import { ConfirmDeleteDialog } from '../components/ConfirmDeleteDialog';
import { Column } from '../components/DataTable';

const columns: Column<Organization>[] = [
  {
    key: 'name',
    label: 'Name',
    sortable: true,
    render: (o) => <Link to={`/organizations/${o.id}`}>{o.name}</Link>,
  },
  { key: 'industry', label: 'Industry', sortable: true },
  {
    key: 'created_at',
    label: 'Added',
    sortable: true,
    render: (o) => (
      <span className="mono small">{new Date(o.created_at).toLocaleDateString()}</span>
    ),
  },
];

export function OrganizationsPage() {
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [, setLoading] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Organization | null>(null);
  const [form, setForm] = useState({ name: '', website: '', industry: '', notes: '' });

  // Delete confirmation state
  const [delOpen, setDelOpen] = useState(false);
  const [delTarget, setDelTarget] = useState<{ id: number; name: string } | null>(null);
  const [affected, setAffected] = useState<Array<{ label: string; count: number }>>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setOrgs(await api.organizations.list(search));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    let ignore = false;
    (async () => {
      setLoading(true);
      try {
        setOrgs(await api.organizations.list(search));
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setLoading(true);
    try {
      if (editing) {
        await api.organizations.update(editing.id, {
          name: form.name,
          website: form.website,
          industry: form.industry,
          notes: form.notes,
        });
      } else {
        await api.organizations.create({
          name: form.name,
          website: form.website,
          industry: form.industry,
          notes: form.notes,
        });
      }
      setFormOpen(false);
      setEditing(null);
      setForm({ name: '', website: '', industry: '', notes: '' });
      await load();
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (org: Organization) => {
    setEditing(org);
    setForm({
      name: org.name,
      website: org.website ?? '',
      industry: org.industry ?? '',
      notes: org.notes ?? '',
    });
    setFormOpen(true);
  };

  const handleDeleteClick = async (org: Organization) => {
    try {
      const result = await api.organizations.remove(org.id);
      const counts =
        (result as { affected?: { contacts?: number; deals?: number } }).affected ?? {};
      setDelTarget({ id: org.id, name: org.name });
      setAffected([
        { label: 'contact', count: counts.contacts ?? 0 },
        { label: 'deal', count: counts.deals ?? 0 },
      ]);
      setDelOpen(true);
    } catch (err) {
      alert('Could not delete: ' + (err as Error).message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!delTarget) return;
    try {
      await api.organizations.remove(delTarget.id, true);
      setDelOpen(false);
      setDelTarget(null);
      await load();
    } catch (err) {
      alert('Could not delete: ' + (err as Error).message);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Organizations</h1>
          <p className="small">The companies we do business with.</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditing(null);
            setForm({ name: '', website: '', industry: '', notes: '' });
            setFormOpen(true);
          }}
        >
          + Add organization
        </button>
      </div>

      {formOpen && (
        <form onSubmit={handleSave} style={{ marginBottom: 20 }}>
          <div className="card">
            <div className="card-body">
              <h3 style={{ marginBottom: 12 }}>
                {editing ? 'Edit organization' : 'Add organization'}
              </h3>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="org-name">Name</label>
                  <input
                    id="org-name"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="org-website">Website</label>
                  <input
                    id="org-website"
                    placeholder="https://example.com"
                    value={form.website}
                    onChange={(e) => setForm({ ...form, website: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="org-industry">Industry</label>
                  <input
                    id="org-industry"
                    placeholder="e.g. Technology"
                    value={form.industry}
                    onChange={(e) => setForm({ ...form, industry: e.target.value })}
                  />
                </div>
                <div className="field" style={{ gridColumn: 'span 2' }}>
                  <label htmlFor="org-notes">Notes</label>
                  <textarea
                    id="org-notes"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                <button className="btn btn-primary" type="submit">
                  Save organization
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

      <DataTable
        columns={columns}
        items={orgs}
        itemId={(o) => o.id}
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
          setForm({ name: '', website: '', industry: '', notes: '' });
          setFormOpen(true);
        }}
        onEdit={(id) => {
          const o = orgs.find((x) => x.id === id);
          if (o) handleEdit(o);
        }}
        onDelete={(id) => {
          const o = orgs.find((x) => x.id === id);
          if (o) handleDeleteClick(o);
        }}
        addLabel="Add organization"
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

export function OrganizationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const orgId = Number(id);
  const navigate = useNavigate();
  const [detail, setDetail] = useState<{
    organization: Organization;
    contacts: Contact[];
    deals: Deal[];
  } | null>(null);
  const [, setLoading] = useState(false);

  // Add / edit form state
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({ name: '', website: '', industry: '', notes: '' });

  // Delete confirmation state
  const [delOpen, setDelOpen] = useState(false);
  const [delTarget, setDelTarget] = useState<{ id: number; name: string } | null>(null);
  const [affected, setAffected] = useState<Array<{ label: string; count: number }>>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setDetail(await api.organizations.get(orgId));
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    if (!orgId) return;
    let ignore = false;
    (async () => {
      setLoading(true);
      try {
        setDetail(await api.organizations.get(orgId));
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [orgId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail?.organization || !form.name.trim()) return;
    setLoading(true);
    try {
      await api.organizations.update(detail.organization.id, {
        name: form.name,
        website: form.website,
        industry: form.industry,
        notes: form.notes,
      });
      setFormOpen(false);
      setForm({ name: '', website: '', industry: '', notes: '' });
      await load();
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = async () => {
    if (!detail) return;
    try {
      const result = await api.organizations.remove(detail.organization.id);
      const counts =
        (result as { affected?: { contacts?: number; deals?: number } }).affected ?? {};
      setDelTarget({ id: detail.organization.id, name: detail.organization.name });
      setAffected([
        { label: 'contact', count: counts.contacts ?? 0 },
        { label: 'deal', count: counts.deals ?? 0 },
      ]);
      setDelOpen(true);
    } catch (err) {
      alert('Could not delete: ' + (err as Error).message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!delTarget) return;
    try {
      await api.organizations.remove(delTarget.id, true);
      setDelOpen(false);
      setDelTarget(null);
      navigate('/organizations');
    } catch (err) {
      alert('Could not delete: ' + (err as Error).message);
    }
  };

  if (!detail) return <div className="page">Loading…</div>;
  const { organization, contacts, deals: orgDeals } = detail;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>{organization.name}</h1>
          <p className="small">
            {organization.industry ?? 'No industry recorded'} ·{' '}
            {organization.website ?? 'No website recorded'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="btn btn-outline"
            onClick={() => {
              setForm({
                name: organization.name,
                website: organization.website ?? '',
                industry: organization.industry ?? '',
                notes: organization.notes ?? '',
              });
              setFormOpen(true);
            }}
          >
            Edit
          </button>
          <button className="btn btn-danger" onClick={handleDeleteClick}>
            Delete
          </button>
          <Link to="/organizations" className="btn btn-outline">
            Back to list
          </Link>
        </div>
      </div>

      {formOpen && (
        <form onSubmit={handleSave} style={{ marginBottom: 20 }}>
          <div className="card">
            <div className="card-body">
              <h3 style={{ marginBottom: 12 }}>Edit organization</h3>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="org-detail-name">Name</label>
                  <input
                    id="org-detail-name"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="org-detail-website">Website</label>
                  <input
                    id="org-detail-website"
                    placeholder="https://example.com"
                    value={form.website}
                    onChange={(e) => setForm({ ...form, website: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="org-detail-industry">Industry</label>
                  <input
                    id="org-detail-industry"
                    placeholder="e.g. Technology"
                    value={form.industry}
                    onChange={(e) => setForm({ ...form, industry: e.target.value })}
                  />
                </div>
                <div className="field" style={{ gridColumn: 'span 2' }}>
                  <label htmlFor="org-detail-notes">Notes</label>
                  <textarea
                    id="org-detail-notes"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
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

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginTop: 20 }}>
        <div className="card">
          <div className="card-body">
            <h2
              style={{
                fontSize: '1rem',
                marginBottom: 12,
                color: '#6b7a82',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Contacts ({contacts.length})
            </h2>
            {contacts.length === 0 ? (
              <p style={{ color: '#6b7a82' }}>No contacts yet.</p>
            ) : (
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {contacts.map((c) => (
                  <li key={c.id} style={{ padding: 10, borderBottom: '1px solid #f0f4f6' }}>
                    <Link
                      to={`/contacts/${c.id}`}
                      style={{ color: 'var(--ink)', fontWeight: 600, textDecoration: 'none' }}
                    >
                      {c.name}
                    </Link>
                    <div className="small" style={{ color: '#6b7a82' }}>
                      {c.job_title ?? ''} ·{' '}
                      <span
                        className={`badge badge-${c.status}`}
                        style={{ marginLeft: 6, fontSize: '0.75rem' }}
                      >
                        {c.status}
                      </span>
                    </div>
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
                color: '#6b7a82',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Deals ({orgDeals.length})
            </h2>
            {orgDeals.length === 0 ? (
              <p style={{ color: '#6b7a82' }}>No deals yet.</p>
            ) : (
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {orgDeals.map((d) => (
                  <li key={d.id} style={{ padding: 10, borderBottom: '1px solid #f0f4f6' }}>
                    <Link
                      to={`/deals/${d.id}`}
                      style={{ color: 'var(--ink)', fontWeight: 600, textDecoration: 'none' }}
                    >
                      {d.name}
                    </Link>
                    <div className="small" style={{ color: '#6b7a82' }}>
                      <span
                        className={`badge badge-${d.stage.toLowerCase()}`}
                        style={{ marginRight: 6, fontSize: '0.75rem' }}
                      >
                        {d.stage}
                      </span>
                      {formatUSD(d.value_cents)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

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
