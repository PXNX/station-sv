# Station data deep research (as_of 2026-12-30)

## Scope

Deepen confidence in the station data in this repo: authoritative fields, identifier edge cases,
amenity ground truth, data quality gaps and deterministic follow-up work.

## Workspace layout

- `README.md` — scope, date and harness notes (this file)
- `ledger.jsonl` — append-only normalized events (66 unique source_check/negative/lead/note events)
- `manual-todo.md` — open manual checks / blocked sources
- `check_research.py` — validator for the ledger enums/schema and required deliverables
- `findings/` — one file per research batch:
  - `openstation-capabilities.md`
  - `identifier-and-dataset-audit.md`
  - `amenities-sources-and-gaps.md`
  - `schema-and-pipeline-audit.md`
- `STATION_DATA_DEEP_RESEARCH.md` — synthesized main deliverable (written by the orchestrator)

## Rules

- `as_of` date: 2026-12-30 (UTC). Official/primary sources first; aggregators are leads only.
- Record source access class and dead ends; never invent values; mark unverified explicitly.
- Subagents write only their own assigned finding file; the orchestrator merges into the final report.
- Before committing research changes: `python3 docs/research/check_research.py`.
