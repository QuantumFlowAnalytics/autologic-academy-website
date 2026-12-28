from pathlib import Path
import json, hashlib, sys
base=Path(__file__).resolve().parent
canonical=(base/"layer-c.json").read_text(encoding="utf-8")
data=json.loads(canonical)
assert data["schema_metadata"]["version"]=="1.4.0-review"
scenarios=data["validated_scenarios"]
assert len(scenarios)==6 and len({c["scenario_id"] for c in scenarios})==6
archs={x["arch_id"] for x in data["system_architectures"]}; assert len(archs)==3
tps={x["tp_id"] for x in data["diagnostic_test_points"]};assert len(tps)==5
ops={"eq","lt","gt","between","within_tolerance","difference_within","difference_gt"}
for c in scenarios:
    assert set(c["compatible_architectures"])<=archs
    f=c["review_fixture"]; assert f["defaultArch"] in c["compatible_architectures"]
    assert set(f["mandatory"])<=tps and set(f["supplementary"])<=tps and not set(f["mandatory"])&set(f["supplementary"])
    m={v["key"]:v for v in f["measurements"]}
    assert len(m)==len(f["measurements"])
    for v in m.values():
        assert v["tp"] in tps and v["access"] in {"observation","technician"}
        if v["mode"]=="choice":assert v["value"] in v["options"]
        else: assert v["min"]<=v["value"]<=v["max"]
    for r in f["rules"]+f.get("extraRules",[]):
        assert set(r["keys"])<=m.keys()
        assert set(r["eliminates"])<=set(f["hypotheses"])
        for cond in r["condition"]:
            assert cond["key"] in m and cond["operator"] in ops
            if "otherKey" in cond: assert cond["otherKey"] in m
html=(base/"template.html").read_text(encoding="utf-8").replace("__CANONICAL__",canonical.replace("<","\\u003c")).replace("__ENGINE__",(base/"engine.js").read_text(encoding="utf-8")).replace("__UI__",(base/"ui.js").read_text(encoding="utf-8"))
if "--check" in sys.argv:
    assert (base.parent/"index.html").read_text(encoding="utf-8")==html, "Generated HTML differs from canonical sources"
else:
    (base.parent/"index.html").write_text(html,encoding="utf-8")
print("Canonical SHA256:",hashlib.sha256(canonical.encode()).hexdigest())
print("Standalone HTML SHA256:",hashlib.sha256(html.encode()).hexdigest())
print("Schema and generated build integrity PASS")
