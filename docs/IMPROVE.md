# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught.
   - Review findings: bugs, security, spec match, standards match, undescribed behavior (see REVIEW.md passes).
   - Corrections: what was fixed (e.g., tsc errors, eslint rules, gitleaks baseline, test setup shims).
   - Checks caught: what prettier/eslint/tsc/gitleaks/pytest/vitest/playwright flagged.

2. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead.
   - Example: Prettier reformatting unrelated files — added guidance to AGENTS.md (`npm run format:scope`; check `git diff` after `npm run format`).
   - Example: tsc/eslint errors found after writing code — run checks immediately after each component, not only at the end.

3. Remove anything out of date.
   - Remove temporary files after use (e.g., `e2e/dark-mode-screenshots.spec.ts` once screenshots are captured).
   - Remove stale comments or code no longer referenced.
   - Remove resolved TODOs or outdated plan/intent notes once merged.

4. Improve this file, so that the next round makes a better change. Keep this as the last step.
   - Record what was improved this round so the next reviewer knows what to expect.
   - This round: AGENTS.md gained `npm run format:scope` guidance to avoid unrelated Prettier diffs.
