import os
import re
from collections import Counter

ROOT = r"c:\Users\ssant\OneDrive\Desktop\2D game"

with open(os.path.join(ROOT, "index.html"), "r", encoding="utf-8") as f:
    html = f.read()

css_links = re.findall(r'<link[^>]+href="([^"]+\.css)"', html)
js_srcs = re.findall(r'<script[^>]+src="([^"]+\.js)"', html)
assets = css_links + js_srcs
for rel in assets:
    full = os.path.join(ROOT, rel.replace("/", os.sep))
    assert os.path.isfile(full), f"Missing asset: {full}"
    assert os.path.getsize(full) > 0, f"Empty asset: {full}"

raw_ids = re.findall(r'\bid="([^"]+)"', html)
dup_ids = [k for k, v in Counter(raw_ids).items() if v > 1]
assert not dup_ids, f"Duplicate IDs in index.html: {dup_ids}"
html_ids = set(raw_ids)

dynamic_ids = {
    "obj-match-count",
    "obj-p1-count",
    "obj-p2-count",
    "obj-p1n-count",
    "obj-p2f-count",
    "obj-alt-count",
    "obj-db-count",
    "obj-p1c-count",
    "obj-p2c-count",
    "obj-lr-count",
    "obj-p3-count",
    "obj-seq-count",
    "obj-sim-count",
    "obj-hf-count",
    "obj-st-count",
    "obj-mg-count",
}
missing_ids = []
for rel in js_srcs:
    full = os.path.join(ROOT, rel.replace("/", os.sep))
    with open(full, "r", encoding="utf-8") as f:
        src = f.read()
    for found_id in re.findall(r'getElementById\("([^"]+)"\)', src):
        if found_id not in html_ids and found_id not in dynamic_ids:
            missing_ids.append((rel, found_id))
assert not missing_ids, f"Missing DOM IDs: {missing_ids}"

with open(os.path.join(ROOT, "js", "config", "phases.js"), "r", encoding="utf-8") as f:
    phases_js = f.read()
phase_ids = re.findall(r'id:\s*"(L\dP\d+)"', phases_js)
assert len(phase_ids) == 20, f"Expected 20 phases, found {len(phase_ids)}: {phase_ids}"

implemented_flags = re.findall(r'id:\s*"(L\dP\d+)".*?implemented:\s*(true|false)', phases_js, re.S)
impl_true = [pid for pid, fl in implemented_flags if fl == "true"]
assert impl_true == ["L1P1", "L1P2", "L1P3", "L1P4", "L2P5", "L2P6", "L2P7", "L2P8", "L3P9", "L3P10", "L3P11", "L3P12", "L4P13", "L4P14", "L4P15", "L4P16", "L5P17", "L5P18", "L5P19", "L5P20"], f"Expected L1P1..L5P20 implemented, got {impl_true}"

for cur_mode in ("calm:", "left:", "right:"):
    assert cur_mode in phases_js, f"Missing current profile {cur_mode}"

print("Verified assets:", len(assets))
print("Verified unique static DOM IDs:", len(html_ids))
print("Verified 20 phase IDs:", ", ".join(phase_ids))
print("Verified implemented phases:", impl_true)
print("ALL PHASE 1-5 STATIC CHECKS PASSED.")
