"""\u0110\u1ea9y ngu\u1ed3n \u0111\u00e3 ki\u1ec3m tra l\u00ean nh\u00e1nh review; kh\u00f4ng ghi \u0111\u00e8 nh\u00e1nh ch\u00ednh."""
from pathlib import Path
import argparse, datetime, hashlib, json, os, re, shutil, subprocess, sys, tempfile
ROOT=Path(__file__).resolve().parents[1]
REPO='https://github.com/baigiaidenroi-com/tra-bai-chua-lanh.git'
SECRET=re.compile(rb'(?:AIza[0-9A-Za-z_-]{30,}|github_pat_[0-9A-Za-z_]{30,}|gh[pousr]_[0-9A-Za-z]{30,}|-{5}BEGIN [A-Z ]+PRIVATE KEY-{5}(?:RSA |EC |OPENSSH )?PRIVATE KEY-----)')
def run(args,cwd=ROOT,capture=False):
    result=subprocess.run(args,cwd=cwd,text=True,encoding='utf-8',errors='replace',stdout=subprocess.PIPE if capture else None,stderr=subprocess.PIPE if capture else None)
    if result.returncode:raise RuntimeError('L\u1ec7nh kh\u00f4ng th\u00e0nh c\u00f4ng: '+args[0]+' '+(args[1] if len(args)>1 else '')+'\n'+(result.stderr or ''))
    return result.stdout.strip() if capture else ''
def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def verified_sources():
    names=json.loads((ROOT/'DEPLOY_FILES.json').read_text(encoding='utf-8'))
    if not isinstance(names,list) or not names or len(names)!=len(set(names)):raise ValueError('Danh m\u1ee5c tri\u1ec3n khai kh\u00f4ng h\u1ee3p l\u1ec7.')
    for name in names:
        path=(ROOT/name).resolve()
        if not path.is_relative_to(ROOT) or not path.is_file() or (ROOT/name).is_symlink():raise ValueError('T\u1ec7p kh\u00f4ng h\u1ee3p l\u1ec7: '+name)
        if any(x.startswith('.') and x not in ('.gitignore',) for x in Path(name).parts):raise ValueError('Kh\u00f4ng \u0111\u1ea9y t\u1ec7p \u1ea9n: '+name)
        if path.suffix.lower() in ('.zip','.pem','.key','.p12','.pfx'):raise ValueError('Kh\u00f4ng \u0111\u1ea9y t\u1ec7p nh\u1ea1y c\u1ea3m: '+name)
        if SECRET.search(path.read_bytes()):raise ValueError('Ph\u00e1t hi\u1ec7n m\u1eabu kh\u00f3a b\u00ed m\u1eadt: '+name)
    return names

def stage(remote, destination, branch):
    names=verified_sources()
    baseline=json.loads((ROOT/'AUDIT_BASELINE.json').read_text(encoding='utf-8'))
    run(['git','clone','--no-tags','--',remote,str(destination)])
    head=run(['git','rev-parse','HEAD'],destination,True)
    conflicts=[]
    for name in names:
        target=destination/name
        if target.exists():
            if target.is_symlink() or not target.resolve().is_relative_to(destination.resolve()):raise ValueError('Kho c\u00f3 symlink kh\u00f4ng an to\u00e0n: '+name)
            if digest(target)!=digest(ROOT/name) and (name not in baseline or digest(target)!=baseline[name]):conflicts.append(name)
        parent=target.parent
        while parent!=destination:
            if parent.is_symlink():raise ValueError('Th\u01b0 m\u1ee5c symlink: '+name)
            parent=parent.parent
    if conflicts:raise ValueError('Kho t\u1eeb xa c\u00f3 thay \u0111\u1ed5i ngo\u00e0i ZIP g\u1ed1c; d\u1eebng \u0111\u1ec3 kh\u00f4ng m\u1ea5t m\u00e3:\n'+'\n'.join(conflicts))
    run(['git','switch','-c',branch],destination)
    for name in names:
        target=destination/name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(ROOT/name,target)
    for i in range(0,len(names),80):run(['git','add','--',*names[i:i+80]],destination)
    return head,names

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--dry-run',action='store_true');args=parser.parse_args()
    for command in ('git','node'):
        if not shutil.which(command):raise ValueError('C\u1ea7n c\u00e0i '+command+' v\u00e0 m\u1edf l\u1ea1i c\u1eeda s\u1ed5 l\u1ec7nh.')
    cfg=json.loads((ROOT/'build-config.json').read_text(encoding='utf-8'))
    if cfg.get('sandbox_isolation_confirmed') is not True:raise ValueError('Ch\u1ea1y 0_CAU_HINH_SANDBOX.bat tr\u01b0\u1edbc; ch\u01b0a x\u00e1c nh\u1eadn c\u00e1ch ly SANDBOX.')
    run([sys.executable,'scripts/check_all.py'])
    names=verified_sources()
    print('Kho: '+REPO+'\nS\u1ed1 t\u1ec7p ngu\u1ed3n: '+str(len(names)))
    if args.dry_run:
        print('Ki\u1ec3m tra c\u1ee5c b\u1ed9 ho\u00e0n t\u1ea5t. Ch\u01b0a k\u1ebft n\u1ed1i ho\u1eb7c \u0111\u1ea9y GitHub.');return
    branch='audit/s16-r1-'+datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%d-%H%M%S')
    destination=Path(tempfile.mkdtemp(prefix='s16-review-'))/'repo'
    head,names=stage(REPO,destination,branch)
    print('B\u1ea3n sao review: '+str(destination)+'\nNh\u00e1nh: '+branch+'\nCommit g\u1ed1c: '+head)
    run(['git','diff','--cached','--stat'],destination)
    if not run(['git','diff','--cached','--name-only'],destination,True):
        print('Kh\u00f4ng c\u00f3 thay \u0111\u1ed5i. Kh\u00f4ng \u0111\u1ea9y.');return
    if input('Nh\u1eadp DAY_NHANH_REVIEW \u0111\u1ec3 \u0111\u1ea9y. Kh\u00f4ng t\u1ef1 merge LIVE: ').strip()!='DAY_NHANH_REVIEW':
        print('\u0110\u00e3 h\u1ee7y. Kh\u00f4ng \u0111\u1ea9y.');return
    run(['git','commit','-m','S16 audit R1 - sandbox acceptance candidate'],destination)
    run(['git','push','--set-upstream','origin','HEAD:refs/heads/'+branch],destination)
    print('\u0110\u00e3 \u0111\u1ea9y nh\u00e1nh review. Ki\u1ec3m tra Preview tr\u00ean Vercel; ch\u01b0a merge nh\u00e1nh ch\u00ednh.')
if __name__=='__main__':
    try:main()
    except (OSError,ValueError,RuntimeError,KeyboardInterrupt) as e:print('D\u1eebng an to\u00e0n: '+str(e));sys.exit(1)
