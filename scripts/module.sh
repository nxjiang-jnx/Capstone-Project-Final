#!/usr/bin/env bash
# Run a fresh isolated task at the current commit. No edits to the source worktree.
set -euo pipefail
root=$(git rev-parse --show-toplevel)
cd "$root"
stage=${1:?Usage: scripts/module.sh 0..5 [additional module requirements]}
case "$stage" in
  0) name=sdk ;;
  1) name=foundation ;;
  2) name=forbidden_city ;;
  3) name=cbd ;;
  4) name=olympic ;;
  5) name=scroll_ui ;;
  *) echo 'Expected stage 0..5' >&2; exit 2 ;;
esac
mode=3d
if [[ $stage == 0 ]]; then mode=sdk; fi
python=${HARNESS_PYTHON:-$HOME/venvs/harness/bin/python}
if [[ -z ${PLAYWRIGHT_BROWSERS_PATH:-} && -d $HOME/.agy-jnx/.cache/ms-playwright ]]; then
  export PLAYWRIGHT_BROWSERS_PATH=$HOME/.agy-jnx/.cache/ms-playwright
fi
module=m${stage}-${name//_/-}
run=$module-$(date -u +%Y%m%dT%H%M%SZ)-$("$python" -c 'import uuid;print(uuid.uuid4().hex[:6])')
ws="$root/.runs/$run"
mkdir -p "$root/traces" "$root/.runs"
git diff --quiet HEAD -- product || { echo 'Uncommitted changes in product/' >&2; exit 1; }
git worktree add --detach "$ws" HEAD
echo "Run $run at $(git rev-parse HEAD)"
(
  cd "$ws"
  "$python" -u -m harness --mode "$mode" --vlm-review --module "$module" --run-id "$run" \
    --traces-root "$root/traces" --task-file "tasks/m${stage}_$name.md" --task "${2:-}" \
    --max-steps 42 --max-time 5400 --max-tokens 720000 --max-output-tokens 8192 \
    --verify-cmd "python3 tasks/verify_m$stage.py" --verify-timeout 360
) 2>&1 | tee "$root/traces/$run.log"
# Keep the exact Harness commit, even if specifications have advanced in main.
git merge --no-edit "$(git -C "$ws" rev-parse HEAD)"
if [[ -d "$ws/traces/verify_shots" ]]; then
  cp -a "$ws/traces/verify_shots" "$root/traces/$run/"
fi
