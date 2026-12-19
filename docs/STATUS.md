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