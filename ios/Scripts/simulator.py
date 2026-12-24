#!/usr/bin/env python3
"""Creates an iPhone simulator on the newest iOS runtime and prints its identifier.

Usage: simulator.py small|large
"""
import json
import re
import subprocess
import sys

WANTED = {
    "small": ["iPhone SE (3rd generation)", "iPhone 13 mini", "iPhone 16e", "iPhone 17e"],
    "large": ["iPhone 17 Pro Max", "iPhone 16 Pro Max", "iPhone 16 Plus", "iPhone Air"],
}


def simctl(*args):
    return subprocess.run(["xcrun", "simctl", *args], capture_output=True, text=True)


def version(runtime):
    return [int(n) for n in re.findall(r"\d+", runtime["version"])]


size = sys.argv[1]
runtimes = [r for r in json.loads(simctl("list", "runtimes", "-j").stdout)["runtimes"]
            if r["isAvailable"] and ".iOS-" in r["identifier"]]
types = {t["name"]: t["identifier"] for t in json.loads(simctl("list", "devicetypes", "-j").stdout)["devicetypes"]}
for runtime in sorted(runtimes, key=version, reverse=True):
    for name in WANTED[size]:
        if name not in types:
            continue
        made = simctl("create", f"shots-{size}", types[name], runtime["identifier"])
        if made.returncode == 0:
            print(f"{name}, iOS {runtime['version']}", file=sys.stderr)
            print(made.stdout.strip())
            sys.exit(0)
sys.exit("no suitable simulator")
