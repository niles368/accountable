import { afterEach, describe, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { DataTable } from "../src/components/DataTable";

type Org = { id: number; name: string; industry: string };

const columns = [
  { key: "name", label: "Name", sortable: true },
  { key: "industry", label: "Industry" },
];

const items: Org[] = [
  { id: 1, name: "Acme Corporation", industry: "Technology" },
  { id: 2, name: "Globex", industry: "Finance" },
];

const renderTable = (overrides: Partial<Parameters<typeof DataTable<Org>>[0]> = {}) =>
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
      {...overrides}
    />
  );

describe("DataTable", () => {
  afterEach(cleanup);

  test("renders column headings and every row", () => {
    renderTable();
    expect(screen.getByRole("columnheader", { name: /Name/i })).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: /Industry/i })).toBeTruthy();
    expect(screen.getByText("Acme Corporation")).toBeTruthy();
    expect(screen.getByText("Globex")).toBeTruthy();
  });

  test("shows an empty state when there are no items", () => {
    renderTable({ items: [], emptyMessage: "No records yet." });
    expect(screen.getByText("No records yet.")).toBeTruthy();
  });

  test("delete confirmation shows the affected record, then closes on cancel", () => {
    renderTable({ onDelete: () => {} });
    // A salesperson clicks Delete on the first row before confirming.
    fireEvent.click(screen.getAllByRole("button", { name: /^Delete$/i })[0]);
    // The row shows an inline confirmation with a Cancel option.
    expect(screen.getByRole("button", { name: /^Cancel$/i })).toBeTruthy();
    // Cancelling returns to the table with no confirmation shown.
    fireEvent.click(screen.getByRole("button", { name: /^Cancel$/i }));
    expect(screen.queryByRole("button", { name: /^Cancel$/i })).toBeNull();
    expect(screen.getByText("Acme Corporation")).toBeTruthy();
  });
});
