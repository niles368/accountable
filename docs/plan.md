# Plan: Accountable MVP — Stage 3 Build

本文為 Stage 3 實作階段的規劃文件，嚴格依據 `docs/intent.md` 與 `docs/spec.md`。四個章節：改動的檔案、工作順序（分階段）、風險、驗證（單元測試與 E2E）。本階段僅寫規劃，**不寫任何程式碼**。

---

## 1. 改動的檔案

### 新增檔案

| 路徑 | 用途 |
|------|------|
| `pyproject.toml` | 專案根設定：Python 3.12、FastAPI、uvicorn、SQLAlchemy、hatchling 建構；`src/accountable` 套件（Stage 3 回滾前曾有，需重建） |
| `uv.lock` | 依賴鎖定檔（由 `uv lock` 產生） |
| `backend/app/database.py` | `get_database_url()`、`create_db_engine()`、`DEFAULT_DB_PATH`（資料庫檔放在 `data/accountable.db`，源碼樹外） |
| `backend/app/schema.py` | SQLAlchemy Core MetaData：`organizations`、`contacts`、`deals`、`activities`、`stage_defaults` 五張表；`STAGES`、`STATUSES`、`ACTIVITY_TYPES`；`STAGE_DEFAULT_PROBABILITY` |
| `backend/app/main.py` | FastAPI 應用：全部 `/api/*` 端點（CRUD、stage 移動、reorder、dashboard、seed）、啟動時建立資料表（若不存在） |
| `backend/app/seed.py` | 種子資料：組織、聯絡人、商機、活動、階段預設機率；`POST /api/seed` 與 CLI 入口 |
| `backend/tests/` | pytest 單元測試：CRUD、階段移動機率邏輯、刪除解除關聯、reorder、dashboard 聚合 |
| `package.json` (repo 根) | npm 工作區：`npm run dev`（後端 + 前端並行）、`npm test`（全部測試）、`npm run seed`（重設 DB） |
| `frontend/` | React + TypeScript + Vite 應用：頁面、共用元件、圖表、拖放看板 |
| `frontend/tests/` | Vitest 單元測試：元件、貨幣格式化、日期處理 |
| `e2e/` | Playwright Test e2e：完整業務人員流程，自行啟動應用、使用獨立資料庫 |
| `.gitignore` | 增加 `data/`、`frontend/node_modules/`、`backend/.venv/` 等（若尚未有） |

### 修改檔案

| 路徑 | 修改內容 |
|------|----------|
| `docs/STATUS.md` | Stage 3 開始/完成時更新狀態 |
| `AGENTS.md` | 若新增目錄約定，補充說明（視需要） |

不改動既有 `docs/intent.md`、`docs/spec.md`、`docs/mockups/`。

---

## 2. 工作順序（分階段）

每階段結束後必須做檢查點（Checkpoint）：做了什麼、驗證了什麼、還剩什麼，才可進入下一階段。

### Phase 1 — 後端骨架與資料層（不寫業務邏輯，只跑得起 API）

1. 重建 `pyproject.toml`（FastAPI、uvicorn、SQLAlchemy、hatchling）、`uv.lock`。
2. 寫 `backend/app/database.py`：`get_database_url()`、`create_db_engine()`、`DEFAULT_DB_PATH`（`data/accountable.db`）。
3. 寫 `backend/app/schema.py`：五張 SQLAlchemy Core 表與關聯（刪除時 `ON DELETE SET NULL`）、`STAGES`、`STATUSES`、`ACTIVITY_TYPES`、`STAGE_DEFAULT_PROBABILITY`。
4. 寫 `backend/app/main.py`：FastApp 應用，啟動時依 metadata 建立資料表（若不存在，不重設）。
5. 實作全部 CRUD 端點（`GET/POST/PATCH/DELETE` 於 organizations、contacts、deals、activities；`GET /api/activities` 時間線）。
6. 根 `package.json` 加入 `npm run dev`（uvicorn + vite 並行）、`npm run seed`（呼叫 backend seed）、`npm test`（前後端測試）。

**驗收：** `uv run uvicorn` 啟動後，`GET /api/organizations` 等端點回傳空陣列，無 500 錯誤；資料庫檔建立於 `data/accountable.db`。

### Phase 2 — 後端業務邏輯（spec.md 中的核心規則）

