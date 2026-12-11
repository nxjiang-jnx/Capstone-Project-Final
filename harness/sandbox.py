"""Directory boundary enforcement and subprocess timeout isolation."""

from __future__ import annotations

import os
import signal
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path

from harness.tracer import real_monotonic


class SandboxError(PermissionError):
    """Raised when an operation attempts to escape or mutate protected paths."""


@dataclass
class CmdResult:
    returncode: int
    output: str
    duration_ms: int
    timed_out: bool = False


class WorkspaceSandbox:
    """Restricts writes to designated product directories and isolates shell runs."""

    def __init__(
        self,
        root_dir: str | Path,
        writable_subdirs: tuple[str, ...] = ("product",),
        cmd_timeout: int = 30,
        max_output_chars: int = 12000,
    ) -> None:
        self.root_dir = Path(root_dir).resolve()
        self.writable_dirs = [(self.root_dir / sub).resolve() for sub in writable_subdirs]
        for wdir in self.writable_dirs:
            wdir.mkdir(parents=True, exist_ok=True)
        self.cmd_timeout = cmd_timeout
        self.max_output_chars = max_output_chars

    def _resolve(self, path: str | Path) -> Path:
        raw = Path(path)
        return (raw if raw.is_absolute() else self.root_dir / raw).resolve()

    def resolve_read_path(self, path: str | Path) -> Path:
        resolved = self._resolve(path)
        if not resolved.is_relative_to(self.root_dir):
            raise SandboxError(f"Read path outside workspace: {resolved}")
        return resolved

    def resolve_write_path(self, path: str | Path) -> Path:
        resolved = self._resolve(path)
        vendor_dir = (self.root_dir / "product" / "vendor").resolve()
        if resolved.is_relative_to(vendor_dir):
            raise SandboxError(f"Write denied for read-only vendor dir: {resolved}")
        if any(resolved.is_relative_to(wdir) for wdir in self.writable_dirs):
            return resolved
        allowed = ", ".join(str(d) for d in self.writable_dirs)
        raise SandboxError(f"Write denied for {resolved}; writable dirs: [{allowed}]")

    def snapshot_files(self) -> dict[str, tuple[int, int]]:
        state: dict[str, tuple[int, int]] = {}
        for wdir in self.writable_dirs:
            if not wdir.exists():
                continue
            for item in wdir.rglob("*"):
                if item.is_file():
                    st = item.stat()
                    rel = item.relative_to(self.root_dir).as_posix()
                    state[rel] = (st.st_mtime_ns, st.st_size)
        return state

    @staticmethod
    def diff_snapshots(before: dict[str, tuple[int, int]], after: dict[str, tuple[int, int]]) -> list[str]:
        return sorted(path for path, meta in after.items() if before.get(path) != meta)

    def _clip(self, text: str) -> str:
        if len(text) <= self.max_output_chars:
            return text
        half = self.max_output_chars // 2
        removed = len(text) - self.max_output_chars
        return f"{text[:half]}\n... [truncated {removed} chars] ...\n{text[-half:]}"

    def run_shell(self, command: str, cwd: str | Path | None = None, timeout: int | None = None) -> CmdResult:
        run_cwd = self.resolve_read_path(cwd) if cwd else self.writable_dirs[0]
        limit = timeout or self.cmd_timeout
        env = os.environ.copy()
        py_bin = str(Path(sys.executable).resolve().parent)
        env["PATH"] = f"{py_bin}:{env.get('PATH', '')}"
        env.update({"NO_PROXY": "127.0.0.1,localhost,::1", "no_proxy": "127.0.0.1,localhost,::1"})
        t0 = real_monotonic()
        proc = subprocess.Popen(
            command, shell=True, cwd=str(run_cwd), env=env, text=True,
            encoding="utf-8", errors="replace", stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT, start_new_session=(os.name == "posix"),
        )
        timed_out = False
        try:
            stdout, _ = proc.communicate(timeout=limit)
            rc = proc.returncode
        except subprocess.TimeoutExpired:
            timed_out = True
            if os.name == "posix":
                os.killpg(proc.pid, signal.SIGKILL)
            else:
                proc.kill()
            stdout, _ = proc.communicate()
            rc = -1
            stdout = f"{stdout}\n[TIMEOUT after {limit}s]"
        return CmdResult(rc, self._clip(stdout.strip()), int((real_monotonic() - t0) * 1000), timed_out)
