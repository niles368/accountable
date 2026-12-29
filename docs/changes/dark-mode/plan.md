# Plan: dark mode

## Goal

Add a dark mode to Accountable's frontend with a toggle on every page, across every section. Light mode stays the default, the choice is remembered, and light mode looks pixel-identical to today apart from the toggle. Colors live in one place as tokens — no scattered overrides.

## Confirmed decisions (from intent.md)

- Theme stored in `localStorage` key `theme` (`light` | `dark`); applied to `<html>` on load; toggle placed in `Layout.tsx` navbar so it appears on every page; light mode is the default and unchanged apart from the toggle.
- Screenshots: Playwright drives the e2e server; dashboard (`/`) and pipeline (`/pipeline`) captured in light and dark (4 PNG total), saved to `docs/changes/dark-mode/`, viewport 1280×800 (desktop).
- Dark palette: background/surface/text/line use dark-mode tokens; recharts charts and status/stage badges reuse light-mode accent colours directly (only over-strong ones toned down); no second accent palette. `ConfirmDeleteDialog` and messages share the same surface/ink tokens.

## Design

- **Theme hook** (`frontend/src/lib/theme.ts`, new): reads `localStorage` on mount, writes back on toggle, exposes current theme + setter. Applied as `data-theme="light"|"dark"` on `document.documentElement`.
- **Layout** (`frontend/src/components/Layout.tsx`): mounts theme hydration, renders a `ThemeToggle` button in the navbar (sun/moon label, aria-label). Because Layout wraps `Outlet`, the toggle appears on every page.
- **CSS tokens** (`frontend/src/index.css`): keep `:root` light mode untouched (guarantees pixel-identical light mode). Add `[data-theme="dark"]` overrides for `--bg`, `--card`, `--ink`, `--ink-soft`, `--muted`, `--line`, `--shadow`, plus badge surfaces and row-hover/table-border colors.
- **Token migration**: replace scattered inline hex/rgb colors across pages & components with `var(--*)`. No new dependencies.
- **Charts**: recharts `stroke`/`fill` in `DashboardPage.tsx` and `PipelinePage.tsx` reuse accent colours; in dark mode only over-strong ones are toned down via theme-aware tokens.
- **Dialogs/messages**: `ConfirmDeleteDialog`, `ActivityForm` overlay, `ActivityTimeline` borders use surface/ink tokens.

## Affected files

| File                                              | Change                                                                  |
| ------------------------------------------------- | ----------------------------------------------------------------------- |
| `frontend/src/index.css`                          | Add `[data-theme="dark"]` token overrides; keep `:root` light untouched |
| `frontend/src/lib/theme.ts`                       | New: theme init, localStorage persistence, toggle setter                |
| `frontend/src/components/Layout.tsx`              | Theme hydration on mount + `ThemeToggle` button in navbar               |
| `frontend/src/components/DataTable.tsx`           | Inline colors (empty text, hover bg, td border) → tokens                |
| `frontend/src/components/ConfirmDeleteDialog.tsx` | Inline colors (muted text, list text) → tokens                          |
| `frontend/src/components/ActivityTimeline.tsx`    | Inline colors (heading, empty text, border-left, done color) → tokens   |
| `frontend/src/components/ActivityForm.tsx`        | Overlay backdrop → token                                                |
| `frontend/src/pages/DashboardPage.tsx`            | Inline colors + recharts stroke/fill → tokens                           |
| `frontend/src/pages/PipelinePage.tsx`             | DealCard bg/border, column card, add-deal inputs → tokens               |
| `frontend/src/pages/OrganizationsPage.tsx`        | Inline colors (muted text, borders) → tokens                            |
| `frontend/src/pages/ContactsPage.tsx`             | Inline colors (stage filter select) → tokens                            |
| `frontend/src/pages/DealsPage.tsx`                | Inline colors (stage dropdown, headers) → tokens                        |
| `e2e/crm.spec.ts`                                 | New dark-mode e2e test (toggle works + remembered after reload)         |
| `docs/changes/dark-mode/*.png`                    | Output: 4 screenshots (dashboard × light/dark, pipeline × light/dark)   |

## Steps

### Phase 1 — CSS tokens & theme infrastructure

1. Add `[data-theme="dark"]` overrides to `index.css` (light `:root` untouched).
2. Create `frontend/src/lib/theme.ts` with hydration + persistence.
3. Wire `Layout.tsx`: read theme on mount, apply `data-theme`, render `ThemeToggle` in navbar.

### Phase 2 — Migrate inline colors to tokens

Replace every hard-coded color in the affected pages/components above with `var(--*)`, verified against light mode remaining unchanged.

### Phase 3 — E2E test + screenshots

4. Add a dark-mode e2e test in `e2e/crm.spec.ts`: open dashboard, click toggle, verify dark applied, reload, verify still dark; toggle back to light, reload, verify light.
5. Produce 4 screenshots (dashboard light/dark, pipeline light/dark) via Playwright at 1280×800 into `docs/changes/dark-mode/`.

### Phase 4 — Verify

6. `npm run check` passes (Prettier, ESLint, tsc, ruff, ty, gitleaks, pytest, vitest, playwright).
7. Confirm light mode visually unchanged (compare to current screenshots).

## Verification (success criteria)

1. `npm run check` passes.
2. New e2e test proves toggle works and is remembered after a reload.
3. Screenshots of dashboard and pipeline in both modes saved in `docs/changes/dark-mode/`.

## Risks & mitigations

- **Inline style specificity** may override CSS variables. Mitigation: replace all inline color styles, not just the obvious ones.
- **recharts Tooltip/Legend** internal colors may not respect theme. Mitigation: inspect via screenshots; tone down only over-strong accent colors.
- **FOUC (flash of wrong theme)** on load. Mitigation: read `localStorage` synchronously in `Layout` before first paint and apply `data-theme` immediately.
- **Light mode regression**: keep `:root` untouched and add dark-only overrides so light mode is byte-identical in CSS output.

## Out of scope (per intent)

- Following device `prefers-color-scheme`.
- Phone layout.
- New dependencies.

---

Upon your confirmation, I will start Phase 1.
