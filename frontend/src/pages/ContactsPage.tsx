import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { api, Activity, Contact, Organization } from '../lib/api';
import { DataTable, Column } from '../components/DataTable';
import { ConfirmDeleteDialog } from '../components/ConfirmDeleteDialog';
import { ActivityTimeline } from '../components/ActivityTimeline';
import { ActivityForm } from '../components/ActivityForm';

export function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'lead' | 'qualified' | 'customer' | 'all'>(
    'all'
  );
  const [sortKey, setSortKey] = useState('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [, setLoading] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    job_title: '',
    organization_id: null as number | null,
    status: 'lead' as Contact['status'],
  });

  const [delOpen, setDelOpen] = useState(false);
  const [delTarget, setDelTarget] = useState<{ id: number; name: string } | null>(null);
  const [affected, setAffected] = useState<Array<{ label: string; count: number }>>([]);

  const orgName = (id: number | null) => organizations.find((o) => o.id === id)?.name ?? '';

  const columns: Column<Contact>[] = [
    {
      key: 'name',
      label: 'Name',
      sortable: true,
      render: (c) => <Link to={`/contacts/${c.id}`}>{c.name}</Link>,
    },
    { key: 'email', label: 'Email', sortable: true },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (c) => <span className={`badge badge-${c.status}`}>{c.status}</span>,
    },
    {
      key: 'organization_id',
      label: 'Organization',
      render: (c) => orgName(c.organization_id) || '—',
    },
  ];

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setContacts(
        await api.contacts.list(search, statusFilter === 'all' ? undefined : statusFilter)
      );
      setOrganizations(await api.organizations.list());
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setLoading(true);
    try {
      const payload = {
        name: form.name,
        email: form.email || null,
        phone: form.phone || null,
        job_title: form.job_title || null,
        organization_id: form.organization_id,
        status: form.status,
      };
      if (editing) {
        await api.contacts.update(editing.id, payload);
      } else {
        await api.contacts.create(payload);
      }
      setFormOpen(false);
      setEditing(null);
      setForm({
        name: '',
        email: '',
        phone: '',
        job_title: '',
        organization_id: null,
        status: 'lead',
      });
      await load();
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (c: Contact) => {
    setEditing(c);
    setForm({
      name: c.name,
      email: c.email ?? '',
      phone: c.phone ?? '',
      job_title: c.job_title ?? '',
      organization_id: c.organization_id,
      status: c.status,
    });
    setFormOpen(true);
  };

  const handleDeleteClick = async (c: Contact) => {
    try {
      const result = await api.contacts.remove(c.id);
      const counts =
        (result as { affected?: { deals?: number; activities?: number } }).affected ?? {};
      setDelTarget({ id: c.id, name: c.name });
      setAffected([
        { label: 'deal', count: counts.deals ?? 0 },
        { label: 'activity', count: counts.activities ?? 0 },
      ]);
      setDelOpen(true);
    } catch (err) {
      alert('Could not delete: ' + (err as Error).message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!delTarget) return;
    try {
      await api.contacts.remove(delTarget.id, true);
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
          <h1>Contacts</h1>
          <p className="small">Leads, qualified contacts and customers.</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditing(null);
            setForm({
              name: '',
              email: '',
              phone: '',
              job_title: '',
              organization_id: null,
              status: 'lead',
            });
            setFormOpen(true);
          }}
        >
          + Add contact
        </button>
      </div>

      {formOpen && (
        <form onSubmit={handleSave} style={{ marginBottom: 20 }}>
          <div className="card">
            <div className="card-body">
              <h3 style={{ marginBottom: 12 }}>{editing ? 'Edit contact' : 'Add contact'}</h3>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="contact-name">Name</label>
                  <input
                    required
                    id="contact-name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="contact-email">Email</label>
                  <input
                    placeholder="name@example.com"
                    id="contact-email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="contact-phone">Phone</label>
                  <input
                    id="contact-phone"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="contact-job-title">Job title</label>
                  <input
                    id="contact-job-title"
                    value={form.job_title}
                    onChange={(e) => setForm({ ...form, job_title: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="contact-organization">Organization</label>
                  <select
                    id="contact-organization"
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
                  <label htmlFor="contact-status">Status</label>
                  <select
                    id="contact-status"
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as Contact['status'] })
                    }
                  >
                    <option value="lead">Lead</option>
                    <option value="qualified">Qualified</option>
                    <option value="customer">Customer</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                <button className="btn btn-primary" type="submit">
                  Save contact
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
          placeholder="Search by name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'lead' | 'qualified' | 'customer' | 'all')
          }
          style={{
            padding: '8px 12px',
            border: '1px solid var(--line)',
            borderRadius: 10,
            background: 'var(--card)',
          }}
        >
          <option value="all">All statuses</option>
          <option value="lead">Lead</option>
          <option value="qualified">Qualified</option>
          <option value="customer">Customer</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        items={contacts}
        itemId={(c) => c.id}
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
            email: '',
            phone: '',
            job_title: '',
            organization_id: null,
            status: 'lead',
          });
          setFormOpen(true);
        }}
        onEdit={(id) => {
          const c = contacts.find((x) => x.id === id);
          if (c) handleEdit(c);
        }}
        onDelete={(id) => {
          const c = contacts.find((x) => x.id === id);
          if (c) handleDeleteClick(c);
        }}
        addLabel="Add contact"
        emptyMessage="No contacts match your search."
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

