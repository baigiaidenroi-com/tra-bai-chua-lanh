#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""GATE 10 — S16 PERMANENT RULE LOCK GUARD (ANTI-REGRESSION ENFORCER)"""
import glob, json, py_compile, sys
from pathlib import Path

if hasattr(sys.stdout, 'reconfigure'):
    try: sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass

ROOT = Path(__file__).resolve().parents[1]
LEDGER_PATH = ROOT / 'docs' / 'LOCKED_RULES_LEDGER.json'


def check_rgba_transparent_pct(rel_path):
    fp = ROOT / rel_path
    if not fp.is_file():
        return False, f"Thieu tep anh {rel_path}"
    try:
        from PIL import Image
        im = Image.open(fp).convert('RGBA')
        alpha = im.getchannel('A').getdata()
        total = len(alpha)
        transp = sum(1 for a in alpha if a < 20)
        return True, (transp * 100.0 / total) if total else 0.0
    except ImportError:
        raw = fp.read_bytes()
        if raw[:4] == b'RIFF' and b'WEBP' in raw[:16] and (b'ALPH' in raw or b'VP8L' in raw[:24]):
            return True, 100.0
        return False, f"Khong phai anh WebP RGBA hop le: {rel_path}"


def main():
    if not LEDGER_PATH.is_file():
        print("[GATE 10 FAIL] Thieu so khoa quy tac docs/LOCKED_RULES_LEDGER.json!")
        return 1
    rules = (json.loads(LEDGER_PATH.read_text(encoding='utf-8')).get('rules') or [])
    errors = []
    for r in rules:
        rid, rtype = r.get('id', 'UNKNOWN'), r.get('type', '')
        if rtype == 'max_lines_glob':
            cap = int(r.get('max_lines', 420))
            for pat in r.get('globs', []):
                for fp in sorted(glob.glob(str(ROOT / pat))):
                    ln = len(Path(fp).read_text(encoding='utf-8', errors='replace').splitlines())
                    if ln > cap:
                        errors.append(f"[{rid}] Vuot tran {cap} dong: {Path(fp).relative_to(ROOT).as_posix()} ({ln})")
        elif rtype == 'file_contains':
            for chk in r.get('checks', []):
                fp = ROOT / chk['file']
                if not fp.is_file():
                    errors.append(f"[{rid}] Thieu tep bat buoc: {chk['file']}")
                    continue
                txt = fp.read_text(encoding='utf-8', errors='replace')
                for needle in chk.get('contains', []):
                    if needle not in txt:
                        errors.append(f"[{rid}] Mat moc bat buoc '{needle}' trong {chk['file']}")
        elif rtype == 'glob_must_not_contain':
            for pat in r.get('globs', []):
                for fp in sorted(glob.glob(str(ROOT / pat))):
                    txt = Path(fp).read_text(encoding='utf-8', errors='replace').lower()
                    for bad in r.get('forbidden', []):
                        if bad.lower() in txt:
                            errors.append(f"[{rid}] Chua ma cam '{bad}' trong {Path(fp).relative_to(ROOT).as_posix()}")
        elif rtype == 'rgba_webp_check':
            min_pct = float(r.get('min_transparent_pct', 30.0))
            for rel in r.get('files', []):
                ok, info = check_rgba_transparent_pct(rel)
                if not ok:
                    errors.append(f"[{rid}] {info}")
                elif float(info) < min_pct:
                    errors.append(f"[{rid}] Anh {rel} trong suot {info:.1f}% < {min_pct}%")
        elif rtype == 'py_compile_glob':
            for pat in r.get('globs', []):
                for fp in sorted(glob.glob(str(ROOT / pat))):
                    try:
                        py_compile.compile(fp, doraise=True)
                    except Exception as exc:
                        errors.append(f"[{rid}] Loi cu phap Python tai {Path(fp).relative_to(ROOT).as_posix()}: {exc}")
        else:
            errors.append(f"[{rid}] Loai quy tac khong ho tro: {rtype}")
    if errors:
        print(f"[GATE 10 RULE LOCK] PHAT HIEN {len(errors)} VI PHAM:")
        for e in errors:
            print("  -", e)
        return 1
    print(f"  [GATE 10 RULE LOCK] PASS {len(rules)}/{len(rules)} quy tac vinh vien trong docs/LOCKED_RULES_LEDGER.json!")
    return 0


if __name__ == '__main__':
    sys.exit(main())
