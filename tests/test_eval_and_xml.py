"""Zero-GPU tests for Qwen3 XML fallback, KeywordChunkMemory, and eval adapters."""

from __future__ import annotations

import json, sys, tempfile, threading, unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from eval.appworld_adapter import AppWorldRunner
from eval.memory_rag import KeywordChunkMemory
from eval.odyssey_adapter import OdysseyBenchRunner, sanitize_odyssey_task
from harness.llm_client import OpenAIStreamClient
from harness.tracer import TraceLogger


class _EvalMockHandler(BaseHTTPRequestHandler):
    mode = "odyssey"
    step = 0

    def log_message(self, fmt, *args):
        pass

    def do_GET(self):
        self.send_response(200); self.end_headers(); self.wfile.write(b"vllm:prefix_cache_queries_total 0\n")

    def do_POST(self):
        _ = self.rfile.read(int(self.headers.get("Content-Length", "0")))
        _EvalMockHandler.step += 1
        s = _EvalMockHandler.step
        if _EvalMockHandler.mode == "xml":
            delta = {"content": "Checking\n<tool_call>\n<function=read_file>\n<parameter=path>\ntasks/m1.md\n</parameter>\n</function>\n</tool_call>"}
        elif _EvalMockHandler.mode == "odyssey":
            if s == 1:
                delta = {"tool_calls": [{"index": 0, "id": "o1", "function": {"name": "search_memory", "arguments": "{\"query\": \"Alice 报告\"}"}}]}
            elif s == 2:
                delta = {"tool_calls": [{"index": 0, "id": "o2", "function": {"name": "office_action", "arguments": "{\"action\": {\"app\": \"email\", \"to\": \"Alice\"}}"}}]}
            else:
                delta = {"content": "Odyssey done."}
        else:
            if s == 1:
                delta = {"tool_calls": [{"index": 0, "id": "a1", "function": {"name": "execute_python", "arguments": "{\"code\": \"apis.supervisor.complete_task(answer='42')\"}"}}]}
            else:
                delta = {"content": "AppWorld done."}
        self.send_response(200); self.send_header("Content-Type", "text/event-stream"); self.end_headers()
        self.wfile.write(f"data: {json.dumps({'id': f'chatcmpl-e{s}', 'choices': [{'delta': delta}]})}\n\n".encode())
        self.wfile.write(f"data: {json.dumps({'id': f'chatcmpl-e{s}', 'choices': [], 'usage': {'prompt_tokens': 40, 'completion_tokens': 10}})}\n\n".encode())
        self.wfile.write(b"data: [DONE]\n\n")


class EvalAndXmlTest(unittest.TestCase):
    def test_xml_fallback_rag_and_eval_runners(self):
        mem = KeywordChunkMemory([{"day": 1, "msg": "给 Alice 发送 project_summary.docx"}, {"day": 2, "msg": "天气晴朗"}])
        self.assertIn("Alice", mem.search("Alice 报告"))
        clean = sanitize_odyssey_task({"query_sentence": "do it", "username": "Bob", "ground_truth_memory": "secret", "evaluation": {}})
        self.assertEqual(set(clean.keys()), {"query_sentence", "username"})

        srv = ThreadingHTTPServer(("127.0.0.1", 0), _EvalMockHandler)
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        try:
            base = f"http://127.0.0.1:{srv.server_port}/v1"
            client = OpenAIStreamClient(base_url=base, model="qwen3.8-27b")
            _EvalMockHandler.mode, _EvalMockHandler.step = "xml", 0
            resp = client.chat([{"role": "user", "content": "hi"}])
            self.assertEqual(resp.tool_calls[0]["function"]["name"], "read_file")
            self.assertEqual(json.loads(resp.tool_calls[0]["function"]["arguments"]), {"path": "tasks/m1.md"})

            with tempfile.TemporaryDirectory() as tmp:
                class _FakeEnv:
                    def step(self, action): return {"ok": True, "done": True, "action": action}
                _EvalMockHandler.mode, _EvalMockHandler.step = "odyssey", 0
                res_o = OdysseyBenchRunner(client, TraceLogger(tmp, "ody-1", "ody", base)).run(
                    {"query_sentence": "send to Alice", "ground_truth_memory": "hidden"}, [{"msg": "Alice 报告"}], _FakeEnv(),
                )
                self.assertEqual(res_o["status"], "completed")

                class _FakeWorld:
                    class task:
                        instruction = "Return 42"
                        supervisor = {"name": "Bob"}
                    done = False
                    def execute(self, code): self.done = True; return "submitted 42"
                    def task_completed(self): return self.done
                _EvalMockHandler.mode, _EvalMockHandler.step = "appworld", 0
                res_a = AppWorldRunner(client, TraceLogger(tmp, "app-1", "app", base)).run(_FakeWorld())
                self.assertEqual(res_a["status"], "completed")
                self.assertTrue((Path(tmp) / "app-1/trace.jsonl").exists())
        finally:
            srv.shutdown(); srv.server_close()
