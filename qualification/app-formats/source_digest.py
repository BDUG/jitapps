"""Identify the app, shared-suite and fixture sources used by format checks."""

import hashlib
import json
import os
from pathlib import Path
import stat
import subprocess
import sys


ROOT = Path(__file__).resolve().parents[2]
PREFIXES = (b"server/", b"shared-suite/", b"webapps/", b"qualification/app-formats/")


def build_report():
    raw_paths = subprocess.check_output(
        ["git", "ls-files", "-co", "--exclude-standard", "-z"], cwd=ROOT
    ).split(b"\0")
    digest = hashlib.sha256()
    count = deleted = 0
    for raw in sorted(path for path in raw_paths if path.startswith(PREFIXES)):
        relative = os.fsdecode(raw)
        path = ROOT / relative
        digest.update(raw + b"\0")
        try:
            mode = path.lstat().st_mode
        except FileNotFoundError:
            digest.update(b"DELETED\0")
            deleted += 1
            count += 1
            continue
        if stat.S_ISLNK(mode):
            kind = b"LINK"
            payload = os.fsencode(os.readlink(path))
        elif stat.S_ISREG(mode):
            kind = b"FILE"
            payload = path.read_bytes()
        else:
            kind = b"OTHER"
            payload = b""
        digest.update(kind + b"\0" + stat.S_IMODE(mode).to_bytes(4, "big"))
        digest.update(len(payload).to_bytes(8, "big") + payload)
        count += 1
    commit = subprocess.check_output(
        ["git", "rev-parse", "HEAD"], cwd=ROOT, text=True
    ).strip()
    return {
        "format": "app-format-source-provenance/v1",
        "commit": commit,
        "sha256": digest.hexdigest(),
        "scope": ["server/", "shared-suite/", "webapps/", "qualification/app-formats/"],
        "pathCount": count,
        "deletedPathCount": deleted,
        "ignoredBuildOutputsAndDependencies": True,
    }


if __name__ == "__main__":
    report = build_report()
    rendered = json.dumps(report, indent=2, sort_keys=True) + "\n"
    if len(sys.argv) > 1:
        Path(sys.argv[1]).write_text(rendered, encoding="utf-8")
    print(rendered, end="")
