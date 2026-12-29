"""Ki\u1ec3m tra b\u1ea3o to\u00e0n c\u1ea5u tr\u00fac, giao di\u1ec7n v\u00e0 b\u1ea3n sao GAS."""
from pathlib import Path
import hashlib, json, sys
if hasattr(sys.stdout, 'reconfigure'):
    try: sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass
if hasattr(sys.stderr, 'reconfigure'):
    try: sys.stderr.reconfigure(encoding='utf-8', errors='replace')
    except Exception: pass
ROOT=Path(__file__).resolve().parents[1]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
    baseline=json.loads((ROOT/'AUDIT_BASELINE.json').read_text(encoding='utf-8'))
    missing=[n for n in baseline if not (ROOT/n).is_file()]
    assert not missing, 'Thi\u1ebfu t\u1ec7p g\u1ed1c: '+str(missing)
    immutable=[n for n in baseline if n.startswith('assets/') or n=='frontend/css_theme.css']
    assert all(sha(ROOT/n)==baseline[n] for n in immutable), 'Giao di\u1ec7n g\u1ed1c ho\u1eb7c \u1ea3nh \u0111\u00e3 b\u1ecb thay \u0111\u1ed5i.'
    for folder in ('backend','frontend'):
        for p in (ROOT/folder).glob('*'):
            if p.suffix in ('.gs','.js','.css'):assert len(p.read_text(encoding='utf-8').splitlines())<=420, 'Qu\u00e1 420 d\u00f2ng: '+str(p)
    if (ROOT/'GS_CAN_EDIT').is_dir():
        for p in (ROOT/'GS_CAN_EDIT').glob('*.gs'):
            assert p.read_bytes()==(ROOT/'backend'/p.name).read_bytes(), 'B\u1ea3n sao GAS kh\u00f4ng \u0111\u1ed3ng b\u1ed9: '+p.name
            assert p.read_bytes()==(ROOT/'GS_CAN_EDIT'/(p.name+'.txt')).read_bytes(), 'B\u1ea3n TXT GAS l\u1ec7ch: '+p.name
    print('Package PASS: '+str(len(baseline))+' original paths; '+str(len(immutable))+' immutable files; line budget <=420.')
if __name__=='__main__':main()
