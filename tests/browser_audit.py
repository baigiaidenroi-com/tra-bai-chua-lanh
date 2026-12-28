"""Local Chromium + mock GAS; does not contact live infrastructure."""
from pathlib import Path
import json, subprocess, time, urllib.request, traceback, os, base64, re
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get('S16_EVIDENCE_DIR',ROOT/'audit'/'browser'))
OUT.mkdir(parents=True,exist_ok=True)
server=subprocess.Popen(['node',str(ROOT/'tests/browser_server.cjs')],stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
results=[]
try:
    for _ in range(30):
        try:urllib.request.urlopen('http://127.0.0.1:8765/sandbox.html',timeout=1);break
        except OSError:time.sleep(.2)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
        for name,width,height,blocked in [('desktop',1440,1000,False),('mobile',390,844,False),('storage_blocked',390,844,True)]:
            context=browser.new_context(viewport={'width':width,'height':height},device_scale_factor=1)
            page=context.new_page();page.set_default_timeout(10000);errors=[];calls=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            def api_bridge(url,payload):
                assert re.fullmatch(r'https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/(exec|dev)',url)
                request=urllib.request.Request('http://127.0.0.1:8765/__api',data=payload.encode(),headers={'Content-Type':'application/json'})
                out=json.loads(urllib.request.urlopen(request,timeout=20).read())
                calls.append({'mode':json.loads(payload).get('mode'),'status':out.get('status')})
                return out
            page.expose_function('s16TestApiBridge',api_bridge)
            images={'assets/'+f.name:'data:image/webp;base64,'+base64.b64encode(f.read_bytes()).decode() for f in (ROOT/'assets').glob('*.webp')}
            bootstrap="window.fetch=async function(url,opts){var data=await window.s16TestApiBridge(url,opts.body);return {ok:true,status:200,json:async()=>data}};"
            bootstrap+="window.__testImages="+json.dumps(images)+";new MutationObserver(function(){document.querySelectorAll('img').forEach(function(i){var s=i.getAttribute('src');if(window.__testImages[s])i.src=window.__testImages[s];})}).observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});"
            if blocked:bootstrap+="for(const k of ['localStorage','sessionStorage'])Object.defineProperty(window,k,{get(){throw new DOMException('Blocked','SecurityError')}});"
            else:bootstrap+="for(const k of ['localStorage','sessionStorage']){const m=new Map();Object.defineProperty(window,k,{value:{getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear(),key:i=>Array.from(m.keys())[i],get length(){return m.size}}})};"
            html=(ROOT/'sandbox.html').read_text(encoding='utf-8')
            html=re.sub(r'<script src=[^>]+></script>','',html)
            html=html.replace('<head>','<head><script>'+bootstrap+'</script>',1)
            try:
                page.set_content(html,wait_until='domcontentloaded')
                page.locator('[data-act="toggleSbBtn"]').click()
                page.screenshot(path=str(OUT/(name+'_login.png')),full_page=True)
                page.locator('[data-act="pickGrade"][data-val="SANDBOX"]').click()
                page.locator('[data-act="pickPet"]').first.click()
                page.locator('#s16LoginId').fill('HS01');page.locator('#s16LoginCode').fill('StudentCode-01');page.locator('#s16BtnLogin').click()
                page.wait_for_function("AppState.screen==='dashboard'",timeout=12000)
                page.screenshot(path=str(OUT/(name+'_dashboard.png')),full_page=True)
                assert page.evaluate('!!AppState.studentToken')
                assert page.evaluate("getComputedStyle(document.getElementById('s16VK')).visibility==='hidden'")
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'), 'Horizontal overflow'
                page.evaluate("s16StartFlashcard('vocab','Unit 7 - P1')")
                page.wait_for_function("AppState.screen==='flashcard'")
                assert page.evaluate('AppState.exam.qs.length')==2
                page.locator('[data-act="flipFc"]').first.click()
                page.screenshot(path=str(OUT/(name+'_flashcard.png')),full_page=True)
                assert page.evaluate('!!AppState.exam.flipped[0]')
                assert not errors, errors
                results.append({'case':name,'passed':True,'calls':calls,'page_errors':errors,'scope':'offline DOM + actual GAS in local mock; fetch bridge and storage simulation; CDN/charts/real HTTP/cloud not validated'})
            except Exception as e:
                page.screenshot(path=str(OUT/(name+'_failure.png')),full_page=True)
                results.append({'case':name,'passed':False,'error':str(e),'calls':calls,'page_errors':errors,'traceback':traceback.format_exc()})
            page.evaluate("window.s16TestApiBridge=async()=>({status:'ok',auditProtocol:2});if(typeof HeartbeatMgr!=='undefined')HeartbeatMgr.stop();")
            page.wait_for_timeout(200)
            context.close()
        browser.close()
finally:
    server.terminate();server.wait(timeout=5)
(OUT/'browser_results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(results,ensure_ascii=False,indent=2))
raise SystemExit(0 if all(x['passed'] for x in results) else 1)
