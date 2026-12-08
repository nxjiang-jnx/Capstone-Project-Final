"""Minimal AppWorld adapter executing Python code via world.execute()."""

from __future__ import annotations

import json
import time
from typing import Any

from harness.context import compact_messages, truncate_text
from harness.llm_client import OpenAIStreamClient
from harness.tools import TOOL_SCHEMAS, TodoManager, _schema
from harness.tracer import TraceLogger

APPWORLD_SYSTEM = (
    "You are an autonomous coding agent operating in the AppWorld Python REPL environment.\n"
    "Rules:\n"
    "1. Call todo_write first to plan your steps.\n"
    "2. Use execute_python to run Python code; the REPL state persists across calls, and you MUST use print(...) to inspect outputs.\n"
    "3. Discover available apps and exact API parameters via:\n"
    "   - print(apis.api_docs.show_app_descriptions())\n"
    "   - print(apis.api_docs.show_api_descriptions(app_name='...'))\n"
    "   - print(apis.api_docs.show_api_doc(app_name='...', api_name='...'))\n"
    "4. Retrieve user credentials/profile/details via apis.supervisor APIs when needed, and handle paginated responses carefully.\n"
    "5. When all required actions are done, call apis.supervisor.complete_task(answer=...) (pass answer if a question asks for a value)."
)
APPWORLD_SCHEMAS = [
    TOOL_SCHEMAS[0],
    _schema("execute_python", "Execute Python code inside the stateful AppWorld environment.", {
        "code": {"type": "string"},
    }, ["code"]),
]


class AppWorldRunner:
    """Runs one AppWorld task through OpenAIStreamClient + TraceLogger."""

    def __init__(self, client: OpenAIStreamClient, tracer: TraceLogger, max_steps: int = 35) -> None:
        self.client, self.tracer, self.max_steps = client, tracer, max_steps

    def run(self, world: Any) -> dict[str, Any]:
        sup = getattr(world.task, "supervisor", {})
        sup_data = dict(sup) if isinstance(sup, dict) else sup
        dt = getattr(world.task, "datetime", None)
        task_prompt = (
            f"Instruction: {world.task.instruction}\n"
            f"Current Datetime: {dt}\n"
            f"Supervisor: {json.dumps(sup_data, ensure_ascii=False, default=str)}"
        )
        todo = TodoManager()
        messages: list[dict[str, Any]] = [
            {"role": "system", "content": APPWORLD_SYSTEM},
            {"role": "user", "content": task_prompt},
        ]
        t0, p_toks, c_toks, step, remind_cnt = time.perf_counter(), 0, 0, 0, 0
        ttfts: list[float] = []
        tpots: list[float] = []
        llm_wall_s = 0.0
        while step < self.max_steps:
            step += 1
            messages = compact_messages(messages, max_tokens=24000)
            resp = self.client.chat(messages, tools=APPWORLD_SCHEMAS)
            p_toks += int(resp.usage.get("prompt_tokens") or 0)
            c_toks += int(resp.usage.get("completion_tokens") or 0)
            llm_wall_s += resp.e2e_ms / 1000.0
            if resp.ttft_ms is not None:
                ttfts.append(resp.ttft_ms)
            if resp.tpot_ms is not None:
                tpots.append(resp.tpot_ms)
            self.tracer.log_llm(
                step=step, request_id=resp.request_id, start=resp.start_iso, end=resp.end_iso,
                messages=messages, tools=APPWORLD_SCHEMAS, output=resp.message, usage=resp.usage,
                ttft_ms=resp.ttft_ms, tpot_ms=resp.tpot_ms, e2e_ms=resp.e2e_ms,
            )
            messages.append(resp.message)
            if not resp.tool_calls:
                is_done = callable(getattr(world, "task_completed", None)) and world.task_completed()
                if not is_done and remind_cnt < 2:
                    remind_cnt += 1
                    messages.append({
                        "role": "user",
                        "content": "You have not called apis.supervisor.complete_task(...) yet. Continue using execute_python and call complete_task when finished.",
                    })
                    continue
                self.tracer.log_finish(status="completed", reason="model_finished", steps=step, prompt_tokens=p_toks,
                                       completion_tokens=c_toks, duration_ms=int((time.perf_counter() - t0) * 1000))
                return {
                    "status": "completed", "steps": step, "answer": resp.content,
                    "prompt_tokens": p_toks, "completion_tokens": c_toks, "duration_ms": int((time.perf_counter() - t0) * 1000),
                    "ttft_ms_list": ttfts, "tpot_ms_list": tpots, "llm_wall_s": round(llm_wall_s, 4),
                }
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
                    return {
                        "status": "completed", "steps": step, "answer": out,
                        "prompt_tokens": p_toks, "completion_tokens": c_toks, "duration_ms": int((time.perf_counter() - t0) * 1000),
                        "ttft_ms_list": ttfts, "tpot_ms_list": tpots, "llm_wall_s": round(llm_wall_s, 4),
                    }
        self.tracer.log_finish(status="failed", reason="max_steps_exceeded", steps=step, prompt_tokens=p_toks,
                               completion_tokens=c_toks, duration_ms=int((time.perf_counter() - t0) * 1000))
        return {
            "status": "failed", "steps": step, "reason": "max_steps_exceeded",
            "prompt_tokens": p_toks, "completion_tokens": c_toks, "duration_ms": int((time.perf_counter() - t0) * 1000),
            "ttft_ms_list": ttfts, "tpot_ms_list": tpots, "llm_wall_s": round(llm_wall_s, 4),
        }
