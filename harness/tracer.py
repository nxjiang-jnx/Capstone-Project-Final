"""Two-layer JSONL trace logger linking Agent calls and vLLM service metrics."""

from __future__ import annotations

import json
import re
import time
import urllib.parse
import urllib.request
from datetime import datetime
from pathlib import Path
from typing import Any

_LOCAL_HOSTS = {"127.0.0.1", "localhost", "::1"}
_METRIC_LINE_RE = re.compile(r"^(vllm:[a-zA-Z0-9_]+)(?:\{[^}]*\})?\s+([-+]?[0-9eE.+]+)")


def real_monotonic() -> float:
    """Monotonic clock immune to freezegun patching time.perf_counter."""
    if hasattr(time, "clock_gettime") and hasattr(time, "CLOCK_MONOTONIC"):
        return time.clock_gettime(time.CLOCK_MONOTONIC)
    return time.perf_counter()


def now_iso() -> str:
    """Wall-clock ISO timestamp immune to freezegun patching datetime.now."""
    if hasattr(time, "clock_gettime") and hasattr(time, "CLOCK_REALTIME"):
        ts = time.clock_gettime(time.CLOCK_REALTIME)
        return datetime.fromtimestamp(ts).astimezone().isoformat(timespec="seconds")
    return datetime.now().astimezone().isoformat(timespec="seconds")


def build_opener(url: str) -> urllib.request.OpenerDirector:
    host = (urllib.parse.urlsplit(url).hostname or "").lower()
    if host in _LOCAL_HOSTS:
        return urllib.request.build_opener(urllib.request.ProxyHandler({}))
    return urllib.request.build_opener()


def scrape_vllm_metrics(base_url: str, timeout: float = 2.0) -> dict[str, float]:
    """Fetch vLLM /metrics counters, aggregating labels by metric name."""
    if not base_url:
        return {}
    parsed = urllib.parse.urlsplit(base_url)
    if not parsed.scheme or not parsed.netloc:
        return {}
    metrics_url = f"{parsed.scheme}://{parsed.netloc}/metrics"
    totals: dict[str, float] = {}
    try:
        opener = build_opener(metrics_url)
        with opener.open(urllib.request.Request(metrics_url), timeout=timeout) as resp:
            text = resp.read().decode("utf-8", errors="replace")
        for line in text.splitlines():
            if not line or line.startswith("#"):
                continue
            m = _METRIC_LINE_RE.match(line)
            if m:
                name, val = m.group(1), float(m.group(2))
                if name.endswith(("_bucket", "_created")):
                    continue
                totals[name] = totals.get(name, 0.0) + val
    except Exception:
        return {}
    return totals


def summarize_vllm_metrics(before: dict[str, float], after: dict[str, float]) -> dict[str, Any]:
    """Compute clean vLLM metric deltas, prefix-cache hit rate, and mean latencies."""
    delta = {k: round(after[k] - before.get(k, 0.0), 4) for k in after}
    hits = delta.get("vllm:prefix_cache_hits_total", delta.get("vllm:prefix_cache_hits", 0.0))
    queries = delta.get("vllm:prefix_cache_queries_total", delta.get("vllm:prefix_cache_queries", 0.0))
    reqs = delta.get("vllm:request_success_total", 0.0)
    ttft_sum = delta.get("vllm:time_to_first_token_seconds_sum", 0.0)
    ttft_cnt = delta.get("vllm:time_to_first_token_seconds_count", 0.0)
    tpot_sum = delta.get("vllm:request_time_per_output_token_seconds_sum", 0.0)
    tpot_cnt = delta.get("vllm:request_time_per_output_token_seconds_count", 0.0)
    e2e_sum = delta.get("vllm:e2e_request_latency_seconds_sum", 0.0)
    e2e_cnt = delta.get("vllm:e2e_request_latency_seconds_count", 0.0)
    gen_toks = delta.get("vllm:generation_tokens_total", 0.0)
    return {
        "prefix_cache_hit_rate": round(hits / queries, 4) if queries > 0 else None,
        "prefix_cache_hits": round(hits, 1),
        "prefix_cache_queries": round(queries, 1),
        "prefill_kv_computed_tokens": round(delta.get("vllm:request_prefill_kv_computed_tokens_sum", 0.0), 1),
        "requests": int(reqs),
        "mean_ttft_ms": round(ttft_sum / ttft_cnt * 1000, 2) if ttft_cnt > 0 else None,
        "mean_tpot_ms": round(tpot_sum / tpot_cnt * 1000, 2) if tpot_cnt > 0 else None,
        "mean_e2e_ms": round(e2e_sum / e2e_cnt * 1000, 2) if e2e_cnt > 0 else None,
        "output_throughput_tok_per_s": round(gen_toks / e2e_sum, 2) if e2e_sum > 0 else None,
        "delta": delta,
    }


