"""Check real texture allocations without changing the starting chapter or drawing extra frames."""
from verify_common import assert_base_health, assert_composition, finish_verify, run_inspect
from verify_m2d import WORLD_PROBE, check_location


RESOURCE_PROBE = """async () => {
    const world = """ + WORLD_PROBE + """;
    const state = __app.getState();
    const renderer = __renderer, scene = __scene, gpu = renderer.getContext();
    const parallel = !!gpu.getExtension("KHR_parallel_shader_compile");
    const initial = world();
    const roots = Object.values(__landmarks).concat(
        ["urban_base","palace_setting","park_setting"].map(k=>scene.getObjectByName(k)));
    const hidden = new Set(), displayed = new Set();
    for (const root of roots) root.traverse(o=>{
        const collection = root.visible ? displayed : hidden;
        for(const m of Array.isArray(o.material)?o.material:[o.material]){
            if(!m)continue;
            for(const t of Object.values(m)) if(t?.isCanvasTexture)collection.add(t);
        }
    });
    for(const v of displayed)hidden.delete(v);
    const known=()=>[...hidden].filter(t=>renderer.properties.has(t)
        && renderer.properties.get(t).__webglTexture).length;
    const startTime=performance.now(), startFrame=renderer.info.render.frame;
    const needed=Math.min(5,hidden.size);
    while(parallel && known()<needed && performance.now()-startTime<18000){
        await new Promise(requestAnimationFrame);
    }
    const after=world();
    const stable=JSON.stringify(initial)===JSON.stringify(after) &&
        __app.getState().progress===state.progress && roots.every(o=>o.parent===scene);
    return {...after,parallel,stable,hidden:hidden.size,resident:known(),needed,
        elapsed:Math.round(performance.now()-startTime),frames:renderer.info.render.frame-startFrame};
}"""


def main():
    issues = []
    stops = [.25, .55, .82, 1]
    report = run_inspect("m5g", positions=stops, measurement=RESOURCE_PROBE)
    assert_base_health(report, issues)
    frames = list(report.get("views", {}).values())
    if len(frames) != len(stops):
        issues.append("Missing cold entry frames")
    for p, view in zip(stops, frames):
        check_location(view, p, issues)
        if p <= .82:
            assert_composition(view, {.25:"forbidden_city", .55:"cbd", .82:"olympic"}[p], issues)
        data = view.get("measurement") or {}
        print("Entry", p, "textures resident", data.get("resident"), "of", data.get("hidden"))
        if not data.get("stable"):
            issues.append(f"An object or the visible location changed during warmup at {p}")
        if data.get("parallel") and data.get("resident", 0) < data.get("needed", 1):
            issues.append(f"Background texture uploads missing at {p}: {data}")
    return finish_verify("m5g-resources", report, issues)


if __name__ == "__main__":
    raise SystemExit(main())
