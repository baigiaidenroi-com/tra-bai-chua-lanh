"""Ki\u1ec3m tra c\u1ee5c b\u1ed9; kh\u00f4ng \u0111\u1ea9y GitHub hay ghi d\u1eef li\u1ec7u GAS."""
from pathlib import Path
import os, shutil, subprocess, sys
ROOT=Path(__file__).resolve().parents[1]
def main():
    if hasattr(sys.stdout,'reconfigure'):sys.stdout.reconfigure(encoding='utf-8')
    if not shutil.which('node'):raise RuntimeError('Thi\u1ebfu Node.js 22+.')
    env=dict(os.environ,PYTHONIOENCODING='utf-8',PYTHONUTF8='1')
    commands=[[sys.executable,'scripts/build_s16_html.py'],[sys.executable,'scripts/check_package.py'],[sys.executable,'scripts/qa_auditor_s16.py'],[sys.executable,'scripts/rule_lock_guard.py'],['node','scripts/check_syntax.cjs'],['node','tests/security_runtime.cjs'],['node','tests/integration_runtime.cjs'],['node','tests/interactions_runtime.cjs'],['node','tests/deployment_runtime.cjs'],[sys.executable,'tests/uploader_runtime.py']]
    for cmd in commands:
        print('\n>>> '+' '.join(cmd),flush=True)
        result=subprocess.run(cmd,cwd=ROOT,env=env)
        if result.returncode:raise RuntimeError('Ki\u1ec3m tra th\u1ea5t b\u1ea1i; d\u1eebng tri\u1ec3n khai: '+' '.join(cmd))
    print('\n\u0110\u1ea0T c\u1ee5c b\u1ed9. CH\u01afA PH\u00ca DUY\u1ec6T LIVE; c\u1ea7n nghi\u1ec7m thu GAS/Sheet/Vercel th\u1eadt.')
if __name__=='__main__':
    try:main()
    except (OSError,RuntimeError) as e:print(str(e));sys.exit(1)