1. 階段移動：`PATCH /api/deals/:id` 切換 stage 時，套用新階段預設機率並設定 `probability_is_default = true`；若請求明確帶入 `probability`，則保留手設值、`probability_is_default = false`；自動插入活動記錄「Moved from <old> to <new>」。
2. 刪除解除關聯：`DELETE` 端點先查詢受影響的關聯記錄數（contacts / deals / activities），回傳 `affected`；確認後將外鍵欄位設為 NULL（不 cascade、不 block）。
3. 看板順序：`deals.ord` 以 `(stage)` 為範圍；`POST /api/deals/reorder` 接收 `{ stage: [dealId, ...] }`，持久化 `ord`。
4. 種子資料：`backend/app/seed.py` 插入樣本資料（多產業組織、各 status 聯絡人、各 stage 商機含遲延與已贏/已輸、附跟進的活動）；`POST /api/seed` 與 CLI 入口。
5. Dashboard 聚合端點：`GET /api/dashboard` — KPI、漏斗、月度得標、最近活動、即將到期/逾期跟進。

**驗收：** 階段移動機率正確；手設機率在下次階段變更前保留；刪除組織時聯絡人與商機的 `organization_id` 為 NULL；reorder 後 `ord` 持久化；dashboard 數字與資料一致。

### Phase 3 — 後端單元測試（pytest）

1. 所有 CRUD 端點（建立/讀取/更新/刪除，四張業務表）。
2. 階段移動機率邏輯（預設套用、手設保留、跨階段來回不遺失）。
3. 刪除解除關聯（受影響計數正確、外鍵被 Null）。
4. `POST /api/deals/reorder` 持久化 `ord`。
5. `GET /api/dashboard` 聚合數值正確。

**驗收：** `pytest` 全綠，無失敗。

### Phase 4 — 前端骨架（React + TypeScript + Vite，brand primitives）

1. 建立 `frontend/`（Vite + React + TypeScript、React Router）。
2. 套用 brand skill：Instrument Sans / Instrument Serif / JetBrains Mono；色板（Sea Green、Marigold、Coral、Cerulean、Raspberry、Midnight、#F0F4F5 背景）；白色圓角無邊框卡片。
3. 共用元件：DataTable（搜尋、可排序標題、新增按鈕、每列編輯/刪除）、ConfirmDeleteDialog（列出受影響關聯記錄）、ActivityTimeline（最新優先、含階段變更項目）、ActivityForm、貨幣格式化器（USD）。
4. 路由：`/` Dashboard、`/organizations`、`/organizations/:id`、`/contacts`、`/contacts/:id`、`/deals`、`/deals/:id`、`/pipeline`。

**驗收：** 前端啟動後可在瀏覽器開啟各頁面，無控制台錯誤，樣式符合 brand。

### Phase 5 — 前端頁面與互動

1. Dashboard：折線圖（得標收入月月增長）、長條圖（月度得標商機）、漏斗（各階段到達金額）、KPI 條、最近活動、跟進任務（即將到期/逾期）。
2. Organizations / Contacts / Deals 列表頁：搜尋框、可排序標題、新增、編輯、刪除（確認對話框顯示受影響記錄）。
3. Contacts 列表：依 status（lead / qualified / customer）篩選。
4. 記錄詳情頁：顯示關聯記錄（組織頁顯示聯絡人與商機；聯絡人頁顯示組織與活動時間線；商機頁顯示組織、主要聯絡人、時間線）。
5. Pipeline：看板，每階段一欄，卡片可跨欄拖放（改階段）與同欄內拖放（改順序），放下即停留；欄位與看板總額即時更新；遲延商機突出顯示；可直接在欄位中新增商機（預設為該階段）。
6. 活動記錄：從聯絡人或商機頁記錄 note / call / email，附跟進日期與完成標記。

**驗收：** 每個頁面可滿意地以眼檢查，動作無控制台錯誤，資料持久化（重整後不遺失）。

### Phase 6 — 前端單元測試（Vitest）

1. 共用元件測試（DataTable、ConfirmDeleteDialog、ActivityTimeline）。
2. 貨幣格式化器（USD）。
3. 日期處理（跟進日期、逾期判斷）。

**驗收：** `npm test` 中前端測試全部通過。

### Phase 7 — E2E 測試（Playwright）

1. 自行啟動應用，使用獨立資料庫（不碰用戶資料）。
2. 完整業務人員流程：Dashboard → 各區塊 CRUD → status 篩選 → Pipeline 拖放 → 記錄活動 → 跟進顯示於 Dashboard → 重整後資料仍在 → `npm run seed` 重設回樣本資料。
3. 檢查瀏覽器控制台無錯誤。
4. 每個畫面皆以眼檢查。

**驗收：** Playwright 全綠，無 console error。

### Phase 8 — 整合驗證（repo 根命令）

1. `npm run dev`：後端與前端並行啟動，終端印出網址，**不自動開啟瀏覽器**。
2. `npm test`：全部測試（pytest + Vitest + Playwright），失敗則非零退出。
3. `npm run seed`：資料庫重設回樣本資料。
4. 跨平台：Mac、Linux、Windows 均能用同一文件運作。

**驗收：** 三個 npm 指令皆可在 repo 根執行，成功。

