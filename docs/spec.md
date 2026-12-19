# Spec: Accountable MVP

## Concerns

Listed first, before any design decisions, so they are addressed explicitly rather than discovered mid-implementation.

1. **Drag-and-drop order must survive a refresh.** A card dropped anywhere in a column stays there after a page refresh and a restart. The design needs a deterministic per-column ordering (an `ord` / position column), not just visual DOM order, and the backend must persist reordering on every drop.
2. **Hand-set probability vs stage default.** A deal takes its new stage's probability when it moves, but a manually set probability is kept until the stage changes. The schema and API need to track whether the probability was explicitly overridden (or store both `probability` and the stage's default), otherwise moving a deal back and forth loses the user's manual setting.
3. **Deletion disassociation needs an affected-records list.** Deleting a record nulls links on related records instead of cascading delete or blocking. The confirmation dialog must enumerate exactly which linked records will be affected (e.g., "3 contacts, 2 deals will have their organization cleared"), which requires a read-before-delete count/query per endpoint.
4. **SQLite file location and persistence.** "Every change is kept after a refresh and after a restart" means the dev database file must live outside the source tree (not gitignored away on redeploy) and must not be recreated on startup. Only `npm run seed` resets it. The path must be documented and work identically on Mac, Linux, and Windows.
5. **E2E tests must not touch the user's data.** Playwright starts the app itself; it needs its own database file (separate from the dev DB), and the test harness must point the backend at it. `npm test` must require nothing else running.
6. **Brand colors too bright for small text.** Sea Green (#06D6A0) and Marigold (#FFC145) are not usable as body/heading text on light backgrounds; they need darker variants for text and are reserved for accents, charts, and UI surfaces.
7. **Light mode only.** The brand defines dark-mode surfaces, but the MVP constraint is light mode, laptop/desktop only. Dark mode and phone layout are explicitly out of scope.
8. **No auth, no audit trail.** Single user, no sign-in; "who did what" is deferred to a later intent. Activity records capture what happened but not by whom.

## 1. Requirements

### Functional requirements

| ID | Requirement | Source |
|----|-------------|--------|
| FR-1 | Five sections: Dashboard (landing), Organizations, Contacts, Deals, Pipeline. | intent §Five sections |
| FR-2 | Every table: search box, sortable column headings, add record, edit and delete per row. | intent §Five sections |
| FR-3 | Search matches record name; contacts also search email. | intent clarified |
| FR-4 | Delete shows a confirmation listing exactly which linked records will be affected; deleting disassociates (nulls links) rather than cascading delete or blocking. | intent clarified |
| FR-5 | Changes persist across refresh and restart. | intent §Constraints |
| FR-6 | `npm run seed` resets data to sample data. | intent §Constraints |
| FR-7 | Organization: name, website, industry, notes; has many contacts and many deals. | intent §Four kinds of record |
| FR-8 | Contact: name, email, phone, job title, organization, status (lead / qualified / customer). Filter contacts by status. | intent §Four kinds of record |
| FR-9 | Deal: name, organization, main contact, stage (New / Qualified / Proposal / Negotiation / Won / Lost), value USD, probability of close, expected or actual close date. | intent §Four kinds of record |
| FR-10 | Default probability by stage: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%. Moving stage applies the new stage's default; hand-set probability is kept until the stage changes. | intent §Four kinds of record |
| FR-11 | Activity: type (note / call / email), relates to a contact or a deal, description, when it happened, optional follow-up date, done flag. Log from any contact or deal page. | intent §Four kinds of record |
| FR-12 | Activity timeline on contact/deal pages, newest first; stage-change entries ("Moved from Proposal to Negotiation") appear automatically. | intent §Five sections |
| FR-13 | Follow-ups show on the dashboard as upcoming or overdue until marked done. | intent §Five sections |
| FR-14 | Pipeline board: one column per stage, cards draggable between columns (stage change) and within a column (reorder). Card dropped anywhere stays. New deal can be added straight into a column at that stage. Board and per-column totals (value + expected revenue) update as a card moves. Late deals stand out. | intent §Pipeline |
| FR-15 | Dashboard: line chart, bar chart, pipeline visual; deals won and revenue won month by month; open pipeline and expected revenue; sales funnel by stage; recent activity; upcoming/overdue follow-ups. | intent §Dashboard |
| FR-16 | Contact record page shows linked organization and deals; deal record page shows organization, main contact, timeline; organization page shows contacts and deals. | intent §Contacts / Organizations |

### Non-functional requirements

| ID | Requirement | Source |
|----|-------------|--------|
| NF-1 | Frontend: React + TypeScript + Vite in `frontend/`; backend: FastAPI + Python 3.12 with `uv` in `backend/`; `pyproject.toml` and `uv.lock` at repo root. | TECH_STACK.md |
| NF-2 | Backend data store: SQLite, SQLAlchemy Core, no raw SQL; seed sample data when the database is new. | TECH_STACK.md |
| NF-3 | Frontend consumes backend JSON API only. | TECH_STACK.md |
| NF-4 | Commands at repo root in `package.json` (frontend as npm workspace): `npm run dev` (backend + frontend together), `npm test` (all tests, fails on failure), `npm run seed` (reset DB). Works on Mac, Linux, Windows. | TECH_STACK.md |
| NF-5 | Runs locally, one documented command, no internet needed to use. | intent §Constraints |
| NF-6 | Tests: Vitest (frontend unit), pytest (backend unit), Playwright Test (`@playwright/test`, installed Google Chrome) e2e in `e2e/`; e2e starts the app itself; tests use their own database. | TECH_STACK.md |
| NF-7 | Light mode, laptop/desktop screen. Brand guidelines take priority over general design guidance. | intent §Look and feel |

### Success criteria mapping

All 8 success criteria from intent.md are covered by FR-1..FR-16 and NF-1..NF-7:
1. One command start → dashboard with sample data on every screen: FR-1, FR-5, FR-6, NF-4, NF-5.
2. CRUD + search + sort + delete confirmation + persistence + reset: FR-2, FR-3, FR-4, FR-5, FR-6.
3. Status filter + linked records on record page: FR-8, FR-16.
4. Pipeline drag-and-drop, stage + probability change, persisted order, live totals, late deals stand out: FR-14, FR-10.
5. Timeline newest first + stage-change entries + dashboard follow-ups: FR-12, FR-13.
6. Dashboard figures match data and reflect won deals / new follow-ups: FR-15.
7. Sharp, modern, professional, brand-following; dashboard visually stunning with line chart, bar chart, pipeline visual: NF-7, FR-15.
8. End-to-end use in a real browser, every screen checked by eye, no console errors: NF-6, NF-7.

## 2. Design

### Architecture

- **Client–server, local-only.** Backend (FastAPI) serves a JSON API and a SQLite database file; frontend (React + Vite) consumes the API. No authentication (single user, deferred).
- **Communication:** REST-style JSON endpoints. Frontend talks to `http://localhost:<PORT>`; port configurable, printed by `npm run dev`. Browser is not opened automatically (intent clarified).
- **Persistence:** single SQLite file. Backend owns the file path; it is created on first run if missing, never reset on restart. `npm run seed` wipes and re-seeds it.
- **Process model:** `npm run dev` starts uvicorn (backend) and vite dev server (frontend) concurrently from the root `package.json`.

### Data model (SQLAlchemy Core, SQLite)

Tables:

**organizations**
- id (PK, integer)
- name (text, not null)
- website (text, nullable)
- industry (text, nullable)
- notes (text, nullable)
- created_at, updated_at (timestamps)

**contacts**
- id (PK, integer)
- name (text, not null)
- email (text, nullable)
- phone (text, nullable)
- job_title (text, nullable)
- organization_id (FK → organizations.id, nullable; set null on org delete)
- status (text, not null: lead / qualified / customer)
- created_at, updated_at

**deals**
- id (PK, integer)
- name (text, not null)
- organization_id (FK → organizations.id, nullable; set null on org delete)
- contact_id (FK → contacts.id, nullable; set null on contact delete)
- stage (text, not null: New / Qualified / Proposal / Negotiation / Won / Lost)
- value_cents (integer, not null) — USD stored as cents
- probability (integer, not null, 0–100)
- probability_is_default (boolean, not null) — true if set by stage default, false if manually overridden
- expected_close_date (date, nullable)
- actual_close_date (date, nullable)
- ord (integer, not null) — position within its pipeline column
- created_at, updated_at

**activities**
- id (PK, integer)
- type (text, not null: note / call / email)
- contact_id (FK → contacts.id, nullable)
- deal_id (FK → deals.id, nullable)
- description (text, not null)
- happened_at (timestamp, not null)
- follow_up_date (date, nullable)
- done (boolean, not null, default false)
- created_at, updated_at

**stage_defaults** (configuration, seeded)
- stage (PK, text)
- probability (integer, not null)

Relationships & deletion semantics:
- organization deleted → contacts.organization_id = NULL, deals.organization_id = NULL (confirmation lists counts first)
- contact deleted → deals.contact_id = NULL, activities.contact_id = NULL (confirmation lists counts first)
- deal deleted → activities.deal_id = NULL
- activity deleted → nothing else affected

Deal stage move:
- deal.stage = new stage
- deal.probability = stage_defaults[new stage].probability; probability_is_default = true
- Unless the request explicitly sets probability, in which case probability_is_default = false and it is kept until the next stage change.
- Insert an activity row automatically: "Moved from <old> to <new>".

Pipeline card order:
- deals.ord is scoped to (stage). Moving a card between columns updates stage + ord; moving within a column updates ord only. The backend exposes a reorder endpoint accepting an ordered list of deal ids per column.

### API design

All endpoints return JSON. Base path `/api`.

Organizations:
- `GET /api/organizations` — list (search `q`, sort `sort`/`dir`)
- `POST /api/organizations` — create
- `GET /api/organizations/:id` — detail (includes contacts + deals)
- `PATCH /api/organizations/:id` — update
- `DELETE /api/organizations/:id` — confirm-first; response includes `affected: { contacts: n, deals: m }`; on confirm, nulls links

Contacts:
- `GET /api/contacts` — list (search `q`, status filter, sort)
- `POST /api/contacts` — create
- `GET /api/contacts/:id` — detail (organization + activities timeline)
- `PATCH /api/contacts/:id` — update
- `DELETE /api/contacts/:id` — confirm-first; affected counts

Deals:
- `GET /api/deals` — list (search, stage filter, sort)
- `POST /api/deals` — create
- `GET /api/deals/:id` — detail (organization, contact, timeline)
- `PATCH /api/deals/:id` — update (stage move triggers probability default + activity entry)
- `DELETE /api/deals/:id` — confirm-first; affected counts
- `POST /api/deals/reorder` — body: `{ stage: [dealId, ...] }` per column; persists ord

Activities:
- `GET /api/activities?contact_id=...&deal_id=...` — timeline, newest first
- `POST /api/activities` — create (from contact or deal page)
- `PATCH /api/activities/:id` — update (incl. done flag)
- `DELETE /api/activities/:id` — delete

Dashboard:
- `GET /api/dashboard` — KPIs + chart data + recent activity + upcoming/overdue follow-ups + funnel by stage

Seed:
- `POST /api/seed` (or CLI) — reset to sample data

Sample data: organizations across several industries; contacts at every status; deals at every stage (won/lost in past months, expected to close in coming months, a few late); activities with follow-ups due soon and overdue.

### Frontend design

Pages (React Router):
- `/` Dashboard (landing)
- `/organizations` — table + add
- `/organizations/:id` — detail (contacts + deals)
- `/contacts` — table + status filter + add
- `/contacts/:id` — detail (organization + timeline + log activity)
- `/deals` — table + add
- `/deals/:id` — detail (timeline + log activity)
- `/pipeline` — Kanban board, one column per stage, drag-and-drop

Shared components:
- DataTable: search box, sortable headings, add button, per-row edit/delete with confirmation dialog
- ConfirmDeleteDialog: lists affected linked records
- ActivityTimeline: newest first, includes stage-change entries
- ActivityForm: type, contact/deal link, description, date, follow-up date, done
- Brand primitives: panels (rounded, no outline), buttons, inputs, badges for status/stage, currency formatter

Brand application (from `brand` skill):
- **Fonts:** Instrument Sans (headings + body), Instrument Serif (accent/tagline), JetBrains Mono (code, numbers, identifiers — e.g., money values, IDs)
- **Colors (light mode):** page background `#F0F4F5`; panels/cards white; Midnight `#073B4C` for ink; Sea Green `#06D6A0`, Marigold `#FFC145`, Coral `#F78C6B` for side-by-side accents (pipeline stages, chart series); Cerulean `#118AB2` fourth; Raspberry `#EF476F` for alerts/overdue. Darkened variants of Sea Green/Marigold for headings/body on light backgrounds.
- **Surfaces:** rounded panels, no outline; avoid single-edge borders and top-of-page single-line borders; avoid gradient over-use.
- **Tone:** plain business English, short labels, no jargon, no exclamation marks; money always with currency (USD).

Charts (mature library, not hand-rolled): line chart (revenue won over months), bar chart (deals won by month or funnel), pipeline visual (kanban board itself is the pipeline visual; optionally a funnel by stage).

Drag-and-drop: mature library (e.g., @dnd-kit or similar), not hand-rolled; board + column totals update immediately on move; order persisted via `/api/deals/reorder`.

### Database & seeding

- Backend creates tables via SQLAlchemy Core metadata on startup if missing.
- `npm run seed` (backend CLI) deletes all rows and inserts sample data.
- Tests use their own SQLite file (separate path), seeded identically, so running tests never changes user data.

### Testing

- Backend unit tests (pytest): CRUD, stage-move probability logic, deletion disassociation, reorder, dashboard aggregates.
- Frontend unit tests (Vitest): components, currency formatting, date handling.
- E2E (Playwright): full salesperson flow — dashboard, CRUD on all four record types, status filter, pipeline drag-and-drop, activity logging, follow-ups on dashboard, persistence after refresh, seed reset. Runs the app itself; no console errors.

## 3. Tech stack & commands

| Layer | Choice |
|-------|--------|
| Frontend | React + TypeScript + Vite, `frontend/` |
| Backend | FastAPI + Python 3.12, `backend/`, `uv` |
| Database | SQLite, SQLAlchemy Core, no raw SQL |
| Styling | Follows `brand` skill; light mode only |
| Charts | Popular well-supported chart library |
| Drag-and-drop | Popular well-supported library |
| Tests | Vitest (frontend), pytest (backend), Playwright (e2e) |
| Commands (root `package.json`) | `npm run dev`, `npm test`, `npm run seed` |

## 4. Out of scope (not in MVP)

Sign-in / user accounts / multi-user; dark mode; phone layout; AI features; email/calendar/phone integrations; currencies other than USD; reports beyond the dashboard; tags or custom fields; changing pipeline stages; import/export; audit trail of who did what.
