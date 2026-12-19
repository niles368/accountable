Stage 3 — Build: Phases 1–6 complete; Phase 7 files ready (awaiting run); Phase 8 script defined.

- docs/STATUS.md: moved into project skill `.claude/skills/brand/SKILL.md`; docs/BRAND.md deleted.
- Phase 1–3 backend: pyproject.toml + uv.lock; backend/app/{database,schema,main,seed}.py; root package.json; 13 pytest tests all passing (CRUD, search/sort/status filter, stage-move probability + activity entry, deletion disassociation with affected counts, deals reorder persistence, dashboard aggregates). Tests use a throwaway SQLite under tmp_path — never the user's data.
- Phase 4 frontend: Vite 6 + React 19 + TypeScript + React Router; brand primitives (light mode, #F0F4F5, white cards, Midnight ink, brand accents); src/lib/api.ts single fetch client — all reads/writes via /api/* (NF-3); router with all 8 routes; verified `npm run dev:frontend` HTTP 200 on every route, `tsc --noEmit` clean.
- Phase 5 pages & interactions: Organizations/Contacts/Deals list pages (search, sortable headings, add/edit/delete, delete confirmation listing affected linked records), Contacts status filter, detail pages with linked records + activity timeline + activity logging form, deal stage move with automatic "Moved from … to …" entry, Pipeline kanban (one column per stage, per-column totals + expected revenue, late deals highlighted, add deal per column, drag between columns changes stage with ord persisted via /api/deals/reorder), Dashboard (KPI strip, recharts line chart revenue won by month, bar chart pipeline by stage, recent activity, upcoming/overdue follow-ups).
- Phase 6 Vitest: frontend/tests/currency.test.ts (4) + DataTable.test.tsx (3), all passing.
- Phase 7 Playwright: e2e/crm.spec.ts + playwright.config.ts written (e2e-only SQLite at ./e2e-db, webServer starts uvicorn + vite itself). `npx playwright test` was blocked by the current permission mode (spawning local server + browser) — needs your go-ahead to run.
- Phase 8: root `npm test` = `uv run pytest backend/tests && cd frontend && npx vitest run && cd .. && npx playwright test`.

Left to user: run `npx playwright test` (E2E) and `npm test` (full), then commit (I was told to leave commits to you).