class TraceLogger:
    """Writes per-step JSONL trace records and snapshots long message payloads."""

    def __init__(self, traces_root: str | Path, run_id: str, module: str = "default", base_url: str = "") -> None:
        self.run_id = run_id
        self.module = module
        self.base_url = base_url
        self.run_dir = Path(traces_root).resolve() / run_id
        self.msgs_dir = self.run_dir / "msgs"
        self.msgs_dir.mkdir(parents=True, exist_ok=True)
        self.trace_path = self.run_dir / "trace.jsonl"
        self.metrics_before = scrape_vllm_metrics(base_url)

    def _append(self, record: dict[str, Any]) -> None:
        with self.trace_path.open("a", encoding="utf-8") as f:
            f.write(json.dumps(record, ensure_ascii=False, default=str) + "\n")

    def log_llm(
        self, *, step: int, request_id: str, start: str, end: str, messages: list[dict],
        tools: list[dict] | None, output: Any, usage: dict, ttft_ms: float | None,
        tpot_ms: float | None = None, e2e_ms: float | None = None, error: str | None = None,
    ) -> None:
        msg_file = self.msgs_dir / f"{step:04d}.json"
        msg_file.write_text(json.dumps({"messages": messages, "tools": tools}, ensure_ascii=False, indent=2), encoding="utf-8")
        self._append({
            "type": "llm", "run_id": self.run_id, "module": self.module, "step": step,
            "request_id": request_id, "start": start, "end": end,
            "messages": f"traces/{self.run_id}/msgs/{step:04d}.json", "output": output,
            "usage": usage, "ttft_ms": ttft_ms, "tpot_ms": tpot_ms, "e2e_ms": e2e_ms, "error": error,
        })

    def log_tool(
        self, *, step: int, tool: str, args: dict, result: str,
        exit_code: int, duration_ms: int, files_changed: list[str],
    ) -> None:
        self._append({
            "type": "tool", "run_id": self.run_id, "module": self.module, "step": step,
            "tool": tool, "args": args, "result": result, "exit_code": exit_code,
            "duration_ms": duration_ms, "files_changed": files_changed,
        })

    def log_finish(
        self, *, status: str, reason: str, steps: int,
        prompt_tokens: int, completion_tokens: int, duration_ms: int,
    ) -> dict[str, Any]:
        after = scrape_vllm_metrics(self.base_url)
        summary = summarize_vllm_metrics(self.metrics_before, after)
        hit_rate = summary["prefix_cache_hit_rate"]
        service_data = {"before": self.metrics_before, "after": after, **summary}
        (self.run_dir / "service_metrics.json").write_text(json.dumps(service_data, ensure_ascii=False, indent=2), encoding="utf-8")
        self._append({
            "type": "finish", "run_id": self.run_id, "module": self.module, "status": status,
            "reason": reason, "steps": steps, "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens, "duration_ms": duration_ms, "prefix_cache_hit_rate": hit_rate,
        })
        return service_data
