# Plan: dark mode

## Goal

Add a dark mode to Accountable's frontend with a toggle on every page, across every section. Light mode stays the default, the choice is remembered, and light mode looks pixel-identical to today apart from the toggle. Colors live in one place as tokens — no scattered overrides.

## Confirmed decisions (from intent.md)

- Theme storage: `localStorage` key `theme` (`light` | `dark`); applied to `<html>` on load; toggle placed in `Layout.tsx` navbar so it appears on every page; light mode is the default and unchanged apart from the toggle.
- Screenshots: Playwright drives the e2e server; dashboard (`/`) and pipeline (`/pipeline`) captured in light and dark (4 PNG total), saved to `docs/changes/dark-mode/`, viewport 1280×800 (desktop).
- Dark palette: background/surface/text/line use dark-mode tokens; recharts charts and status/stage badges reuse the light-mode accent colours directly (only over-strong ones toned down); no second accent palette. `ConfirmDeleteDialog` and messages share the same surface/ink tokens.

## Files that change

| File                                              | Change                                                                                                                                                                                                                                  |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `frontend/src/index.css`                          | Add `[data-theme="dark"]` token overrides (`--bg`, `--card`, `--ink`, `--ink-soft`, `--muted`, `--line`, `--shadow`, badge surfaces, row-hover/table-border colors). Keep `:root` light mode untouched so light mode is byte-identical. |
| `frontend/src/lib/theme.ts`                       | New: theme initialization, `localStorage` read/write, toggle setter, expose current theme.                                                                                                                                              |
| `frontend/src/components/Layout.tsx`              | Hydrate theme on mount, apply `data-theme="light"\|"dark"` to `<html>`, render `ThemeToggle` button in the navbar (sun/moon label, aria-label). Because Layout wraps `Outlet`, the toggle appears on every page.                        |
| `frontend/src/components/DataTable.tsx`           | Replace inline colors (empty text, hover bg, td border) with `var(--*)` tokens.                                                                                                                                                         |
| `frontend/src/components/ConfirmDeleteDialog.tsx` | Replace inline colors (muted text, list text) with `var(--*)` tokens.                                                                                                                                                                   |
| `frontend/src/components/ActivityTimeline.tsx`    | Replace inline colors (heading, empty text, border-left, done color) with `var(--*)` tokens.                                                                                                                                            |
| `frontend/src/components/ActivityForm.tsx`        | Replace overlay backdrop color with `var(--*)` token.                                                                                                                                                                                   |
| `frontend/src/pages/DashboardPage.tsx`            | Replace inline colors + recharts `stroke`/`fill` with theme-aware tokens.                                                                                                                                                               |
| `frontend/src/pages/PipelinePage.tsx`             | Replace DealCard bg/border, column card, add-deal inputs with `var(--*)` tokens.                                                                                                                                                        |
| `frontend/src/pages/OrganizationsPage.tsx`        | Replace inline colors (muted text, borders) with `var(--*)` tokens.                                                                                                                                                                     |
| `frontend/src/pages/ContactsPage.tsx`             | Replace inline colors (stage filter select) with `var(--*)` tokens.                                                                                                                                                                     |
| `frontend/src/pages/DealsPage.tsx`                | Replace inline colors (stage dropdown, headers) with `var(--*)` tokens.                                                                                                                                                                 |
| `e2e/crm.spec.ts`                                 | Add dark-mode e2e test: toggle works and is remembered after a reload.                                                                                                                                                                  |
| `docs/changes/dark-mode/*.png`                    | Output: 4 screenshots (dashboard light/dark, pipeline light/dark), 1280×800 desktop.                                                                                                                                                    |

## Order of work

### Phase 1 — CSS tokens & theme infrastructure

1. Add `[data-theme="dark"]` overrides to `index.css`; keep `:root` light mode untouched.
2. Create `frontend/src/lib/theme.ts` with hydration + persistence (reads `localStorage` on mount, writes back on toggle).
3. Wire `Layout.tsx`: read theme on mount, apply `data-theme` to `<html>` before first paint, render `ThemeToggle` in the navbar.

### Phase 2 — Migrate inline colors to tokens

4. Replace every hard-coded color in `DataTable.tsx`, `ConfirmDeleteDialog.tsx`, `ActivityTimeline.tsx`, `ActivityForm.tsx` with `var(--*)` tokens.
5. Replace every hard-coded color in `DashboardPage.tsx`, `PipelinePage.tsx`, `OrganizationsPage.tsx`, `ContactsPage.tsx`, `DealsPage.tsx` with `var(--*)` tokens, including recharts `stroke`/`fill` and badge surfaces.
6. Verify light mode remains visually unchanged (compare against current screenshots; `:root` untouched).

### Phase 3 — E2E test + screenshots

7. Add a dark-mode e2e test in `e2e/crm.spec.ts`: open dashboard, click toggle, verify `data-theme="dark"` applied, reload, verify still dark; toggle back to light, reload, verify light. Repeat on `/pipeline`. Assert the toggle appears on every page and there are no console errors in either mode.
8. Produce 4 screenshots (dashboard × light/dark, pipeline × light/dark) via Playwright at 1280×800 into `docs/changes/dark-mode/`.

### Phase 4 — Verify

9. `npm run check` passes (Prettier, ESLint, tsc, ruff format/check, ty, gitleaks, pytest, vitest, playwright).
10. Confirm light mode visually unchanged apart from the toggle; dark mode text meets the same contrast rules as light mode; charts, dialogs and messages follow the mode.

## Risks

- **Inline style specificity** may override CSS variables. Mitigation: replace all inline color styles, not just the obvious ones.
- **recharts Tooltip/Legend** internal colors may not respect the theme. Mitigation: inspect via screenshots; tone down only over-strong accent colors, no second accent palette.
- **FOUC (flash of wrong theme)** on load. Mitigation: read `localStorage` synchronously in `Layout` before first paint and apply `data-theme` immediately.
- **Light mode regression**: keep `:root` untouched and add dark-only overrides so light mode output is identical to today apart from the toggle.

## Proof

**Unit tests (Vitest, frontend):**

- `lib/theme.ts`: reads `localStorage` key `theme` on mount, defaults to `light`, writes the chosen value back on toggle, exposes current theme + setter.
- Components render with `var(--*)` tokens: `DataTable`, `ConfirmDeleteDialog`, `ActivityTimeline`, `ActivityForm` surface/ink colors follow the active theme.
- Pages (`DashboardPage`, `PipelinePage`, `OrganizationsPage`, `ContactsPage`, `DealsPage`) use theme tokens for backgrounds, borders, text, badges; recharts chart strokes/fills reuse accent colors and tone down only over-strong ones in dark mode.

**End-to-end tests (Playwright):**

- New dark-mode test in `e2e/crm.spec.ts`: open dashboard, click the toggle, verify `data-theme="dark"` on `<html>`, reload the page, verify the choice is still dark; toggle back to light, reload, verify light. Repeat on `/pipeline`.
- The toggle appears on every page; no browser console errors in either mode.
- 4 screenshots captured at 1280×800 (dashboard light/dark, pipeline light/dark) and saved to `docs/changes/dark-mode/`.

**Repository checks:**

- `npm run check` passes: Prettier, ESLint, tsc, ruff format/check, ty, gitleaks, pytest, vitest, playwright.
