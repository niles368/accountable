# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: the spec for the whole product as it stands today — read this first.
- `docs/changes/<branch name>/`: one folder per change (branch). Each folder holds that change's `intent.md` (problem and outcome) and `plan.md` (implementation plan). Only the current change's folder gets read; right now that is `docs/changes/mvp/`.
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far
- `docs/STANDARDS.md`: coding and change standards

Update `docs/STATUS.md` when you finish a piece of work

Before merging to `main` at Deploy, run `docs/IMPROVE.md` after the review fixes are complete.

## Commands (repo root)

- `npm run dev` — start backend (uvicorn) + frontend (vite) together; backend URL printed, browser not opened automatically
- `npm run seed` — reset the database to the sample data
- `npm test` — run all unit + end-to-end tests (pytest → vitest → playwright); any failure gives a non-zero exit
- `npm run check` — run lint/format/type/secret/unit-test checks (Prettier, ESLint, tsc, ruff format/check, ty, gitleaks, npm test with coverage); fails if any check fails
- `npm run check:quick` — same as `npm run check` without the end-to-end tests
- `npm run format` — fix formatting (Prettier for frontend, ruff format for backend)
- `npm run format:scope` — 只格式化本次變更相關檔案，避免 `npx prettier --write` 連帶重格式化無關檔案產生不必要的 diff；執行 `npm run format` 後請檢查 `git diff` 並還原無關檔案。
