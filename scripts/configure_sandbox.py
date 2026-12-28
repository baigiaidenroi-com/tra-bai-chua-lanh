"""C\u1ea5u h\u00ecnh API th\u1eed nghi\u1ec7m; kh\u00f4ng thay API LIVE."""
from pathlib import Path
import json, re, sys
root=Path(__file__).resolve().parents[1]
try:
    config=json.loads((root/'build-config.json').read_text(encoding='utf-8'))
    print('Ch\u1ec9 d\u00f9ng deployment GAS th\u1eed nghi\u1ec7m \u0111\u00e3 c\u00e1ch ly Master, Sheet v\u00e0 Drive kh\u1ecfi d\u1eef li\u1ec7u th\u1eadt.')
    url=input('D\u00e1n URL /exec c\u1ee7a GAS SANDBOX: ').strip()
    if not re.fullmatch(r'https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec',url):raise ValueError('URL /exec kh\u00f4ng h\u1ee3p l\u1ec7.')
    if input('Nh\u1eadp DA_CACH_LY khi \u0111\u00e3 ki\u1ec3m tra to\u00e0n b\u1ed9 con tr\u1ecf Sheet/Drive: ').strip()!='DA_CACH_LY':raise ValueError('Ch\u01b0a x\u00e1c nh\u1eadn c\u00e1ch ly.')
    config.update(sandbox_api_url=url,sandbox_isolation_confirmed=True)
    (root/'build-config.json').write_text(json.dumps(config,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print('\u0110\u00e3 l\u01b0u API SANDBOX. API LIVE gi\u1eef nguy\u00ean. Ch\u1ea1y 1_KIEM_TRA.bat ti\u1ebfp theo.')
except (ValueError,OSError,KeyboardInterrupt) as e:
    print('D\u1eebng: '+str(e));sys.exit(1)