---

## 3. 風險

| 風險 | 說明 | 對策 |
|------|------|------|
| 拖放順序需跨重整保持 | 僅靠 DOM 順序會在重整後遺失 | `deals.ord` 以 `(stage)` 範圍持久化，每次 drop 呼叫 `/api/deals/reorder` |
| 手設機率 vs 階段預設機率 | 商機來回移動會遺失手設機率 | `probability` + `probability_is_default` 兩欄，僅在未手設時才套用階段預設 |
| 刪除確認需列出受影響記錄 | 確認對話框必須列出「3 個聯絡人、2 個商機將清除組織」等精確計數 | DELETE 端點先讀取關聯記錄數，回傳 `affected`，前端顯示 |
| SQLite 檔案位置與持久化 | 重啟後資料不可遺失，且不可被重新部署覆蓋 | 資料庫檔置於 `data/accountable.db`（源碼樹外），僅 `npm run seed` 重設 |
| E2E 測試不得碰觸用戶資料 | Playwright 啟動的應用需用獨立資料庫 | 測試用別的 SQLite 路徑，與 dev DB 分離 |
| 品牌色太亮不適合小字 | Sea Green / Marigold 做正文/標題在淺色背景上對比不足 | 深色變體（Sea Dark、Marigold Dark）用於文字，原色保留給強調、圖表、介面表面 |
| 單一 SQLite 檔案並行寫入鎖定 | 本地單人使用，並行寫入機率低 | MVP 為單人本地使用，可接受；後續若需可升級 |

---

## 4. 驗證（Proof）

### 後端單元測試（pytest，`backend/tests/`）

- CRUD：organizations、contacts、deals、activities 各自的建立／讀取／更新／刪除。
- 階段移動機率：移動至新階段時套用預設機率；手設機率在下次階段變更前保留；自動產生「Moved from … to …」活動記錄。
- 刪除解除關聯：刪除組織時聯絡人與商機的 `organization_id` 為 NULL；刪除聯絡人時商機的 `contact_id` 與活動的 `contact_id` 為 NULL；刪除商機時活動的 `deal_id` 為 NULL；受影響計數正確。
- 看板順序：`POST /api/deals/reorder` 持久化 `ord`；重整後順序不變。
- Dashboard 聚合：KPI、漏斗、月度得標數值與資料一致。

### 前端單元測試（Vitest，`frontend/tests/`）

- DataTable、ConfirmDeleteDialog、ActivityTimeline 元件行為。
- 貨幣格式化器（USD，金額永遠帶貨幣）。
- 日期處理（跟進日期、逾期判斷、即將到期）。

### E2E 測試（Playwright，`e2e/`）

- 完整業務人員流程：Dashboard 登陸頁（樣本資料）→ 各區塊 CRUD（搜尋、排序、新增、編輯、刪除）→ Contacts 依 status 篩選 → Pipeline 拖放（跨欄改階段、同欄內改順序）→ 記錄活動與跟進 → 跟進出現在 Dashboard（即將到期／逾期）→ 重整頁面資料仍在 → `npm run seed` 重設回樣本資料。
- 瀏覽器控制台無錯誤。
- 每個畫面皆以眼檢查（success criterion 8）。

### 整合驗證

- `npm run dev`：後端 + 前端並行啟動，終端印出網址，不自動開啟瀏覽器。
- `npm test`：全部測試通過，失敗則非零退出。
- `npm run seed`：資料庫重設回樣本資料。

---

## 附錄：Spec ID 與實作階段對照表（追溯矩陣）

下表將 `docs/spec.md` 的全部 23 個 Spec ID（FR-1…FR-16、NF-1…NF-7）對應到 `docs/plan.md` 的 8 個實作階段，供每個階段驗收時對照核對，確保沒有遺漏。

