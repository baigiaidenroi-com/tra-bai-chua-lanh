"""Test uploader against a local bare repository only; never GitHub."""
from pathlib import Path
import importlib.util,json,subprocess,tempfile,sys
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('uploader',ROOT/'scripts/push_review.py');u=importlib.util.module_from_spec(spec);spec.loader.exec_module(u)
passed=failed=0
def test(name,fn):
    global passed,failed
    try:fn();passed+=1;print('PASS '+name)
    except Exception as e:failed+=1;print('FAIL '+name+': '+str(e))
def run(args,cwd):return subprocess.run(args,cwd=cwd,check=True,capture_output=True,text=True).stdout.strip()
def expect_reject(fn):
    try:fn()
    except ValueError:return
    raise AssertionError('Expected safe refusal')
with tempfile.TemporaryDirectory(prefix='s16-git-test-') as d:
    base=Path(d);remote=base/'remote.git';seed=base/'seed';seed.mkdir()
    run(['git','init','--bare','--initial-branch=main',str(remote)],base)
    run(['git','init','--initial-branch=main'],seed);run(['git','config','user.name','S16 Local Test'],seed);run(['git','config','user.email','test@example.invalid'],seed)
    (seed/'index.html').write_bytes((ROOT/'index.html').read_bytes())
    run(['git','add','index.html'],seed);run(['git','commit','-m','Local fixture'],seed);run(['git','remote','add','origin',str(remote)],seed);run(['git','push','origin','main'],seed)
    before=run(['git','rev-parse','refs/heads/main'],remote)
    marker=ROOT/'_uploader_unlisted_test.env';assert not marker.exists();marker.write_text('do_not_upload=true')
    dest=base/'review'
    try:
        head,names=u.stage(str(remote),dest,'audit/local-test')
        test('Uploader: staged branch is review only',lambda: (None if run(['git','branch','--show-current'],dest)=='audit/local-test' else (_ for _ in ()).throw(AssertionError('Wrong branch'))))
        test('Uploader: main and remote unchanged',lambda: (None if run(['git','rev-parse','refs/heads/main'],remote)==before==head else (_ for _ in ()).throw(AssertionError('Remote changed'))))
        test('Uploader: unknown secret file not staged',lambda: (None if not (dest/marker.name).exists() else (_ for _ in ()).throw(AssertionError('Unknown file copied'))))
        test('Uploader: source inventory staged exactly',lambda: (None if all((dest/n).read_bytes()==(ROOT/n).read_bytes() for n in names) else (_ for _ in ()).throw(AssertionError('File mismatch'))))
        (seed/'index.html').write_text('Newer remote change');run(['git','add','index.html'],seed);run(['git','commit','-m','Newer remote'],seed);run(['git','push','origin','main'],seed)
        test('Uploader: newer remote file causes refusal',lambda: expect_reject(lambda:u.stage(str(remote),base/'conflict','audit/conflict')))
    finally:marker.unlink(missing_ok=True)
    fake=base/'fake';fake.mkdir();saved=u.ROOT;u.ROOT=fake
    try:
        (fake/'secret.txt').write_text('gh'+'p_'+'x'*40);(fake/'DEPLOY_FILES.json').write_text(json.dumps(['secret.txt']))
        test('Uploader: credential pattern rejected',lambda:expect_reject(u.verified_sources))
        (fake/'DEPLOY_FILES.json').write_text(json.dumps(['../outside']))
        test('Uploader: traversal path rejected',lambda:expect_reject(u.verified_sources))
    finally:u.ROOT=saved
print(json.dumps({'passed':passed,'failed':failed}));raise SystemExit(1 if failed else 0)
