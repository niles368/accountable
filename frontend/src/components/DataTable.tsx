import { useState } from 'react';

export interface Column<T> {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (item: T) => React.ReactNode;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  items: T[];
  itemId: (item: T) => string | number;
  search: string;
  sortKey: string;
  sortDir: string;
  onSearch: (q: string) => void;
  onSort: (key: string, dir: string) => void;
  onAdd: () => void;
  onEdit: (id: string | number) => void;
  onDelete: (id: string | number) => void;
  addLabel?: string;
  emptyMessage?: string;
}

export function DataTable<T>({
  columns,
  items,
  itemId,
  search,
  sortKey,
  sortDir,
  onSearch,
  onSort,
  onAdd,
  onEdit,
  onDelete,
  addLabel = 'Add',
  emptyMessage = 'No records yet.',
}: DataTableProps<T>) {
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | number | null>(null);

  const valueOf = (item: T, key: string): unknown => (item as Record<string, unknown>)[key];

  const handleDelete = (e: React.MouseEvent, id: string | number) => {
    e.stopPropagation();
    setDeleteConfirmId(id);
  };

  return (
    <div className="card">
      <div className="card-body" style={{ paddingBottom: 16 }}>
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
            placeholder="Search…"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
          />
          <button className="btn btn-primary" onClick={onAdd}>
            + {addLabel}
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {columns.map((col) => {
                  const handleSort = () =>
                    onSort(col.key, sortKey === col.key && sortDir === 'asc' ? 'desc' : 'asc');
                  return (
                    <th
                      key={col.key}
                      onClick={col.sortable ? handleSort : undefined}
                      style={{ cursor: col.sortable ? 'pointer' : 'default' }}
                    >
                      {col.label}
                      {col.sortable && <span className="sort"> ↕</span>}
                    </th>
                  );
                })}
                <th style={{ width: 220, textAlign: 'right' }} />
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length + 1}
                    style={{ textAlign: 'center', color: 'var(--muted)', padding: 32 }}
                  >
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const id = itemId(item);
                  return (
                    <tr key={String(id)}>
                      {columns.map((col) => (
                        <td key={col.key}>
                          {col.render ? col.render(item) : String(valueOf(item, col.key) ?? '')}
                        </td>
                      ))}
                      <td style={{ textAlign: 'right' }}>
                        {deleteConfirmId === id ? (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              className="btn btn-sm btn-danger"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDelete(id);
                              }}
                              style={{ padding: '4px 10px' }}
                            >
                              Delete
                            </button>
                            <button
                              className="btn btn-sm btn-outline"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteConfirmId(null);
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              className="btn btn-sm btn-outline"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEdit(id);
                              }}
                              style={{ marginRight: 6, padding: '4px 10px' }}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-sm btn-outline"
                              onClick={(e) => handleDelete(e, id)}
                              style={{ padding: '4px 10px' }}
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