| Spec ID | 簡要說明 | 主要交付階段 | 協同階段 | 覆蓋狀態 | 備註 |
|---------|----------|--------------|----------|----------|------|
| FR-1 | 五個區塊：Dashboard、Organizations、Contacts、Deals、Pipeline | Phase 4（路由） | Phase 5（頁面內容） | 完整 | |
| FR-2 | 每張表單：搜尋、可排序標題、新增、編輯、刪除 | Phase 4（DataTable 元件） | Phase 5（列表頁實作） | 完整 | |
| FR-3 | 搜尋比對名稱；聯絡人另外比對 email | Phase 5（列表頁搜尋） | — | 完整 | |
| FR-4 | 刪除確認並列出受影響記錄；解除關聯而非 cascade/block | Phase 2（DELETE 端點 + SET NULL） | Phase 5（ConfirmDeleteDialog 顯示 affected） | 完整 | |
| FR-5 | 變更持久化（重整與重啟後仍在） | Phase 1（資料庫檔位於 `data/accountable.db`，不重設） | Phase 5（行為驗證）、Phase 7（E2E 驗證） | 部分 | Phase 1 建立持久化機制，「重整後資料仍在」的行為驗證留到 Phase 5 與 Phase 7 |
| FR-6 | `npm run seed` 重設為樣本資料 | Phase 2（`seed.py` 與 `POST /api/seed`） | Phase 8（驗證 `npm run seed`） | 完整 | |
| FR-7 | Organization 欄位；多對多聯絡人與商機 | Phase 1（`schema.py` organizations 表） | Phase 5（組織詳情頁顯示關聯） | 完整 | |
| FR-8 | Contact 欄位 + 依 status 篩選 | Phase 1（`schema.py` contacts 表） | Phase 5（contacts 列表 status 篩選） | 完整 | |
| FR-9 | Deal 欄位：name / 組織 / 主要聯絡人 / stage / value / probability / close date | Phase 1（`schema.py` deals 表） | — | 完整 | |
| FR-10 | 階段預設機率；手設機率在下次階段變更前保留 | Phase 2（`PATCH /api/deals/:id` 機率邏輯） | — | 完整 | |
| FR-11 | Activity 欄位；從聯絡人或商機頁記錄 | Phase 1（`schema.py` activities 表） | Phase 5（ActivityForm / 記錄活動） | 完整 | |
| FR-12 | 時間線最新優先；階段變更自動條目 | Phase 2（移動階段時自動插入活動記錄） | Phase 5（ActivityTimeline 元件 + 各詳情頁時間線） | 完整 | |
| FR-13 | Dashboard 顯示即將到期 / 逾期跟進 | Phase 2（`GET /api/dashboard` 含跟進） | Phase 5（Dashboard 跟進區塊） | 完整 | |
| FR-14 | Pipeline 看板：跨欄改階段、同欄內改順序、放下即停留、欄位 / 看板總額即時更新、遲延突出、欄位內新增 | Phase 2（`POST /api/deals/reorder` + `ord` 持久化） | Phase 5（Pipeline 看板 UI） | 完整 | |
| FR-15 | Dashboard：折線圖、長條圖、漏斗、KPI、最近活動、跟進 | Phase 2（`GET /api/dashboard` 聚合） | Phase 5（Dashboard 圖表與 UI） | 完整 | |
| FR-16 | 記錄詳情頁顯示關聯記錄 | Phase 5（詳情頁） | — | 完整 | |
| NF-1 | 技術棧：React+TS+Vite / FastAPI+Python 3.12+uv / `pyproject.toml` + `uv.lock` | Phase 1（後端 + `pyproject.toml`） | Phase 4（前端建立） | 完整 | |
| NF-2 | SQLite + SQLAlchemy Core，無原始 SQL；新資料庫時 seeding | Phase 1（`schema.py` + 啟動時建表） | Phase 2（`seed.py`） | 完整 | |
| NF-3 | 前端僅消費後端 JSON API | Phase 4 / Phase 5（前端實作） | — | 間接 | 架構約定，於 Phase 4/5 前端開發時主動遵守，無專屬階段 |
| NF-4 | `npm run dev` / `npm test` / `npm run seed`，跨平台 | Phase 1（根 `package.json` 腳本） | Phase 8（整合驗證） | 完整 | |
| NF-5 | 本地運行、單一文件命令、無需網路 | Phase 1（本地單一 SQLite 架構） | Phase 8（驗證「一個命令啟動」） | 部分 | Phase 8 才會真正確認 `npm run dev` 能在 Mac/Linux/Windows 上一個命令跑起來 |
| NF-6 | Vitest / pytest / Playwright；e2e 自行啟動應用、獨立資料庫 | Phase 3（pytest） | Phase 6（Vitest）、Phase 7（Playwright） | 完整 | |
| NF-7 | 僅淺色模式、筆電 / 桌機、品牌優先 | Phase 4（brand primitives） | Phase 5（頁面套用品牌） | 完整 | |

### 覆蓋結果

- 23 個 Spec ID 全部都有對應的實作階段，沒有完全落空。
- 三個 Spec ID 的覆蓋狀態需特別留意：
  - **FR-5**：Phase 1 只建立「資料庫檔不會被重設」的機制，「重整後資料仍在」的行為驗證落在 Phase 5 與 Phase 7。
  - **NF-3**：開發紀律約定，沒有專屬階段，須在 Phase 4/5 前端實作時主動遵守。
  - **NF-5**：Phase 8 的整合驗證才會真正確認 `npm run dev` 一個命令在三個平台上都能啟動。

**下一步：** 使用者確認此 `docs/plan.md`（含附錄追溯表）後，再進入 Phase 1 撰寫程式碼。