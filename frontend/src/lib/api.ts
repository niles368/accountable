/* Frontend data layer: every read/write goes through the backend JSON API at
   /api/* (NF-3). No direct SQLite access, no separate local database, no
   out-of-sync mock data. */

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? 'http://localhost:8000';

async function request(path: string, options: RequestInit = {}): Promise<Response> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`API ${options.method ?? 'GET'} ${path} failed (${res.status}): ${text}`);
  }
  if (res.status === 204) return res as unknown as Response;
  return res;
}

export async function getJSON<T = unknown>(path: string): Promise<T> {
  const res = await request(path);
  return (await res.json()) as T;
}

export async function postJSON<T = unknown>(path: string, body: unknown): Promise<T> {
  const res = await request(path, { method: 'POST', body: JSON.stringify(body) });
  return (await res.json()) as T;
}

export async function patchJSON<T = unknown>(path: string, body: unknown): Promise<T> {
  const res = await request(path, { method: 'PATCH', body: JSON.stringify(body) });
  return (await res.json()) as T;
}

export async function del(path: string, confirm = false) {
  const url = confirm ? `${path}?confirm=true` : path;
  const res = await request(url, { method: 'DELETE' });
  return res.json();
}

export interface Organization {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Contact {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization_id: number | null;
  status: 'lead' | 'qualified' | 'customer';
  created_at: string;
  updated_at: string;
}

export interface Deal {
  id: number;
  name: string;
  organization_id: number | null;
  contact_id: number | null;
  stage: string;
  value_cents: number;
  probability: number;
  probability_is_default: boolean;
  expected_close_date: string | null;
  actual_close_date: string | null;
  ord: number;
  created_at: string;
  updated_at: string;
}

// Input for creating a deal: probability / probability_is_default are optional
// so the backend applies the target stage's default probability (FR-10).
export interface DealCreateInput extends Omit<
  Deal,
  'id' | 'created_at' | 'updated_at' | 'ord' | 'probability' | 'probability_is_default'
> {
  probability?: number;
  probability_is_default?: boolean;
}

export interface Activity {
  id: number;
  type: 'note' | 'call' | 'email';
  contact_id: number | null;
  deal_id: number | null;
  description: string;
  happened_at: string;
  follow_up_date: string | null;
  done: boolean;
  created_at: string;
  updated_at: string;
}

export interface DashboardActivity {
  id: number;
  type: Activity['type'];
  description: string;
  happened_at: string;
  follow_up_date: string | null;
}

export interface DashboardData {
  kpis: {
    open_deals: number;
    open_pipeline_value_cents: number;
    expected_revenue_cents: number;
    won_revenue_cents: number;
  };
  recent_activity: DashboardActivity[];
  follow_ups: {
    upcoming: DashboardActivity[];
    overdue: DashboardActivity[];
  };
  monthly_won: { month: string; revenue_cents: number }[];
  funnel: { stage: string; value_cents: number }[];
}

export const api = {
  organizations: {
    list: (q?: string) =>
      getJSON<Organization[]>(`/api/organizations${q ? `?q=${encodeURIComponent(q)}` : ''}`),
    create: (body: Omit<Organization, 'id' | 'created_at' | 'updated_at'>) =>
      postJSON('/api/organizations', body),
    get: (id: number) =>
      getJSON<{ organization: Organization; contacts: Contact[]; deals: Deal[] }>(
        `/api/organizations/${id}`
      ),
    update: (id: number, body: Partial<Organization>) =>
      patchJSON(`/api/organizations/${id}`, body),
    remove: (id: number, confirm?: boolean) => del(`/api/organizations/${id}`, confirm),
  },
  contacts: {
    list: (q?: string, status?: string) => {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (status) params.set('status', status);
      return getJSON<Contact[]>(`/api/contacts?${params.toString()}`);
    },
    create: (body: Omit<Contact, 'id' | 'created_at' | 'updated_at'>) =>
      postJSON('/api/contacts', body),
    get: (id: number) =>
      getJSON<{ contact: Contact; activities: Activity[] }>(`/api/contacts/${id}`),
    update: (id: number, body: Partial<Contact>) => patchJSON(`/api/contacts/${id}`, body),
    remove: (id: number, confirm?: boolean) => del(`/api/contacts/${id}`, confirm),
  },
  deals: {
    list: (q?: string, stage?: string) => {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (stage) params.set('stage', stage);
      return getJSON<Deal[]>(`/api/deals?${params.toString()}`);
    },
    create: (body: DealCreateInput) => postJSON('/api/deals', body),
    get: (id: number) => getJSON<{ deal: Deal; activities: Activity[] }>(`/api/deals/${id}`),
    update: (id: number, body: Partial<Deal>) => patchJSON(`/api/deals/${id}`, body),
    remove: (id: number, confirm?: boolean) => del(`/api/deals/${id}`, confirm),
    reorder: (byStage: Record<string, number[]>) => postJSON('/api/deals/reorder', byStage),
  },
  activities: {
    list: (contactId?: number, dealId?: number) => {
      const params = new URLSearchParams();
      if (contactId !== undefined) params.set('contact_id', String(contactId));
      if (dealId !== undefined) params.set('deal_id', String(dealId));
      return getJSON<Activity[]>(`/api/activities?${params.toString()}`);
    },
    create: (body: Omit<Activity, 'id' | 'created_at' | 'updated_at'>) =>
      postJSON('/api/activities', body),
    update: (id: number, body: Partial<Activity>) => patchJSON(`/api/activities/${id}`, body),
    remove: (id: number, confirm?: boolean) => del(`/api/activities/${id}`, confirm),
  },
  dashboard: () => getJSON<DashboardData>('/api/dashboard'),
  seed: () => postJSON('/api/seed', {}),
};
