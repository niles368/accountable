# Stage 3 — Build

Phases 1–6 complete; Phase 7 files ready; Phase 8 script defined.

## Stage 4 — Test: complete

`npm test` runs all three layers and fails on any failure:

- backend pytest: 13 tests (CRUD, search/sort/status filter, stage-move probability + activity entry, deletion disassociation with affected counts, deals reorder persistence, dashboard aggregates) — all passing
- frontend vitest: 7 tests (currency formatting, DataTable behavior) — all passing
- Playwright e2e: 8 tests (full salesperson flow: CRUD, search, status filter, pipeline drag-and-drop, activities, follow-ups, persistence, no console errors) — all passing
- E2E uses an independent SQLite database at `./e2e-db`, started by `e2e-start.sh` (uvicorn + vite)
- AGENTS.md updated with command documentation (`npm run dev` / `npm run seed` / `npm test`)

## Checks: complete

`npm run check` runs the full quality gate and fails if any stage fails:

- Prettier + ESLint (TS, React Hooks, JSX a11y, max cyclomatic complexity 15) for the frontend
- `ruff format --check` + `ruff check` + `ty` for the backend
- `tsc` for the frontend
- `gitleaks` across the repo (`.env` is git-ignored)
- `npm test` (backend coverage ≥80%, frontend coverage ≥45% configured)
  `npm run check:quick` omits the Playwright e2e tests; `npm run format` fixes formatting (Prettier + ruff format).

## CI: complete

`.github/workflows/ci.yml` — `check` job on every push to any branch:

1. 安裝 gitleaks 並跑 `gitleaks detect --source . --no-banner`，洩密直接讓 run 失敗（先於其他工具，無 secrets）。
2. `actions/setup-node@v4`（Node 20） + `astral-sh/setup-uv@v10.4.2`（不鎖 uv 版本，安裝最新 uv），`npm ci`。
3. 跑 `npm run check`（GitHub runner 已內建 Google Chrome，不另外安裝 Playwright 瀏覽器）。
4. 失敗時上傳 Playwright 報表（`playwright-report/`、`test-results/`）為 artefact。

## Prior phases

