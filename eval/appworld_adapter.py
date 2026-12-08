"""Minimal AppWorld adapter executing Python code via world.execute()."""

from __future__ import annotations

import json
import time
from typing import Any

from harness.context import compact_messages, truncate_text
from harness.llm_client import OpenAIStreamClient
from harness.tools import TodoManager, _schema
from harness.tracer import TraceLogger

APPWORLD_SYSTEM = (
    "You are an autonomous coding agent in AppWorld. Plan with todo_write and run Python code via execute_python.\n"
    "Always inspect API docs on demand using apis.api_docs, and finish by calling apis.supervisor.complete_task(...)."
)
APPWORLD_SCHEMAS = [
    _schema("todo_write", "Update structured step checklist.", {
        "items": {"type": "array", "items": {"type": "object"}},
    }, ["items"]),
    _schema("execute_python", "Execute Python code inside the stateful AppWorld environment.", {
        "code": {"type": "string"},
    }, ["code"]),
]


class AppWorldRunner:
    """Runs one AppWorld task through OpenAIStreamClient + TraceLogger."""

    def __init__(self, client: OpenAIStreamClient, tracer: TraceLogger, max_steps: int = 25) -> None:
        self.client, self.tracer, self.max_steps = client, tracer, max_steps

    def run(self, world: Any) -> dict[str, Any]:
        sup = getattr(world.task, "supervisor", {})
        task_prompt = f"Instruction: {world.task.instruction}\nSupervisor: {json.dumps(sup, ensure_ascii=False, default=str)}"
        todo = TodoManager()
        messages: list[dict[str, Any]] = [
            {"role": "system", "content": APPWORLD_SYSTEM},
            {"role": "user", "content": task_prompt},
        ]
        t0, p_toks, c_toks, step = time.perf_counter(), 0, 0, 0
        while step < self.max_steps:
            step += 1
            messages = compact_messages(messages, max_tokens=24000)
            resp = self.client.chat(messages, tools=APPWORLD_SCHEMAS)
            p_toks += int(resp.usage.get("prompt_tokens") or 0)
            c_toks += int(resp.usage.get("completion_tokens") or 0)
            self.tracer.log_llm(
                step=step, request_id=resp.request_id, start=resp.start_iso, end=resp.end_iso,
                messages=messages, tools=APPWORLD_SCHEMAS, output=resp.message, usage=resp.usage,
                ttft_ms=resp.ttft_ms, tpot_ms=resp.tpot_ms, e2e_ms=resp.e2e_ms,
            )
            messages.append(resp.message)
            if not resp.tool_calls:
                self.tracer.log_finish(status="completed", reason="model_finished", steps=step, prompt_tokens=p_toks,
                                       completion_tokens=c_toks, duration_ms=int((time.perf_counter() - t0) * 1000))
                return {"status": "completed", "steps": step, "answer": resp.content}
            for tc in resp.tool_calls:
                fn = tc.get("function") or {}
                name, raw_args = fn.get("name", ""), fn.get("arguments", "{}")
                t_call = time.perf_counter()
                try:
                    args = json.loads(raw_args) if isinstance(raw_args, str) else dict(raw_args or {})
                    if name == "todo_write":
                        out, rc = todo.update(args.get("items", [])), 0
                    elif name == "execute_python":
                        out, rc = truncate_text(str(world.execute(args.get("code", "")))), 0
                    else:
                        out, rc = f"Unknown tool: {name}", 1
                except Exception as exc:
                    args, out, rc = {"raw": raw_args}, f"Error ({type(exc).__name__}): {exc}", 1
                self.tracer.log_tool(
                    step=step, tool=name, args=args, result=out, exit_code=rc,
                    duration_ms=int((time.perf_counter() - t_call) * 1000), files_changed=[],
                )
                messages.append({"role": "tool", "tool_call_id": tc.get("id", ""), "content": out})
                if callable(getattr(world, "task_completed", None)) and world.task_completed():
                    self.tracer.log_finish(status="completed", reason="task_completed", steps=step, prompt_tokens=p_toks,
                                           completion_tokens=c_toks, duration_ms=int((time.perf_counter() - t0) * 1000))
                    return {"status": "completed", "steps": step, "answer": out}
        self.tracer.log_finish(status="failed", reason="max_steps_exceeded", steps=step, prompt_tokens=p_toks,
                               completion_tokens=c_toks, duration_ms=int((time.perf_counter() - t0) * 1000))
        return {"status": "failed", "steps": step, "reason": "max_steps_exceeded"}
