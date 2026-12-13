#!/usr/bin/env python3
"""Validate recipe front matter so malformed files fail the build early.

Checks every _recipes/*.md (except _template.md) has the expected keys,
a non-empty title, and tags as a YAML list. No third-party dependencies.
"""
import glob
import re
import sys

EXPECTED_KEYS = {"title", "description", "tags", "source", "yield", "youtube"}
errors = []

for path in sorted(glob.glob("_recipes/*.md")):
    if path.endswith("_template.md"):
        continue
    text = open(path, encoding="utf-8").read()
    match = re.match(r"---\n(.*?)\n---", text, re.S)
    if not match:
        errors.append(f"{path}: missing front matter block")
        continue
    keys = {}
    for line in match.group(1).splitlines():
        if ":" in line and not line.startswith((" ", "-")):
            key, _, value = line.partition(":")
            keys[key.strip()] = value.strip()
    missing = EXPECTED_KEYS - keys.keys() - {"youtube"}
    if missing:
        errors.append(f"{path}: missing keys {sorted(missing)}")
    if not keys.get("title"):
        errors.append(f"{path}: title is empty")
    tags = keys.get("tags", "")
    if tags and not (tags.startswith("[") and tags.endswith("]")):
        errors.append(f"{path}: tags must be a YAML list, e.g. tags: [family, dessert]")

if errors:
    print("\n".join(errors))
    sys.exit(1)
print("Front matter OK")
