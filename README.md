# 京华漫游 · 第 2 组期末大作业

北京地标的 Three.js 桌面漫游。故宫、国贸和奥林匹克公园分别使用独立的场景坐标和周边环境。建筑采用参数化造型，各区根据镜头调整比例和距离。

## 网页源码与离线打包

在仓库根目录运行 `python -m http.server 18745 --bind 127.0.0.1 --directory product`，然后打开 [本地预览](http://127.0.0.1:18745/)。模块化源码使用浏览器的 ES 模块和本地 Three.js r170，直接双击源码目录下的文件可能触发浏览器跨域限制。

`product/vendor/arch_sdk.js` 是建筑组件入口。`product/js/geo_kit.js` 转发这些组件，并提供纹理、随机数和批量实例化工具。建筑与场景均在 `product/` 内实现，网页运行时不访问模型服务。

如需从源码重新生成单文件网页，在 Python 3.10 或更新版本及 esbuild 0.25.12 环境下运行下列命令。esbuild 未加入 PATH 时，可加 `--esbuild` 指定可执行文件。

```bash
python scripts/pack_site.py
python scripts/pack_site.py --check-index .delivery/Beijing/index.html
```

双击 `.delivery/Beijing/index.html` 即可离线浏览。`.delivery/Beijing/Beijing-3D.zip` 只包含此网页，已内嵌脚本、样式和 Three.js 许可。开发机安装 Python 版 Playwright、Pillow 和 Chrome 后可检查真实的 SDK 调用及离线交互。

```bash
python scripts/check_sdk.py --channel chrome
python scripts/check_release.py --channel chrome
```

## 目录结构

- `serving/`：DGX Spark 本地 `vLLM` 启动脚本（`start_baseline.sh` 与 `start_optimized.sh`，仅单变量切换 Prefix Caching）
- `harness/`：自研极简 Coding Harness（沙箱、Trace、流式客户端、上下文管理、局部编辑、Three.js 自检、主循环、自动 Git 存证、CLI）
- `eval/`：OdysseyBench 与 AppWorld 统一评测适配层及零依赖本地关键词检索 `KeywordChunkMemory`
- `tasks/` 保存模块任务说明、镜头参数和只读验收脚本。最终镜头参数见 `tasks/specs/director.json`。
- `product/`：主任务产物目录（Harness 唯一允许写入的目录）
- `traces/`：两层关联 Trace（JSONL + `msgs/` 请求快照 + `service_metrics.json`）
- `dev-log/`：按课程模板记录的开发日志
- `tests/`：零 GPU 单元测试

## 在 DGX Spark 上开发

1. 在 tmux 中检查统一内存与第 2 组端口 `8102` 的占用，按可用资源配置 `GPU_MEM_UTIL`。服务命令二选一。
   ```bash
   tmux new -s vllm-g2
   ./serving/start_baseline.sh      # Baseline（关闭前缀缓存）
   # 或 ./serving/start_optimized.sh  # 优化后（开启前缀缓存）
   ```
2. 各阶段由 `scripts/module.sh` 对应到 `tasks/` 下的任务和验收命令。脚本调用本组 Harness，在独立 Git 工作树中运行 Qwen。验收通过后才提交产物并合并。运行记录保存在 Spark 的 `traces/`，原始记录与模型权重均不随网页分发。
3. 如需从组员本机访问模型，可建立 SSH 隧道。
   ```bash
   ssh -N -L 8000:127.0.0.1:8102 group2@100.64.231.68
   ```
   隧道建立后将 `--base-url` 改为 `http://127.0.0.1:8000/v1` 即可复用 `eval.odyssey_adapter.OdysseyBenchRunner` 与 `eval.appworld_adapter.AppWorldRunner`。

## 自检与单元测试（0 GPU 占用）

```bash
for f in serving/*.sh scripts/module.sh; do bash -n "$f"; done
python3 -m unittest discover -s tests -v
```
