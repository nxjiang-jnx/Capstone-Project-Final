#!/usr/bin/env bash
# Run a fresh isolated task at the current commit. No edits to the source worktree.
set -euo pipefail
root=$(git rev-parse --show-toplevel)
cd "$root"
stage=${1:?Usage: scripts/module.sh 0a..0g,0..5 [additional module requirements]}
case "$stage" in
  0a) name=roof ;;
  0b) name=bridge ;;
  0c) name=glass ;;
  0d) name=tower ;;
  0e) name=lattice ;;
  0f) name=membrane ;;
  0g) name=prism ;;
  0) name=sdk ;;
  1) name=foundation ;;
  1b) name=city_light ;;
  2a) name=taihe ;;
  2) name=forbidden_city ;;
  3a) name=cctv ;;
  3) name=cbd ;;
  4) name=olympic ;;
  5) name=scroll_ui ;;
  *) echo 'Unknown stage' >&2; exit 2 ;;
esac
mode=3d
# Full districts take several source files, reviews and interactive checks.
steps=68
tokens=1250000
timeout=12600
if [[ $stage == 0* ]]; then
  mode=sdk
  steps=42
  tokens=720000
  timeout=8400
fi
python=${HARNESS_PYTHON:-$HOME/venvs/harness/bin/python}
if [[ -z ${PLAYWRIGHT_BROWSERS_PATH:-} && -d $HOME/.agy-jnx/.cache/ms-playwright ]]; then
  export PLAYWRIGHT_BROWSERS_PATH=$HOME/.agy-jnx/.cache/ms-playwright
fi
module=m${stage}-${name//_/-}
[[ -f "tasks/m${stage}_$name.md" && -f "tasks/verify_m$stage.py" ]] || { echo 'Missing specification or verifier' >&2; exit 1; }
# A long-running study may have started before the latest geometry probes.
# Check its committed result against the current brief before the next study.
case "$stage" in
  0b) "$python" tasks/verify_m0a.py ;;
  0d) "$python" tasks/verify_m0c.py ;;
  0)  "$python" tasks/verify_m0b.py
      "$python" tasks/verify_m0d.py
      "$python" tasks/verify_m0e.py
      "$python" tasks/verify_m0f.py
      # Bootstrap the skewed facade study for existing six-part build sequences.
      if [[ ! -f product/vendor/arch/prism.js ]]; then bash scripts/module.sh 0g; fi
      "$python" tasks/verify_m0g.py ;;
  1)  "$python" tasks/verify_m0.py ;;
esac
if [[ -z ${HARNESS_SERVER_PID:-} ]]; then
  for pidfile in traces/service-*/pid; do
    [[ -f $pidfile ]] || continue
    pid=$(<"$pidfile")
    if [[ $pid =~ ^[0-9]+$ && -r /proc/$pid/cmdline ]] && grep -aq 'vllm' "/proc/$pid/cmdline"; then
      export HARNESS_SERVER_PID=$pid
    fi
  done
fi
curl -fsS --noproxy '*' --max-time 8 "${HARNESS_BASE_URL:-http://127.0.0.1:8102/v1}/models" >/dev/null
run=$module-$(date -u +%Y%m%dT%H%M%SZ)-$("$python" -c 'import uuid;print(uuid.uuid4().hex[:6])')
ws="$root/.runs/$run"
mkdir -p "$root/traces" "$root/.runs"
[[ -z $(git status --porcelain --untracked-files=all -- product) ]] || { echo 'Uncommitted changes in product/' >&2; exit 1; }
git worktree add --detach "$ws" HEAD
echo "Run $run at $(git rev-parse HEAD)"
(
  cd "$ws"
  "$python" -u -m harness --mode "$mode" --vlm-review --module "$module" --run-id "$run" \
    --traces-root "$root/traces" --task-file "tasks/m${stage}_$name.md" --task "${2:-}" \
    --max-steps "$steps" --max-time "${MODULE_TIMEOUT:-$timeout}" --max-tokens "$tokens" --max-output-tokens 8192 \
    --verify-cmd "python3 tasks/verify_m$stage.py" --verify-timeout "${VERIFY_TIMEOUT:-900}"
) 2>&1 | tee "$root/traces/$run.log"
# Keep the exact Harness commit, even if specifications have advanced in main.
git merge --no-edit "$(git -C "$ws" rev-parse HEAD)"
if [[ -d "$ws/traces/verify_shots" ]]; then
  cp -a "$ws/traces/verify_shots" "$root/traces/$run/"
fi