export function ContactDetailPage() {
  const { id } = useParams<{ id: string }>();
  const contactId = Number(id);
  const navigate = useNavigate();
  const [detail, setDetail] = useState<{ contact: Contact; activities: Activity[] } | null>(null);
  const [, setLoading] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    job_title: '',
    organization_id: null as number | null,
    status: 'lead' as Contact['status'],
  });

  const [delOpen, setDelOpen] = useState(false);
  const [delTarget, setDelTarget] = useState<{ id: number; name: string } | null>(null);
  const [affected, setAffected] = useState<Array<{ label: string; count: number }>>([]);

  const [activityOpen, setActivityOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setDetail(await api.contacts.get(contactId));
    } finally {
      setLoading(false);
    }
  }, [contactId]);

  useEffect(() => {
    if (contactId) load();
  }, [load, contactId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail?.contact || !form.name.trim()) return;
    setLoading(true);
    try {
      await api.contacts.update(detail.contact.id, {
        name: form.name,
        email: form.email || null,
        phone: form.phone || null,
        job_title: form.job_title || null,
        organization_id: form.organization_id,
        status: form.status,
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

  const handleDeleteClick = async () => {
    if (!detail) return;
    try {
      const result = await api.contacts.remove(detail.contact.id);
      const counts =
        (result as { affected?: { deals?: number; activities?: number } }).affected ?? {};
      setDelTarget({ id: detail.contact.id, name: detail.contact.name });
      setAffected([
        { label: 'deal', count: counts.deals ?? 0 },
        { label: 'activity', count: counts.activities ?? 0 },
      ]);
      setDelOpen(true);
    } catch (err) {
      alert('Could not delete: ' + (err as Error).message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!delTarget) return;
    try {
      await api.contacts.remove(delTarget.id, true);
      setDelOpen(false);
      setDelTarget(null);
      navigate('/contacts');
    } catch (err) {
      alert('Could not delete: ' + (err as Error).message);
    }
  };

  if (!detail) return <div className="page">Loading…</div>;
  const { contact, activities } = detail;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>{contact.name}</h1>
          <p className="small">
            {contact.job_title ?? 'No job title'} · {contact.status} ·
            {contact.organization_id ? (
              <Link to={`/organizations/${contact.organization_id}`}>Organization</Link>
            ) : (
              'No organization'
            )}{' '}
            ·{contact.email ?? 'No email'} · {contact.phone ?? 'No phone'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="btn btn-outline"
            onClick={() => {
              setForm({
                name: contact.name,
                email: contact.email ?? '',
                phone: contact.phone ?? '',
                job_title: contact.job_title ?? '',
                organization_id: contact.organization_id,
                status: contact.status,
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
          <Link to="/contacts" className="btn btn-outline">
            Back to list
          </Link>
        </div>
      </div>

      {formOpen && (
        <form onSubmit={handleSave} style={{ marginBottom: 20 }}>
          <div className="card">
            <div className="card-body">
              <h3 style={{ marginBottom: 12 }}>Edit contact</h3>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="contact-name">Name</label>
                  <input
                    required
                    id="contact-name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="contact-email">Email</label>
                  <input
                    placeholder="name@example.com"
                    id="contact-email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="contact-phone">Phone</label>
                  <input
                    id="contact-phone"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="contact-job-title">Job title</label>
                  <input
                    id="contact-job-title"
                    value={form.job_title}
                    onChange={(e) => setForm({ ...form, job_title: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="contact-organization">Organization</label>
                  <select
                    id="contact-organization"
                    value={String(form.organization_id ?? '')}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        organization_id: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                  >
                    <option value="">None</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="contact-status">Status</label>
                  <select
                    id="contact-status"
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as Contact['status'] })
                    }
                  >
                    <option value="lead">Lead</option>
                    <option value="qualified">Qualified</option>
                    <option value="customer">Customer</option>
                  </select>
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
        defaultContactId={contactId}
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
