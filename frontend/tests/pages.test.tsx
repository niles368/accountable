import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DashboardPage } from '../src/pages/DashboardPage';
import { PipelinePage } from '../src/pages/PipelinePage';
import { api, type Deal } from '../src/lib/api';

// jsdom lacks ResizeObserver, which recharts' ResponsiveContainer uses.
if (!(globalThis as Record<string, unknown>).ResizeObserver) {
  (globalThis as Record<string, unknown>).ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

vi.mock('../src/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/api')>();
  return {
    ...actual,
    api: {
      ...actual.api,
      dashboard: vi.fn(),
      deals: {
        ...actual.api.deals,
        list: vi.fn(),
      },
    },
  };
});

const dashboardData = {
  kpis: {
    open_deals: 1,
    open_pipeline_value_cents: 10_000,
    expected_revenue_cents: 7_000,
    won_revenue_cents: 5_000,
  },
  recent_activity: [
    {
      id: 1,
      type: 'note' as const,
      description: 'Hello world',
      happened_at: '2026-12-29T10:00:00Z',
      follow_up_date: null,
    },
  ],
  follow_ups: { upcoming: [], overdue: [] },
  monthly_won: [],
  funnel: [{ stage: 'New', value_cents: 1000 }],
};

const deal: Deal = {
  id: 1,
  name: 'D',
  stage: 'New',
  value_cents: 1000,
  probability: 10,
  probability_is_default: true,
  expected_close_date: null,
  actual_close_date: null,
  organization_id: null,
  contact_id: null,
  ord: 0,
  created_at: '',
  updated_at: '',
};

describe('pages use theme tokens', () => {
  afterEach(() => {
    vi.clearAllMocks();
    cleanup();
  });

  test('DashboardPage colors and borders are theme tokens', async () => {
    vi.mocked(api.dashboard).mockResolvedValue(dashboardData);
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    await waitFor(() => screen.getByText('Open deals'));

    expect(screen.getByText('Open deals').style.color).toBe('var(--muted)');
    expect(screen.getByText('Deals not yet won or lost').style.color).toBe('var(--muted)');
    expect(screen.getByText('Hello world').closest('li')!.style.borderBottom).toBe(
      '1px solid var(--line)'
    );
    expect(screen.getByText('Hello world').style.color).toBe('var(--ink-soft)');
  });

  test('PipelinePage card and column colors are theme tokens', async () => {
    vi.mocked(api.deals.list).mockResolvedValue([deal]);
    render(
      <MemoryRouter>
        <PipelinePage />
      </MemoryRouter>
    );

    await waitFor(() => screen.getByText('D'));

    const card = screen.getByText('D').closest('[draggable]');
    expect(card?.style.background).toBe('var(--card)');
    expect(card?.style.border).toBe('1px solid var(--line)');
    expect(screen.getByText('· expected $1.00').style.color).toBe('var(--muted)');
  });
});
