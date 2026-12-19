The project has not yet started.

- docs/BRAND.md moved into project skill `.claude/skills/brand/SKILL.md` (use for any UI work); docs/BRAND.md deleted and its reference removed from AGENTS.md.

Day 2 — complete:
- Installed `web-design-guidelines` skill → `.claude/skills/web-design-guidelines/` (review UI code for Web Interface Guidelines compliance)
- Installed `frontend-design` plugin (guidance for distinctive, intentional visual design; typography and aesthetic direction)
- Skills now available: brand, web-design-guidelines, frontend-design

Intent clarified (recorded in docs/intent.md):
- Deletion behavior: deleting a record disassociates its linked records (nulls the link) instead of cascading delete or blocking — e.g., deleting an organization sets its contacts' and deals' organization to empty; deleting a contact clears it as the main contact of any deal. The confirmation shows exactly which linked records will be affected; linked records stay, with the link cleared.
- Default stage probabilities: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%.
- Search matches the record's name (contacts also email).
- `npm run dev` prints the URL in the terminal and does not open a browser automatically.

Spec written (docs/spec.md): requirements, data model, API design, frontend design with brand skill applied, testing strategy, out-of-scope list.

Stage 2 — Design complete ("Choose the look"):
- docs/spec.md written with requirements, data model, API design, frontend design (brand applied), testing strategy, out-of-scope list.
- docs/mockups/ created with three dashboard/pipeline mockups + Playwright screenshots:
  - dashboard-v1-sidebar.html + .png (sidebar layout)
  - dashboard-v2-topbar.html + .png (topbar layout, fixed class="label" typo)
  - dashboard-v3-cardstack.html + .png (card stack layout)
- Brand skill applied: Instrument Sans/Serif/Mono fonts; Sea Green #06D6A0, Marigold #FFC145, Coral #F78C6B for side-by-side accents; Cerulean fourth, Raspberry fifth; light mode #F0F4F5 background, white rounded borderless cards, Midnight ink; USD currency; no exclamation marks/jargon.

Stage 3 — planning complete (docs/plan.md): four sections — Files that change, Order of work (8 phases), Backend package structure & progressive extension points, Risks, Proof (pytest + Vitest + Playwright), plus appendix Spec ID ↔ phase traceability table covering all 23 Spec IDs (FR-1…FR-16, NF-1…NF-7), all marked "完整". FR-5、NF-3、NF-5 設計已補寫完整。No code written yet; awaiting go-ahead to enter Phase 1.