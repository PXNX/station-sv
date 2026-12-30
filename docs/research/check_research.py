#!/usr/bin/env python3
"""Validate the station-data research ledger and required deliverables."""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
KINDS = {"search", "source_check", "manual_target", "lead", "negative", "note"}
STATUSES = {
    "open", "archived", "alias", "blocked-botcheck", "blocked-waf", "rate-limited", "dead",
    "login", "paywall", "js-shell", "robots-disallow", "error", "negative", "lead",
    "contacted", "answered", "closed",
}
REQUIRED = [
    "README.md",
    "manual-todo.md",
    "STATION_DATA_DEEP_RESEARCH.md",
    "findings/openstation-capabilities.md",
    "findings/identifier-and-dataset-audit.md",
    "findings/amenities-sources-and-gaps.md",
    "findings/schema-and-pipeline-audit.md",
]

errors: list[str] = []
for rel in REQUIRED:
    path = ROOT / rel
    if not path.is_file() or path.stat().st_size == 0:
        errors.append(f"missing or empty: {rel}")

ledger = ROOT / "ledger.jsonl"
events = 0
seen: set[str] = set()
if ledger.is_file():
    for lineno, line in enumerate(ledger.read_text().splitlines(), 1):
        if not line.strip():
            continue
        try:
            event = json.loads(line)
        except json.JSONDecodeError as exc:
            errors.append(f"ledger line {lineno}: invalid JSON ({exc})")
            continue
        events += 1
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(event.get("date", ""))):
            errors.append(f"ledger line {lineno}: bad date {event.get('date')!r}")
        if event.get("kind") not in KINDS:
            errors.append(f"ledger line {lineno}: bad kind {event.get('kind')!r}")
        if event.get("status") not in STATUSES:
            errors.append(f"ledger line {lineno}: bad status {event.get('status')!r}")
        key = json.dumps(event, sort_keys=True, ensure_ascii=False)
        if key in seen:
            errors.append(f"ledger line {lineno}: duplicate event")
        seen.add(key)
else:
    errors.append("missing ledger.jsonl")

if errors:
    for item in errors:
        print(f"ERROR: {item}")
    sys.exit(1)
print(f"research check ok: {events} ledger events, {len(REQUIRED)} required files present")
