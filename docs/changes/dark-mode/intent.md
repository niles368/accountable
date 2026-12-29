# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

## Constraints

- Light mode stays the default, and the app remembers the choice.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as spec.md.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.

## Clarification decisions (confirmed by user)

- Theme storage: `localStorage` key `theme` (`light` | `dark`); applied to `<html>` on load; toggle placed in `Layout.tsx` navbar so it appears on every page; light mode is the default and unchanged apart from the toggle.
- Screenshots: Playwright drives the e2e server; dashboard (`/`) and pipeline (`/pipeline`) captured in light and dark (4 PNG total), saved to `docs/changes/dark-mode/`, viewport 1280×800 (desktop).
- Dark palette: background/surface/text/line use dark-mode tokens; recharts charts and status/stage badges reuse the light-mode accent colours directly (only over-strong ones toned down); no second accent palette. `ConfirmDeleteDialog` and messages share the same surface/ink tokens.
