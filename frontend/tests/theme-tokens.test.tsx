import { afterEach, describe, expect, test } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { DataTable } from '../src/components/DataTable';
import { ConfirmDeleteDialog } from '../src/components/ConfirmDeleteDialog';
import { ActivityTimeline } from '../src/components/ActivityTimeline';
import { ActivityForm } from '../src/components/ActivityForm';

type Org = { id: number; name: string; industry: string };

describe('theme tokens', () => {
  afterEach(cleanup);

  test('DataTable empty state uses var(--muted)', () => {
    const columns = [{ key: 'name', label: 'Name' }];
    const items: Org[] = [];
    render(
      <DataTable<Org>
        columns={columns}
        items={items}
        itemId={(o) => o.id}
        search=""
        sortKey="name"
        sortDir="asc"
        onSearch={() => {}}
        onSort={() => {}}
        onAdd={() => {}}
        onEdit={() => {}}
        onDelete={() => {}}
        emptyMessage="No records yet."
      />
    );
    const cell = screen.getByText('No records yet.').closest('td');
    expect(cell?.style.color).toBe('var(--muted)');
  });

  test('ConfirmDeleteDialog uses var(--muted) and var(--ink-soft)', () => {
    render(
      <ConfirmDeleteDialog
        open
        recordName="Acme"
        affected={[]}
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );
    const description = screen.getByText(/This will remove the record/);
    expect(description.style.color).toBe('var(--muted)');
    const list = screen.getByRole('list');
    expect(list.style.color).toBe('var(--ink-soft)');
  });

  test('ActivityTimeline uses theme tokens', () => {
    const activities = [
      {
        id: 1,
        type: 'note' as const,
        contact_id: null,
        deal_id: null,
        description: 'Hello world',
        happened_at: '2026-12-29T10:00:00Z',
        follow_up_date: null,
        done: false,
        created_at: '2026-12-29T10:00:00Z',
        updated_at: '2026-12-29T10:00:00Z',
      },
    ];
    render(<ActivityTimeline activities={activities} />);
    expect(screen.getByText('Timeline').closest('h2')!.style.color).toBe('var(--muted)');

    const item = screen.getByText('Hello world').closest('li');
    expect(item?.style.borderLeft).toBe('3px solid var(--line)');
    expect(item?.querySelector('p')!.style.color).toBe('var(--ink-soft)');
  });

  test('ActivityForm renders when open (overlay backdrop comes from CSS token)', () => {
    render(<ActivityForm open onSave={() => {}} onCancel={() => {}} />);
    expect(screen.getByText('Log activity')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Save activity' })).toBeTruthy();
  });
});
