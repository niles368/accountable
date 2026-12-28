# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: the product as it stands today — read this first
- `docs/STANDARDS.md`: coding and documentation standards
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far
- `docs/changes/<branch name>/`: intent.md (problem + proposed outcome) and plan.md (implementation plan) for each change. The current change is `docs/changes/mvp/`; only the current change's folder gets read — do not read other change folders.

Update `docs/STATUS.md` when you finish a piece of work

## Commands (repo root)

- `npm run dev` — start backend (uvicorn) + frontend (vite) together; backend URL printed, browser not opened automatically
- `npm run seed` — reset the database to the sample data
- `npm test` — run all unit + end-to-end tests (pytest → vitest → playwright); any failure gives a non-zero exit
- `npm run check` — run all static checks (frontend Prettier + ESLint, frontend tsc, backend ruff format + ruff check), gitleaks secret scan, and full tests; fails if any fails
- `npm run check:quick` — same as `npm run check` but without the end-to-end Playwright tests
- `npm run format` — auto-fix formatting (frontend Prettier + ESLint --fix, backend ruff format)
