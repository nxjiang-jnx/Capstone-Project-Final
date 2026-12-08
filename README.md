# 第 2 组期末大作业：DGX Spark 本地 Coding Agent Harness

极简且全面覆盖课程要求的命令行 Coding Agent Harness，服务于主任务（Three.js 实景建筑 3D 滚动网站）及统一评测（OdysseyBench & AppWorld）。

## 目录结构

- `serving/`：DGX Spark 本地 `vLLM` 启动脚本（`start_baseline.sh` 与 `start_optimized.sh`，仅单变量切换 Prefix Caching）
- `harness/`：自研极简 Coding Harness（沙箱、Trace、流式客户端、上下文管理、局部编辑、Three.js 自检、主循环、自动 Git 存证、CLI）
- `eval/`：OdysseyBench 与 AppWorld 统一评测适配层及零依赖本地关键词检索 `KeywordChunkMemory`
- `tasks/`：人工编写的模块任务说明与验收脚本（对 Agent 只读）
- `product/`：主任务产物目录（Harness 唯一允许写入的目录）
- `traces/`：两层关联 Trace（JSONL + `msgs/` 请求快照 + `service_metrics.json`）
- `dev-log/`：按课程模板记录的开发日志
- `tests/`：零 GPU 单元测试

## DGX Spark 启动步骤（务必在 tmux 中运行）

1. 检查统一内存与端口占用（默认第 2 组端口 `8102`，`--gpu-memory-utilization 0.32`）：
   ```bash
   tmux new -s vllm-g2
   ./serving/start_baseline.sh      # Baseline（关闭前缀缓存）
   # 或 ./serving/start_optimized.sh  # 优化后（开启前缀缓存）
   ```
2. 命令行下发主任务模块（自动规划、编码、自检、报错修复、通过后自动 Git Commit）：
   ```bash
   python3 -m harness \
     --workspace . \
     --module m1-scene \
     --task-file tasks/m1.md \
     --verify-cmd "python3 tasks/verify_m1.py" \
     --base-url http://127.0.0.1:8102/v1 \
     --model qwen3.8-27b
   ```
3. 本地电脑通过 SSH 隧道接入（OdysseyBench / AppWorld 在组员本机运行）：
   ```bash
   ssh -N -L 8000:127.0.0.1:8102 group2@100.64.231.68
   ```
   隧道建立后将 `--base-url` 改为 `http://127.0.0.1:8000/v1` 即可复用 `eval.odyssey_adapter.OdysseyBenchRunner` 与 `eval.appworld_adapter.AppWorldRunner`。

## 自检与单元测试（0 GPU 占用）

```bash
bash -n serving/*.sh
python3 -m unittest discover -s tests -v
```
