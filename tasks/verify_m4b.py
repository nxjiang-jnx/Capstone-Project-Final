"""Check real perspective coverage in both orientations before putting text over the city."""

from verify_common import assert_base_health, assert_composition, finish_verify, run_inspect


PORTRAITS = {
    "p000": {"china_zun": (.21, .90), "taihe_hall": (.10, .85)},
    "p025": {"taihe_hall": (.17, .9)},
    "p055": {"china_zun": (.4, .98), "cctv_hq": (.18, .91), "cwt_a": (.24, .97), "cwt_b": (.2, .9)},
    "p082": {"birds_nest": (.13, .85), "water_cube": (.065, .88), "olympic_tower": (.23, .94)},
    "p100": {"china_zun": (.22, .95), "taihe_hall": (.095, .90)},
}
CHAPTERS = dict(zip(PORTRAITS, ("overview", "forbidden_city", "cbd", "olympic", "night")))


def check_portrait(views, errors):
    for tag, heroes in PORTRAITS.items():
        view = views.get(tag, {})
        if view.get("viewport") != [390, 844] or view.get("canvas") != [390, 844]:
            errors.append(f"{tag} expected 390 by 844 viewport and drawing buffer, got "
                          f"{view.get('viewport')} and {view.get('canvas')}")
        state = view.get("app_state") or {}
        if state.get("chapter") != CHAPTERS[tag] or state.get("view") != CHAPTERS[tag]:
            errors.append(f"{tag} chapter and view must agree with {CHAPTERS[tag]}, got {state}")
        if abs(state.get("progress", -1) - int(tag[1:])/100) > .005:
            errors.append(f"{tag} camera missed URL progress")
        for name, (height, fraction) in heroes.items():
            hero = (view.get("projected") or {}).get(name, {})
            rect = hero.get("rect")
            if not rect:
                errors.append(f"{tag} missing {name} from phone camera")
                continue
            left, top, right, bottom = rect
            if (bottom-top < height or top < .07 or bottom > .97 or hero.get("inFrame", 0) < fraction
                    or not .08 < (left + right) * .5 < .92):
                errors.append(f"{tag} portrait composition for {name} at {rect}, visible fraction "
                              f"{hero.get('inFrame')}. Need height {height}, fraction {fraction}, "
                              "crown below 7% of viewport and base above 97%.")
            if hero.get("invalid"):
                errors.append(f"{tag} non-finite vertices on {name}")


def main():
    errors = []
    phone = run_inspect("m4b", positions=[0, .25, .55, .82, 1], portrait=True)
    assert_base_health(phone, errors)
    check_portrait(phone.get("views", {}), errors)
    desktop = run_inspect("m4b", positions=[.25, .55, .82])
    assert_base_health(desktop, errors)
    for key in ("p025", "p055", "p082"):
        assert_composition(desktop["views"].get(key, {}), CHAPTERS[key], errors)
    phone["screenshots"].extend(desktop["screenshots"])
    return finish_verify("m4b-framing", phone, errors)


if __name__ == "__main__":
    raise SystemExit(main())
