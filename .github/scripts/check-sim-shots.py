#!/usr/bin/env python3
"""Fail the job if a device walk did not really enter the app, if key frames
are identical, or if required screens are missing."""
from __future__ import annotations
import hashlib, sys
from pathlib import Path

REQUIRED = [
    "01-onboarding-welcome.png",
    "02-onboarding-name-empty.png",
    "03-onboarding-name.png",
    "04-onboarding-goal.png",
    "05-onboarding-focus.png",
    "06-onboarding-reminders.png",
    "10-paywall-top.png",
    "11-paywall-bottom.png",
    "12-restore-result.png",
    "20-today.png",
    "21-today-start.png",
    "22-plans.png",
    "23-library.png",
    "24-progress-empty.png",
    "25-profile.png",
    "26-paywall-from-profile.png",
]

# These screens must not be the same bitmap as each other.
DISTINCT_GROUPS = [
    "01-onboarding-welcome.png",
    "10-paywall-top.png",
    "20-today.png",
    "21-today-start.png",
    "22-plans.png",
    "23-library.png",
    "24-progress-empty.png",
    "25-profile.png",
]

def sha(p: Path) -> str:
    h = hashlib.sha256()
    h.update(p.read_bytes())
    return h.hexdigest()

def main() -> int:
    if len(sys.argv) != 2:
        print("usage: check-sim-shots.py DIR", file=sys.stderr)
        return 2
    root = Path(sys.argv[1])
    shots = root / "shots"
    if not shots.is_dir():
        # also accept files dropped directly in the device folder
        shots = root
    missing = [n for n in REQUIRED if not (shots / n).is_file()]
    if missing:
        print(f"FAIL {root}: missing {missing}")
        return 1
    hashes = {n: sha(shots / n) for n in REQUIRED}
    # If every frame in the set is the same image, the walk never entered the app
    # (this is how the Springboard "Open in Womentum?" set looked).
    unique = set(hashes.values())
    if len(unique) == 1:
        print(f"FAIL {root}: every required frame is identical ({next(iter(unique))[:12]}…)")
        return 1
    seen: dict[str, str] = {}
    failed = False
    for n in DISTINCT_GROUPS:
        digest = hashes[n]
        if digest in seen:
            print(f"FAIL {root}: {n} is identical to {seen[digest]}")
            failed = True
        else:
            seen[digest] = n
    if failed:
        return 1
    print(f"OK {root}: {len(REQUIRED)} shots, {len(unique)} unique hashes")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
