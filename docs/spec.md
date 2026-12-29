# Spec: Accountable — MVP (the product as it stands today)

This spec describes Accountable as it stands today: a complete sales CRM for one person, running locally on their own computer. It is the authority for what the product is and how it behaves. The original problem statement and proposed outcome for this change live in `docs/changes/mvp/intent.md`, and the implementation plan in `docs/changes/mvp/plan.md`; neither document overrides this spec.

## 1. Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## 2. Product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. This first version, the MVP, is a complete sales CRM for one person, running on their own computer. Think of it as a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional, and be a pleasure to use.

It has five sections:

- **Dashboard**, the landing page: how sales are going at a glance. Deals won and revenue won month by month, the open pipeline and its expected revenue (each deal's value times its probability of close), a sales funnel showing how much value reaches each stage, recent activity, and the follow-ups that are coming up or overdue. It is visually stunning, with at least a line chart, a bar chart and a visual of the pipeline.
- **Organizations**: the companies we do business with. Open one to see its contacts and deals.
- **Contacts**: the people we deal with, including leads and customers, with a filter by status. Open one to see their organization and a timeline of everything that has happened with them.
- **Deals**: the potential sales, with each one's stage, value and close date. Open one to see its details and its timeline. A deal still open after its expected close date stands out, in the table and on its pipeline card.
- **Pipeline**: the deals as cards on a board, one column per stage. Drag a card to another column to change the deal's stage, or within a column to change its place; a card can be dropped anywhere in a column, and it stays where it was dropped. A new deal can be added straight into a column, at that stage. The board shows the total value and expected revenue of the deals still open, each column shows its own, and the figures change as soon as a card moves.

Every table has a search box, columns you can sort by clicking their headings, a way to add a new record, and edit and delete on each row. The search matches the record's name (for contacts, also email). Deleting asks first, and says what will happen to the records linked to the one being deleted. Deleting a record disassociates its linked records instead of deleting them or blocking the delete — for example, deleting an organization sets its contacts' and deals' organization to empty, and deleting a contact clears it as the main contact of any deal. The confirmation shows exactly which linked records will be affected. The deleted record itself is removed; linked records stay, with the link cleared.

From any contact or deal you can log an activity (a note, call or email) and give it a follow-up date. A follow-up shows on the dashboard as a task until it's marked done. Activities can be edited and deleted too. When a deal moves to another stage, including Won or Lost, an entry such as "Moved from Proposal to Negotiation" appears in its timeline and in the dashboard's recent activity by itself.

### Four kinds of record

- **Organization**: a company we do business with. Name, website, industry and notes. An organization has many contacts and many deals.
- **Contact**: a person we deal with. Name, email, phone, job title, the organization they belong to, and a status (lead, qualified or customer). A lead is a contact with the lead status, so there's no separate list of leads.
- **Deal**: a potential sale. Name, the organization and the main contact it is with, its stage (New, Qualified, Proposal, Negotiation, Won or Lost), its value in US dollars, its probability of close, and its expected or actual close date. Each stage has a usual probability of close: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%. A deal takes its new stage's probability when it moves; a probability set by hand is kept until the stage changes.
- **Activity**: something that happened, or needs to happen, with a contact or deal. Type (note, call or email), the contact or deal it relates to, a description and when it happened, and optionally a follow-up date and whether it's done.

### Sample data

Accountable comes with realistic sample data, so every screen looks alive the first time it starts: organizations across several industries, contacts at every status, deals at every stage (including deals won and lost over the past months, deals expected to close in the months ahead and a few running late), and activities with some follow-ups due soon and some overdue.

### Look and feel

The look follows Accountable's brand guidelines, which take priority over any general design guidance. The app is designed for a laptop or desktop screen.

It has two display modes, light mode and dark mode, switchable with a toggle on every page (the toggle lives in the shared navbar `Layout.tsx`). Light mode is the default and is unchanged apart from the toggle. The app remembers the choice in `localStorage` (key `theme`, value `light` or `dark`) and applies it to `<html>` on load. Light mode looks exactly as it does today; dark mode uses its own set of color tokens (`--bg`, `--card`, `--ink`, `--ink-soft`, `--muted`, `--line`, `--shadow`, plus badge surfaces and row-hover/table-border colors) drawn from the brand palette: page background `#04232E`, black panels and cards, and Sea Mist `#CDD8DB` as ink on dark backgrounds. Charts, dialogs and messages follow the mode too.

### Affected users and systems

- One salesperson, using Accountable on their own computer every day. The rest of the sales team joins later.
- No other systems are involved yet.

## 3. Constraints

- The technology in `docs/TECH_STACK.md`.
- It runs locally with one documented command that works on Mac, Linux and Windows, and needs no internet connection to use.
- Every change is kept: it's still there after a browser refresh, and every time the app starts it shows every change made before.
- One documented command resets the data to the sample data, to start again from scratch.
- Not in the MVP: sign-in, user accounts or several users; a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data; following the device's own dark mode setting.
- The app has two display modes, light mode and dark mode, switchable with a toggle on every page. Light mode stays the default and looks pixel-identical to today apart from the toggle; the choice is remembered after a reload.
- Colors live in one place as CSS tokens (`--bg`, `--card`, `--ink`, `--ink-soft`, `--muted`, `--line`, `--shadow`, plus badge surfaces and row-hover/table-border colors), with no scattered overrides; dark mode is a `[data-theme="dark"]` override set on `<html>`, keeping `:root` light mode untouched.
- Text in dark mode meets the same contrast rules as light mode. Charts, dialogs and messages follow the mode too.
- Starting the app with `npm run dev` prints the URL in the terminal and does not open a browser automatically.

## 4. Success criteria

1. Someone non-technical can start Accountable with the one documented command, open it in a browser and land on the dashboard, with sample data on every screen.
2. Organizations, contacts (leads, qualified contacts and customers) and deals can each be added, found by searching, sorted, edited and deleted from their tables, and every change is still there after a refresh and after a restart. Deleting asks first. The reset command brings back the sample data.
3. Contacts can be filtered by status, and each record's page shows the records it's linked to.
4. Dragging a deal to another column on the pipeline changes its stage and its probability of close, and the deals list shows both. A card dropped anywhere in a column, including higher or lower in its own column, stays there after a refresh. The board's and the columns' totals and expected revenue change as soon as the card moves. A deal added in a column starts at that stage, and late deals stand out.
5. An activity or follow-up logged on a contact or deal appears in its timeline, newest first, and so does an entry for each change of stage. Follow-ups show on the dashboard as upcoming or overdue until they're marked done.
6. The dashboard's figures match the data, and they reflect a deal marked won or a new follow-up.
7. Every screen is sharp, modern and professional, and follows the brand. The dashboard is visually stunning, with a line chart, a bar chart and a visual of the pipeline.
8. The theme toggle appears on every page; switching to dark mode and reloading keeps the choice, and light mode still looks exactly as it does today apart from the toggle. Text in dark mode meets the same contrast rules as light mode.
9. Before it's called done, someone has used it end to end in a real browser, the way a salesperson would: every section and every action above, each screen checked by eye, in both modes, with no errors in the browser's console. Passing tests is necessary, but it isn't enough.

## 5. Design

### Architecture

- **Client–server, local-only.** Backend (FastAPI) serves a JSON API and a SQLite database file; frontend (React + Vite) consumes the API. No authentication (single user, deferred).
- **Communication:** REST-style JSON endpoints. Frontend talks to `http://localhost:<PORT>`; port configurable, printed by `npm run dev`. Browser is not opened automatically.
- **Persistence:** single SQLite file. Backend owns the file path; it is created on first run if missing, never reset on restart. `npm run seed` wipes and re-seeds it. The dev database lives at `data/accountable.db`, outside the source tree.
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
- **Colors (dark mode):** page background `#04232E`; panels/cards black; Sea Mist `#CDD8DB` as ink on dark backgrounds. Sea Green/Marigold/Coral lightened for headings and body copy on dark backgrounds; accent colors reused directly in charts and badges, with only over-strong ones toned down. No second accent palette.
- **Surfaces:** rounded panels, no outline; avoid single-edge borders and top-of-page single-line borders; avoid gradient over-use.
- **Tone:** plain business English, short labels, no jargon, no exclamation marks; money always with currency (USD).
- **Theme mechanism:** `localStorage` key `theme` (`light` | `dark`), applied as `data-theme="light"|"dark"` on `<html>` on load; a toggle in the shared navbar (`Layout.tsx`) appears on every page and writes the choice back on toggle. Light mode is the default and unchanged apart from the toggle.

Charts (mature library, not hand-rolled): line chart (revenue won over months), bar chart (deals won by month or funnel), pipeline visual (kanban board itself is the pipeline visual; optionally a funnel by stage). Chart strokes/fills reuse the accent colors; in dark mode only over-strong ones are toned down via theme-aware tokens.

Drag-and-drop: mature library (e.g., @dnd-kit or similar), not hand-rolled; board + column totals update immediately on move; order persisted via `/api/deals/reorder`.

### Database & seeding

- Backend creates tables via SQLAlchemy Core metadata on startup if missing.
- `npm run seed` (backend CLI) deletes all rows and inserts sample data.
- Tests use their own SQLite file (separate path), seeded identically, so running tests never changes user data.

### Testing

- Backend unit tests (pytest): CRUD, stage-move probability logic, deletion disassociation, reorder, dashboard aggregates.
- Frontend unit tests (Vitest): components, currency formatting, date handling.
- E2E (Playwright): full salesperson flow — dashboard, CRUD on all four record types, status filter, pipeline drag-and-drop, activity logging, follow-ups on dashboard, persistence after refresh, seed reset. Runs the app itself; no console errors.

## 6. Tech stack & commands

| Layer                          | Choice                                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------------------------- |
| Frontend                       | React + TypeScript + Vite, `frontend/`                                                            |
| Backend                        | FastAPI + Python 3.12, `backend/`, `uv`                                                           |
| Database                       | SQLite, SQLAlchemy Core, no raw SQL                                                               |
| Styling                        | Follows `brand` skill; light mode default + dark mode via CSS tokens and `data-theme` on `<html>` |
| Charts                         | Popular well-supported chart library                                                              |
| Drag-and-drop                  | Popular well-supported library                                                                    |
| Tests                          | Vitest (frontend), pytest (backend), Playwright (e2e)                                             |
| Commands (root `package.json`) | `npm run dev`, `npm test`, `npm run seed`                                                         |

## 7. Out of scope (not in MVP)

Sign-in / user accounts / multi-user; phone layout; AI features; email/calendar/phone integrations; currencies other than USD; reports beyond the dashboard; tags or custom fields; changing pipeline stages; import/export; audit trail of who did what; following the device's own dark mode setting.
