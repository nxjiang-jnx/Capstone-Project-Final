# 京华漫游 · 第 2 组期末大作业

用桌面版 Chrome 或 Edge 打开仓库根目录的 [index.html](./index.html)。下载到电脑后双击即可离线运行，浏览器需支持 WebGL 2。页面已内嵌 Three.js 和全部场景资源。

建议第一次观看时点击右下角的「自动漫游」，再点「沉浸」。约 80 秒的镜头从故宫中轴线出发，经国贸到达奥林匹克公园，最后回到国贸夜景。故宫、国贸和奥林匹克公园使用独立的场景与周边环境，跨区时画面叠化切换。建筑采用参数化造型，各区根据镜头调整比例和距离。

## 桌面操作

| 想做什么 | 操作 |
| --- | --- |
| 浏览和跳转 | 滚动鼠标滚轮前进或倒退，点击顶部章节直达地标。悬停在金色标记上查看名称。 |
| 改变光照 | 选择「晴空」「暮色」「夜景」，点击「随行」恢复自动切换。 |
| 自由环视 | 点击右上角的「自由环视」，拖动旋转视角，滚轮缩放。再次点击退出。 |
| 自由探索 | 点击右下角的「自由探索」或直接按 W、A、S、D。W/S 前后移动，A/D 左右平移，Q 下降，E 上升，按住 Shift 加速。 |
| 调整方向 | 在自由探索中按住鼠标右键拖动，或使用方向键。也可以按住右侧面板的移动键和方向键。 |
| 找回镜头 | R 在探索中复位。Esc 退出探索，返回进入时的漫游进度。沉浸观看时按 Esc 恢复界面。 |

在地址栏的 `index.html` 后追加 `?p=0.25` 可直接定位太和殿。进度取值为 0 到 1，`?p=0.55` 为国贸，`?p=0.82` 为奥林匹克公园，`?p=1` 为国贸夜景。

## 网页源码与离线打包

在仓库根目录运行 `python -m http.server 18745 --bind 127.0.0.1 --directory product`，然后打开 [本地预览](http://127.0.0.1:18745/)。模块化源码使用浏览器的 ES 模块和本地 Three.js r170，直接双击源码目录下的文件可能触发浏览器跨域限制。

`product/vendor/arch_sdk.js` 是建筑组件入口。`product/js/geo_kit.js` 转发这些组件，并提供纹理、随机数和批量实例化工具。建筑与场景均在 `product/` 内实现，网页运行时不访问模型服务。

如需从源码重新生成单文件网页，在 Python 3.10 或更新版本及 esbuild 0.25.12 环境下运行下列命令。esbuild 未加入 PATH 时，可加 `--esbuild` 指定可执行文件。

```bash
python scripts/pack_site.py
python scripts/pack_site.py --check-index index.html
```

双击 `.delivery/Beijing/index.html` 即可离线浏览。`.delivery/Beijing/Beijing-3D.zip` 只包含此网页，已内嵌脚本、样式和 Three.js 许可。开发机安装 Python 版 Playwright、Pillow 和 Chrome 后可检查真实的 SDK 调用及离线交互。

```bash
python scripts/check_sdk.py --channel chrome
python scripts/check_release.py --channel chrome --flight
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
