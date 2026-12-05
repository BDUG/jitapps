"""Private local inbox for explicit VS Code-to-trackiX evidence handoff."""
from __future__ import annotations

import json
import os
import re
import secrets
import threading
import time
from pathlib import Path

MAX_BUNDLE_BYTES = 1024 * 1024
MAX_PENDING = 20
MAX_TOTAL_BYTES = 5 * 1024 * 1024
MAX_RECORDS = 1000
MAX_AGE_SECONDS = 30 * 24 * 60 * 60
ISSUE_KEY = re.compile(r"^[A-Z][A-Z0-9]{1,11}-\d+$")
TASK_ID = re.compile(r"^[A-Za-z0-9_-]{1,100}$")
SENSITIVE_FIELDS = {"goal", "prompt", "transcript", "command", "args", "output", "content", "workspaceRoot", "sourceCode"}


class Inbox:
    def __init__(self, directory: str | Path):
        self.directory = Path(directory).expanduser().absolute()
        self.path = self.directory / "pending-v1.json"
        self.lock = threading.RLock()
        self.directory.mkdir(parents=True, exist_ok=True, mode=0o700)
        self._check_path()

    def _check_path(self):
        stat = self.directory.lstat()
        if self.directory.is_symlink() or not self.directory.is_dir():
            raise OSError("trackiX inbox must use a real private directory")
        if self.path.exists() or self.path.is_symlink():
            file_stat = self.path.lstat()
            if self.path.is_symlink() or not self.path.is_file():
                raise OSError("trackiX inbox must use a regular file")
            if file_stat.st_size > MAX_TOTAL_BYTES:
                raise OSError("trackiX inbox file exceeds its storage limit")

    @staticmethod
    def _bundle_bytes(bundle):
        if not isinstance(bundle, dict) or bundle.get("kind") != "codingagent-trail" or bundle.get("version") != 1 or bundle.get("origin") != "vscode-rabbithole-multiplexer":
            raise ValueError("unsupported trackiX trail bundle")
        records = bundle.get("records")
        if not isinstance(records, list) or not records or len(records) > MAX_RECORDS:
            raise ValueError("trail bundle must contain 1 to 1000 records")
        for record in records:
            if not isinstance(record, dict) or not TASK_ID.fullmatch(str(record.get("taskId", ""))):
                raise ValueError("trail bundle contains an invalid task record")
            if not ISSUE_KEY.fullmatch(str(record.get("issueKey", "")).upper()):
                raise ValueError("trail bundle contains an invalid issue key")
            if SENSITIVE_FIELDS.intersection(record):
                raise ValueError("trail bundle contains fields that cannot be placed in the local inbox")
        raw = json.dumps(bundle, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        if len(raw) > MAX_BUNDLE_BYTES:
            raise ValueError("trail bundle exceeds the 1 MB inbox limit")
        return raw

    def _read(self):
        self._check_path()
        try:
            raw = self.path.read_text("utf-8")
        except FileNotFoundError:
            return {"version": 1, "items": []}
        value = json.loads(raw)
        if not isinstance(value, dict) or value.get("version") != 1 or not isinstance(value.get("items"), list):
            raise ValueError("trackiX inbox file has an unsupported format")
        return value

    def _write(self, value):
        raw = json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        if len(raw) > MAX_TOTAL_BYTES:
            raise ValueError("trackiX inbox exceeds its storage limit")
        temp = self.directory / f".pending-{os.getpid()}-{secrets.token_hex(8)}.tmp"
        fd = os.open(temp, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        try:
            with os.fdopen(fd, "wb") as stream:
                stream.write(raw)
                stream.flush()
                os.fsync(stream.fileno())
            os.replace(temp, self.path)
            os.chmod(self.path, 0o600)
        finally:
            try:
                temp.unlink()
            except FileNotFoundError:
                pass

    def _active(self, items):
        now = time.time()
        return [item for item in items if isinstance(item, dict) and isinstance(item.get("createdAt"), (int, float)) and 0 <= now - item["createdAt"] < MAX_AGE_SECONDS]

    def enqueue(self, bundle):
        raw = self._bundle_bytes(bundle)
        with self.lock:
            value = self._read()
            items = self._active(value["items"])
            item = {"id": secrets.token_urlsafe(18), "createdAt": time.time(), "recordCount": len(bundle["records"]), "bundle": bundle}
            items.append(item)
            items = items[-MAX_PENDING:]
            while items and sum(len(self._bundle_bytes(entry["bundle"])) for entry in items) > MAX_TOTAL_BYTES - 4096:
                items.pop(0)
            if not items or items[-1]["id"] != item["id"]:
                raise ValueError("trackiX inbox is full; remove pending evidence and retry")
            self._write({"version": 1, "items": items})
            return {key: item[key] for key in ("id", "createdAt", "recordCount")}

    def list_pending(self):
        with self.lock:
            value = self._read()
            items = self._active(value["items"])[-MAX_PENDING:]
            if items != value["items"]:
                self._write({"version": 1, "items": items})
            return [{"id": item["id"], "createdAt": item["createdAt"], "recordCount": item["recordCount"], "bundle": item["bundle"]} for item in items]

    def acknowledge(self, item_id):
        if not isinstance(item_id, str) or not re.fullmatch(r"[A-Za-z0-9_-]{20,40}", item_id):
            raise ValueError("invalid trackiX inbox item ID")
        with self.lock:
            value = self._read()
            items = self._active(value["items"])
            kept = [item for item in items if item.get("id") != item_id]
            found = len(kept) != len(items)
            if found or kept != value["items"]:
                self._write({"version": 1, "items": kept})
            return found
