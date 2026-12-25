#!/usr/bin/env python3
"""Checks a Release archive for what App Store Connect and the product require.

Usage: check-archive.py App.xcarchive
"""
import plistlib
import sys
from pathlib import Path

apps = list(Path(sys.argv[1], "Products/Applications").glob("*.app"))
assert len(apps) == 1, apps
app = apps[0]
info = plistlib.loads((app / "Info.plist").read_bytes())
problems = []


def expect(key, value):
    print(f"{key} = {info.get(key)!r}")
    if info.get(key) != value:
        problems.append(f"{key} should be {value!r}")


expect("CFBundleIdentifier", "com.playgroundagc.CentVerifs")
expect("CFBundleDisplayName", "100 Vérifs")
expect("CFBundleShortVersionString", "1.0")
expect("CFBundleVersion", "1")
expect("ITSAppUsesNonExemptEncryption", False)
expect("UIDeviceFamily", [1])
# A generated Info.plist writes the iPhone orientations under a device-specific key.
orientations = {k: v for k, v in info.items() if k.startswith("UISupportedInterfaceOrientations")}
print("orientations:", orientations)
if not orientations or any(v != ["UIInterfaceOrientationPortrait"] for v in orientations.values()):
    problems.append("portrait only")
expect("MinimumOSVersion", "17.0")
expect("CFBundleSupportedPlatforms", ["iPhoneOS"])
if "CFBundleIcons" not in info:
    problems.append("no app icon")

privacy_file = app / "PrivacyInfo.xcprivacy"
if not privacy_file.exists():
    problems.append("no privacy manifest")
else:
    privacy = plistlib.loads(privacy_file.read_bytes())
    used = [t["NSPrivacyAccessedAPIType"] for t in privacy.get("NSPrivacyAccessedAPITypes", [])]
    print("privacy:", used)
    if privacy.get("NSPrivacyTracking") is not False or privacy.get("NSPrivacyCollectedDataTypes") != []:
        problems.append("the manifest must declare no tracking and no collected data")
    if used != ["NSPrivacyAccessedAPICategoryUserDefaults"]:
        problems.append("unexpected required-reason APIs")

for name in ["content.json", "scenes.json", "Assets.car"]:
    if not (app / name).exists():
        problems.append(f"missing {name}")
drawings = sorted(p.name for p in (app / "scenes").glob("*.png"))
print("drawings:", drawings)
if len(drawings) != 8 or any(n.startswith("debug-") for n in drawings):
    problems.append("expected the eight drawings and no debug overlay")

# The launch arguments that set up screens exist in Debug builds only.
binary = (app / info["CFBundleExecutable"]).read_bytes()
for word in [b"-uiTest", b"ui-test-progress", b"-screen"]:
    if word in binary:
        problems.append(f"debug launch code in the binary: {word.decode()}")

print("\n".join(f"PROBLEM: {p}" for p in problems) or "archive: all checks passed")
sys.exit(1 if problems else 0)
