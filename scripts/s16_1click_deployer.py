#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Backward-compatible wrapper routing to modular S16 1-Click scripts (<= 420L)."""
import subprocess
import sys
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
MAP = {"pack": "deployer_pack.py", "setup": "setup_wizard.py", "deploy": "auto_deployer.py", "restore": "auto_deployer.py"}


def main():
    mode = (sys.argv[1].lower() if len(sys.argv) > 1 else "pack").strip()
    target = MAP.get(mode)
    if not target:
        print("Usage: s16_1click_deployer.py [pack|setup|deploy|restore]")
        return 1
    cmd = [sys.executable, str(SCRIPTS / target)]
    if target == "auto_deployer.py":
        cmd.append(mode)
    cmd.extend(sys.argv[2:])
    return subprocess.run(cmd).returncode


if __name__ == "__main__":
    sys.exit(main())