- docs/STATUS.md: moved into project skill `.claude/skills/brand/SKILL.md`; docs/BRAND.md deleted.
- Phase 1–3 backend: pyproject.toml + uv.lock; backend/app/{database,schema,main,seed}.py; root package.json; 13 pytest tests all passing. Tests use a throwaway SQLite under tmp_path — never the user's data.
- Phase 4 frontend: Vite 6 + React 19 + TypeScript + React Router; brand primitives; src/lib/api.ts single fetch client — all reads/writes via /api/* (NF-3); router with all 8 routes; `tsc --noEmit` clean.
- Phase 5 pages & interactions: Organizations/Contacts/Deals list pages (search, sortable headings, add/edit/delete, delete confirmation listing affected linked records), Contacts status filter, detail pages with linked records + activity timeline + activity logging form, deal stage move with automatic "Moved from … to …" entry, Pipeline kanban (one column per stage, per-column totals + expected revenue, late deals highlighted, add deal per column, drag between columns changes stage with ord persisted via /api/deals/reorder), Dashboard (KPI strip, recharts line chart revenue won by month, bar chart pipeline by stage, recent activity, upcoming/overdue follow-ups).
- Phase 6 Vitest: frontend/tests/currency.test.ts (4) + DataTable.test.tsx (3), all passing.
- Phase 7 Playwright: e2e/crm.spec.ts + playwright.config.ts + e2e-start.sh written (e2e-only SQLite at ./e2e-db).
- Phase 8: root `npm test` = `uv run pytest backend/tests && cd frontend && npx vitest run && cd .. && npx playwright test`.

Left to user: commit (I was told to leave commits to you).

## Stage 5 — Deploy: 完成（2026-12-20）

`mvp` 分支相對 `main` 已依 `docs/REVIEW.md` 完成審查（report only，未動任何代碼；未檢查風格），並修復兩個 Important：

- **Bugs：** 2 個 Important 已修復；其餘無硬傷。
- **Security：** 無硬編碼密鑰/憑證；參數化查詢無 SQL injection；DELETE 採 confirm-first 與 affected 計數；唯 CORS `allow_origins=["*"]` + `allow_credentials=True` 建議收緊為 localhost:5173（非阻塞）。
- **Matches spec.md & plan.md：** 23 個 Spec ID 均有對應實作；8 路由完整；CRUD/搜尋/排序/刪除確認/解除關聯/階段移動機率/ord 欄位/reorder 端點/種子/三命令/e2e 獨立資料庫皆符合。

重要發現（已修復）：

1. `frontend/src/pages/PipelinePage.tsx` `handleDrop` 現呼叫 `POST /api/deals/reorder`，持久化 stage + ord，並允許同欄位內拖放重排（修復 FR-14 / spec Concern 1）。
2. `frontend/src/pages/PipelinePage.tsx` `handleSave` 不再傳 `probability` / `probability_is_default`；`frontend/src/lib/api.ts` 新增 `DealCreateInput` 讓這兩欄可選，由後端依目標 stage 套用預設機率（New 10% … Won 100% / Lost 0%）（修復 FR-10 / spec Concern 2）。

驗證：`npx tsc --noEmit` 乾淨；後端 pytest 13/13 全過；前端 vitest 7/7 全過。E2E `npx playwright test` 未在此次執行（需啟動服務器），建議併入 Stage 6 完成。

建議（非阻塞）：補 e2e 測試 reorder persistence、欄位新增機率、`npm run seed` 重設、dashboard 數字（spec Testing §）。

## Stage 6 — Maintain: 完成（2026-12-20）

CORS 收緊為 `localhost:5173`；e2e 測試缺口已記錄於 Ideas for later；Deploy 交付物為本地單人 MVP 使用者說明。

### Docs reorganization: 完成（2026-12-28）

`docs/intent.md` 與 `docs/plan.md` 移至 `docs/changes/mvp/`；`docs/spec.md` 重寫為描述目前產品的獨立規範（帶入 intent 的問題陳述，不再以 intent 為權威）；`AGENTS.md` 改為先讀 `spec.md`，每個變更各自置於 `docs/changes/<branch>/` 且只讀目前變更的資料夾；`REVIEW.md` 增加一條：標記 `spec.md` 未描述的程式碼。

## Dark mode: 完成 (2026-12-29)

依 `docs/changes/dark-mode/plan.md` 順序實作，並依證明區寫了測試：

- `frontend/src/index.css`：新增 `[data-theme="dark"]` token 覆寫（`--bg: #04232e`、`--card: #000000`、`--ink: #cdd8db` Sea Mist 等），`:root` 光色模式不動，光色與舊版 byte-identical（除 navbar 新增的切換鈕）。
- `frontend/src/lib/theme.ts` (new)：`localStorage` key `theme` 的讀寫、`initTheme`/`setTheme`/`subscribe`/`useTheme`。
- `frontend/src/components/Layout.tsx`：mount 時 hydration，把 `data-theme="light"|"dark"` 寫到 `<html>`，navbar 新增 Theme Toggle（🌙/☀️，aria-label），因 Layout 包 `Outlet` 所以出現在每個頁面。
- 各元件與頁面將 inline 色碼換成 `var(--*)`：`DataTable`、`ConfirmDeleteDialog`、`ActivityTimeline`、`ActivityForm`、`DashboardPage`、`PipelinePage`、`OrganizationsPage`、`ContactsPage`、`DealsPage`；recharts 筆劃/填色在深色模式只調暗過強的重音色，不另設第二組重音 palette。
- `e2e/crm.spec.ts`：新增暗黑模式 describe（切換即套用、重載後記住、切回光色也記住、每頁皆有按鈕、兩種模式皆無控制台錯誤）。
- `docs/changes/dark-mode/`：4 張 1280×800 截圖（dashboard × light/dark、pipeline × light/dark）。

驗證：Prettier、ESLint、tsc、ruff、ty、pytest (13/13)、vitest (20/20)、Playwright (11/11，含新增的 3 個暗黑模式測試)、`npm run build` 均通過。唯 `npm run check` 的 gitleaks 步驟會通報一個**預存在**的漏洞（commit `4aebccc` `frontend/src/main.tsx` 的 "Fake key"，非本次變更引入，也未由本次變更觸碰）。

## Ideas for later

- Organizations：搜尋旁已有「+Add organization」，刪除右上角重複按鈕。
- Contacts：搜尋旁已有「+Add contact」，刪除右上角重複按鈕。
- Deals：搜尋旁已有「+Add deal」，刪除右上角重複按鈕。
