#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Local Web UI (HTML/CSS/JS) for S16 AI Key Hub Pro — AQ. · AIza · GROQ Key Manager by Gmail."""
from __future__ import annotations

try:
    from modules.studio_extra_tabs import EXTRA_TAB_BUTTONS_HTML, EXTRA_TAB_JS, EXTRA_TAB_VIEWS_HTML
except ImportError:
    from ocr_studio.modules.studio_extra_tabs import EXTRA_TAB_BUTTONS_HTML, EXTRA_TAB_JS, EXTRA_TAB_VIEWS_HTML

KEY_HUB_HTML = r"""<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>S16 AI Key Hub Pro — Quản Lý API Key (AQ. · AIza · GROQ gsk_) Theo Gmail</title>
<style>
  :root{--bg:#f4f6fb;--card:#ffffff;--ink:#0f172a;--muted:#64748b;--bd:#1e293b;--ok:#16a34a;--warn:#d97706;--err:#dc2626;--pri:#4f46e5;--blue:#2563eb;}
  *{box-sizing:border-box}
  body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--ink);font-size:13.5px}
  .wrap{max-width:1280px;margin:0 auto;padding:14px}
  .hero{background:#111827;color:#fff;border:2.5px solid #000;border-radius:14px;padding:14px 18px;box-shadow:4px 4px 0 #000;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
  .hero h1{margin:0;font-size:17px;letter-spacing:.2px}
  .hero p{margin:4px 0 0;font-size:12px;color:#cbd5e1}
  .card{background:var(--card);border:2px solid var(--bd);border-radius:12px;padding:14px;margin-top:12px;box-shadow:3px 3px 0 #cbd5e1}
  .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .between{justify-content:space-between}
  .btn{border:2px solid #0f172a;border-radius:9px;padding:7px 12px;font-weight:800;font-size:12.5px;cursor:pointer;background:#fff;color:#0f172a;transition:transform .08s}
  .btn:hover{transform:translateY(-1px)}
  .btn:disabled{opacity:.55;cursor:not-allowed;transform:none}
  .btn-pur{background:#6d28d9;color:#fff}
  .btn-blue{background:#2563eb;color:#fff}
  .btn-green{background:#0f766e;color:#fff}
  .btn-org{background:#d97706;color:#fff}
  .btn-red{background:#dc2626;color:#fff}
  .btn-dark{background:#0f172a;color:#fff}
  .btn-sm{padding:4px 9px;font-size:11.5px;border-radius:7px}
  .tabs{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
  .tab{border:2px solid #0f172a;border-radius:999px;padding:7px 14px;font-weight:800;font-size:12.5px;cursor:pointer;background:#fff}
  .tab.active{background:#0f172a;color:#fff}
  .pills{display:flex;gap:7px;flex-wrap:wrap;margin-top:8px}
  .pill{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;font-weight:800;font-size:11.5px;border:1.5px solid #cbd5e1;background:#f8fafc}
  .pill-ok{background:#dcfce7;border-color:#16a34a;color:#14532d}
  .pill-bad{background:#fee2e2;border-color:#ef4444;color:#991b1b}
  .pill-aq{background:#ede9fe;border-color:#7c3aed;color:#5b21b6}
  .pill-aiza{background:#dbeafe;border-color:#2563eb;color:#1e40af}
  .pill-groq{background:#d1fae5;border-color:#059669;color:#065f46}
  .banner{padding:10px 13px;border-radius:10px;border:1.5px solid #86efac;background:#f0fdf4;color:#14532d;font-weight:800;font-size:12.5px;margin-bottom:10px}
  .banner-warn{border-color:#fcd34d;background:#fffbeb;color:#92400e}
  .banner-err{border-color:#fca5a5;background:#fef2f2;color:#991b1b}
  .tbl-wrap{overflow-x:auto}
  table{width:100%;border-collapse:collapse;font-size:12.5px}
  th,td{border-bottom:1px solid #e2e8f0;padding:8px 8px;text-align:center;vertical-align:middle}
  th{background:#0f172a;color:#fff;font-size:11.5px;white-space:nowrap}
  th:first-child,td:first-child{text-align:left}
  .badge{display:inline-block;padding:3px 9px;border-radius:999px;font-weight:800;font-size:11px;border:1px solid transparent;white-space:nowrap}
  .b-ok{background:#dcfce7;color:#15803d;border-color:#86efac}
  .b-rpm{background:#fef9c3;color:#a16207;border-color:#fde047}
  .b-rpd{background:#fee2e2;color:#b91c1c;border-color:#fca5a5}
  .b-ov{background:#ffedd5;color:#c2410c;border-color:#fdba74}
  .b-err{background:#f1f5f9;color:#475569;border-color:#cbd5e1}
  .grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px}
  .inp,textarea{width:100%;padding:8px 10px;border:2px solid #cbd5e1;border-radius:8px;font-family:inherit;font-size:13px;background:#fff}
  .inp:focus,textarea:focus{outline:none;border-color:#2563eb}
  .mono{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11.5px;color:#475569}
  .logbox{background:#0f172a;color:#e2e8f0;border-radius:10px;padding:10px 12px;font-family:ui-monospace,Consolas,monospace;font-size:12px;max-height:280px;overflow:auto;white-space:pre-wrap}
  .toast{position:fixed;bottom:16px;right:16px;background:#0f172a;color:#fff;padding:10px 14px;border-radius:10px;border:2px solid #facc15;font-weight:800;font-size:12.5px;display:none;z-index:99;max-width:440px}
</style>
</head>
<body>
<div class="wrap">
  <div class="hero">
    <div>
      <h1>🔑 S16 AI KEY HUB PRO — QUẢN LÝ API KEY (AQ. · AIza · GROQ gsk_) THEO GMAIL</h1>
      <p>Lưu cục bộ 100% trên máy (keys_vault.json · 0% lộ lên GitHub) • Hỗ trợ đồng thời Key AQ. (Vertex Express) &amp; AIza (AI Studio) • Soi LIVE &amp; Chạy OCR 1-Click</p>
    </div>
    <div class="row">
      <button class="btn btn-pur" id="btnProbe" onclick="runProbe()">⚡ Soi Thật LIVE (<span id="hdrCnt">0</span> Key)</button>
      <button class="btn btn-blue" id="btnSyncModel" onclick="runSyncModels()">🔄 Đồng Bộ Model</button>
      <button class="btn btn-green" id="btnTestRot" title="Thử gọi 1 lệnh thật — dừng ngay ở key đầu tiên sống để tiết kiệm quota. Muốn soi hết 17 key bấm ⚡ Soi Thật LIVE." onclick="runTestRotation()">🧪 Thử 1 Lệnh (Dừng Ở Key #1 Sống)</button>
      <button class="btn btn-org" id="btnClearCd" onclick="runClearCooldown()">🧹 Xả Cooldown</button>
    </div>
  </div>

  <div class="tabs">
    <button class="tab active" id="tabMatrix" onclick="switchTab('matrix')">📊 Ma Trận LIVE (Key × Model)</button>
    <button class="tab" id="tabManage" onclick="switchTab('manage')">⚙️ Quản Lý &amp; Thêm Key (<span id="tabCnt">0</span>)</button>
    <button class="tab" id="tabRun" onclick="switchTab('run')">🚀 Chạy Xưởng OCR 1-Click</button>
    <button class="tab" id="tabDrive" onclick="switchTab('drive')">🌐 1-Click Drive Tổng → S16</button>
__EXTRA_TAB_BUTTONS__
  </div>

  <div id="viewMatrix" class="card">
    <div style="font-weight:800;font-size:12px;color:var(--muted);">Sức khỏe từng Model:</div>
    <div id="modelHealthPills" class="pills"></div>
    <div id="probeBanner" class="banner" style="margin-top:10px;">Chưa soi LIVE — bấm nút <b>⚡ Soi Thật LIVE</b> để quét toàn bộ dàn key.</div>
    <div style="font-size:11.5px;color:var(--muted);margin-bottom:8px;">
      Chú thích dễ hiểu: 🟢 <b>Sẵn sàng</b> (chạy ngay) • 🟡 <b>Nghỉ 1 phút</b> (RPM: chờ 60s tự hồi) • 🔴 <b>Hết ngày</b> (RPD: ~15h chiều mai tự hồi) • ⛔ <b>HẠN=0</b> (khóa free) • 🟠 <b>Server bận</b> (503 tạm thời) • ⚪ <b>Ko có model</b> (404 bình thường) • ❌ <b>Key hỏng</b> (401/403 cần thay)
    </div>
    <div id="diagTip" class="banner banner-warn" style="display:none;font-size:12px;"></div>
    <div class="tbl-wrap">
      <table>
        <thead id="matrixHead"></thead>
        <tbody id="matrixBody"></tbody>
      </table>
    </div>
  </div>

  <div id="viewManage" class="card" style="display:none;">
    <div class="grid2">
      <div style="border:1.5px solid #e2e8f0;border-radius:10px;padding:12px;background:#f8fafc;">
        <div style="font-weight:900;margin-bottom:8px;">➕ Thêm 1 Key Kèm Gmail (Hỗ trợ cả AQ. · AIza · GROQ gsk_)</div>
        <label style="font-size:11.5px;font-weight:800;">Tài khoản Gmail quản lý:</label>
        <input id="inEmail" class="inp" placeholder="vd: nguyenbinhtam001@gmail.com" style="margin:3px 0 8px;">
        <label style="font-size:11.5px;font-weight:800;">API Key (AQ.Ab8... hoặc AIza...):</label>
        <input id="inKey" class="inp mono" placeholder="Dán key AQ.Ab8..., AIza... hoặc Groq gsk_... vào đây..." style="margin:3px 0 8px;">
        <label style="font-size:11.5px;font-weight:800;">Ghi chú (tùy chọn):</label>
        <input id="inNote" class="inp" placeholder="vd: Gmail dự phòng nhóm 1" style="margin:3px 0 10px;">
        <button class="btn btn-dark" onclick="addSingleKey()">💾 LƯU KEY NÀY</button>
      </div>
      <div style="border:1.5px solid #e2e8f0;border-radius:10px;padding:12px;background:#f8fafc;">
        <div style="font-weight:900;margin-bottom:6px;">📋 Dán Hàng Loạt (Nhiều Gmail + Key AQ./AIza Hoặc JSON VAM PRO)</div>
        <div style="font-size:11px;color:var(--muted);margin-bottom:6px;">Mỗi dòng: <code>gmail@gmail.com | AQ.Ab8...</code> hoặc <code>gmail, key</code> hoặc dán nguyên JSON xuất từ VAM PRO.</div>
        <textarea id="inBulk" rows="6" class="mono" placeholder="nguyenbinhtam001@gmail.com | AQ.Ab8...&#10;leengocnu001@gmail.com | gsk_..."></textarea>
        <div class="row" style="margin-top:8px;">
          <button class="btn btn-blue" onclick="importBulkKeys()">📥 NHẬP HÀNG LOẠT</button>
          <button class="btn" onclick="exportBackup()">💾 Tải Bản Sao Lưu (.json)</button>
        </div>
      </div>
    </div>
    <div style="font-weight:900;margin:14px 0 6px;">🗂️ Danh Sách Toàn Bộ Key Đang Lưu</div>
    <div class="tbl-wrap">
      <table>
        <thead><tr><th># &amp; Tài khoản Gmail</th><th>Loại &amp; Key (Che)</th><th>Ghi chú</th><th>Lượt dùng</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
        <tbody id="manageBody"></tbody>
      </table>
    </div>
  </div>

  <div id="viewRun" class="card" style="display:none;">
    <div class="row between" style="margin-bottom:10px;">
      <div>
        <div style="font-weight:900;font-size:14px;">🚀 ĐIỀU KHIỂN XƯỞNG OCR HYBRID 5 TẦNG (1-CLICK)</div>
        <div id="ocrInfo" style="font-size:12px;color:var(--muted);margin-top:2px;">Đang tải trạng thái thư mục benchmark_input/...</div>
      </div>
      <div class="row">
        <button class="btn" onclick="openFolder('input')">📂 Mở benchmark_input</button>
        <button class="btn" onclick="openFolder('output')">📂 Mở output</button>
        <button class="btn btn-org" onclick="loadLatestLog()">📋 Xem Full Log Lỗi</button>
        <button class="btn" onclick="loadState()">🔄 Làm mới</button>
      </div>
    </div>
    <div class="row" style="margin-bottom:10px;">
      <button class="btn btn-pur" id="btnRunHybrid" onclick="runOcrTask('hybrid')">⚡ Chạy OCR Hybrid (AQ./AIza + RapidOCR + DOCX + TS10)</button>
      <button class="btn btn-dark" id="btnRunOffline" onclick="runOcrTask('offline')">💻 Chạy 100% Offline CPU</button>
      <button class="btn btn-blue" id="btnRunBench" onclick="runOcrTask('benchmark')">🧪 Chạy Benchmark 5 Mẫu Khó</button>
      <button class="btn btn-green" id="btnRunSync" onclick="runOcrTask('sync')">☁️ Đồng Bộ Lên Google Drive / Web Admin</button>
      <button class="btn btn-red" id="btnSoftStop" onclick="requestSoftStop()">🛑 Dừng An Toàn &amp; Lưu Drive</button>
    </div>
    <div class="banner" style="margin-bottom:10px;">💡 <b>Phân vai tiết kiệm 70–100% token Gemini:</b> Tầng 4 (Ép khuôn JSON + Vá 5 Cổng) ưu tiên chạy <b>GROQ gsk_</b> trước (cực nhanh, ít đụng quota) • Tầng 3 (OCR ảnh scan mờ) dùng <b>Gemini AQ./AIza</b> làm chính → dự phòng <b>Groq Vision</b> → <b>RapidOCR CPU</b>.</div>
    <div id="ocrLog" class="logbox">Sẵn sàng. Hãy thả đề (.docx/.pdf/.jpg) vào benchmark_input/ rồi bấm nút chạy phía trên.</div>
  </div>
  <div id="viewDrive" class="card" style="display:none;">
    <div style="font-weight:900;font-size:14px;margin-bottom:6px;">🌐 BƯỚC 1: DÁN 1 LINK FOLDER TỔNG GOOGLE DRIVE → TỰ ĐỘNG XỬ LÝ TỪ A → Z</div>
    <div class="banner" style="margin-bottom:10px;">
      <b>Tự động 4 chặng (v3.51):</b> (1) Quét đệ quy <b>mọi thư mục con/cháu</b> (kể cả folder 70–200 file) • (2) Ưu tiên tải gốc bằng phiên Edge đã đăng nhập • (3) File <b>khóa nút tải (View-only)</b> tự cuộn chụp trang gốc sắc nét đóng thành PDF • (4) Tự nạp vào <code>benchmark_input/</code> và chạy luôn <b>OCR 5× + Xuất Word + Nạp Kho TS10</b>!
    </div>
    <label style="font-size:12px;font-weight:800;">Dán Link Folder Tổng Google Drive (hoặc 1 File lẻ):</label>
    <input id="inDriveUrl" class="inp mono" placeholder="https://drive.google.com/drive/folders/..." style="margin:4px 0 10px;">
    <div class="row" style="margin-bottom:10px;">
      <label style="font-size:12px;font-weight:800;display:flex;align-items:center;gap:5px;cursor:pointer;">
        <input id="chkDriveAutoOcr" type="checkbox" checked> Tự động chạy OCR 5× + Nạp TS10 ngay sau khi thu xong Drive
      </label>
      <label style="font-size:12px;font-weight:800;">Tối đa tệp: <input id="inDriveMaxFiles" type="number" value="200" min="1" max="300" style="width:68px;padding:4px 6px;border:1.5px solid #cbd5e1;border-radius:6px;"></label>
    </div>
    <div class="row" style="margin-bottom:10px;">
      <button class="btn btn-pur" id="btnDriveStart" onclick="startDriveAutoIntake()">🚀 BẮT ĐẦU TỰ ĐỘNG A → Z</button>
      <button class="btn btn-org" onclick="confirmDriveEdgeLogin()">✔ Đã Đăng Nhập Google Trên Edge → Chạy Tiếp</button>
      <button class="btn btn-red" onclick="requestSoftStop()">🛑 Dừng An Toàn &amp; Lưu Checkpoint</button>
      <button class="btn" onclick="openFolder('input')">📂 Mở benchmark_input</button>
    </div>
    <div id="driveLog" class="logbox">Sẵn sàng. Dán 1 link Folder Tổng Google Drive vào ô trên rồi bấm "🚀 BẮT ĐẦU TỰ ĐỘNG A → Z".</div>
  </div>
__EXTRA_TAB_VIEWS__
</div>
<div id="toast" class="toast"></div>

<script>
let STATE = null;
let CUR_TAB = 'matrix';
let POLL_TMR = null;

function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function showDiag(msg){const d=document.getElementById('diagTip');d.style.display='block';d.textContent='🔍 Chi tiết ô vừa bấm: '+msg;}
function toast(msg){const t=document.getElementById('toast');t.textContent=msg;t.style.display='block';clearTimeout(t._tm);t._tm=setTimeout(()=>{t.style.display='none';},4200);}
async function api(path, method='GET', body=null){
  const opt={method,headers:{'Content-Type':'application/json'}};
  if(body!==null) opt.body=JSON.stringify(body);
  const r=await fetch(path,opt);
  return await r.json();
}
function switchTab(t){
  CUR_TAB=t;
  ['matrix','manage','run','drive','web','radar'].forEach(k=>{
    const v=document.getElementById('view'+k[0].toUpperCase()+k.slice(1));
    const b=document.getElementById('tab'+k[0].toUpperCase()+k.slice(1));
    if(v) v.style.display=(k===t?'block':'none');
    if(b) b.classList.toggle('active',k===t);
  });
}
function cellBadge(c){
  if(!c||!c.status) return '<span class="badge b-err">—</span>';
  const st=c.status, rawTip=(c.gateway?c.gateway+' • ':'')+(c.model?c.model+' • ':'')+(c.ms?c.ms+'ms • ':'')+(c.message||'OK'), tip=esc(rawTip);
  const clk=' onclick="showDiag(this.title)" style="cursor:pointer"';
  if(st==='OK') return '<span class="badge b-ok" title="'+tip+'"'+clk+'>🟢 Sẵn sàng</span>';
  if(st==='RPM') return '<span class="badge b-rpm" title="'+tip+'"'+clk+'>🟡 Nghỉ 1 phút</span>';
  if(st==='LIMIT0') return '<span class="badge b-rpd" title="'+tip+'"'+clk+'>⛔ HẠN=0</span>';
  if(st==='RPD') return '<span class="badge b-rpd" title="'+tip+'"'+clk+'>🔴 Hết ngày</span>';
  if(st==='QUOTA_429') return '<span class="badge b-ov" title="'+tip+'"'+clk+'>🟠 429 Tạm chặn</span>';
  if(st==='OVERLOAD') return '<span class="badge b-ov" title="'+tip+'"'+clk+'>🟠 Server bận</span>';
  if(st==='NOT_FOUND') return '<span class="badge b-err" title="'+tip+'"'+clk+'>⚪ Ko có model</span>';
  return '<span class="badge b-err" title="'+tip+'"'+clk+'>❌ Key lỗi ('+esc(c.badge||st)+')</span>';
}
function kindBadge(k){
  if(k==='AQ_VERTEX') return '<span class="pill pill-aq">AQ · Vertex</span>';
  if(k==='AIZA_STUDIO') return '<span class="pill pill-aiza">AIza · Studio</span>';
  if(k==='GROQ') return '<span class="pill pill-groq">⚡ GROQ · gsk_</span>';
  return '<span class="pill">KHÁC</span>';
}
function renderAll(){
  if(!STATE) return;
  const v=STATE.vault||{models:[],keys:[]};
  document.getElementById('hdrCnt').textContent=v.enabled_keys||0;
  document.getElementById('tabCnt').textContent=v.total_keys||0;
  const gPill = v.groq_enabled>0 ? '<span class="'+(v.groq_alive>0?'pill pill-ok':'pill pill-bad')+'">'+(v.groq_alive>0?'🟢 ':'🔴 ')+'⚡ GROQ-70B ('+(v.groq_alive||0)+'/'+(v.groq_enabled||0)+')</span>' : '';
  document.getElementById('modelHealthPills').innerHTML=gPill+(v.models||[]).map(m=>{
    const cls=m.alive>0?'pill pill-ok':'pill pill-bad';
    return '<span class="'+cls+'">'+(m.alive>0?'🟢 ':'🔴 ')+esc(m.label)+' ('+m.alive+'/'+m.total+')</span>';
  }).join('');
  const bn=document.getElementById('probeBanner');
  if(v.last_probe_at){
    bn.className='banner';
    bn.innerHTML='✅ ĐÃ SOI XONG '+v.enabled_keys+'/'+v.total_keys+' KEY (lúc '+esc(v.last_probe_at)+')';
  }else{
    bn.className='banner banner-warn';
    bn.innerHTML='⚠️ Chưa soi LIVE — hãy thêm key ở tab <b>Quản Lý &amp; Thêm Key</b> rồi bấm <b>⚡ Soi Thật LIVE</b>.';
  }
  const mCols=(v.models||[]).map(m=>'<th>'+esc(m.label)+'<br><small style="font-weight:500;opacity:.8">'+esc(m.tier)+'</small></th>').join('');
  document.getElementById('matrixHead').innerHTML='<tr><th>Key &amp; Tài khoản Gmail</th>'+mCols+'<th>Sống</th></tr>';
  document.getElementById('matrixBody').innerHTML=(v.keys||[]).map(k=>{
    const isG=(k.kind==='GROQ');
    const cells=isG
      ? (v.models||[]).map((m,idx)=>idx===0 ? ('<td>'+cellBadge((k.probe||{}).GROQ)+'</td>') : '<td style="color:#94a3b8;font-size:11px;">N/A</td>').join('')
      : (v.models||[]).map(m=>'<td>'+cellBadge((k.probe||{})[m.id])+'</td>').join('');
    const kLbl=isG?'GROQ':(k.kind==='AQ_VERTEX'?'VERTEX AQ':'AI STUDIO');
    const op=k.enabled?'':'style="opacity:.48"';
    return '<tr '+op+'><td><b>#'+k.index+' '+esc(k.email)+'</b><br><span class="mono">'+esc(kLbl)+' • '+esc(k.masked_key)+' • '+k.uses+' lượt</span></td>'+cells+'<td><span class="badge '+(k.alive_count>0?'b-ok':'b-rpd')+'">'+k.alive_count+'/'+k.total_models+'</span></td></tr>';
  }).join('')||'<tr><td colspan="10" style="padding:18px;color:var(--muted);">Chưa có API Key nào — chuyển sang tab <b>⚙️ Quản Lý &amp; Thêm Key</b> để dán dàn Gmail + Key AQ./AIza!</td></tr>';

  document.getElementById('manageBody').innerHTML=(v.keys||[]).map(k=>
    '<tr><td><b>#'+k.index+'</b> <input class="inp" style="max-width:250px;padding:4px 7px;font-size:12px;" value="'+esc(k.email)+'" onchange="editKey(\''+esc(k.id)+'\',this.value,null,null)"></td>'+
    '<td>'+kindBadge(k.kind)+' <span class="mono">'+esc(k.masked_key)+'</span></td>'+
    '<td><input class="inp" style="max-width:170px;padding:4px 7px;font-size:12px;" value="'+esc(k.note)+'" placeholder="Ghi chú..." onchange="editKey(\''+esc(k.id)+'\',null,this.value,null)"></td>'+
    '<td><b>'+k.uses+'</b></td>'+
    '<td><button class="btn btn-sm '+(k.enabled?'btn-green':'')+'" onclick="editKey(\''+esc(k.id)+'\',null,null,'+(!k.enabled)+')">'+(k.enabled?'ĐANG BẬT':'ĐÃ TẮT')+'</button></td>'+
    '<td><button class="btn btn-sm btn-red" onclick="delKey(\''+esc(k.id)+'\')">Xóa</button></td></tr>'
  ).join('')||'<tr><td colspan="6" style="padding:16px;color:var(--muted);">Chưa có key nào trong két sắt cục bộ.</td></tr>';

  const oc=STATE.ocr||{};
  document.getElementById('ocrInfo').innerHTML='Thư mục <b>benchmark_input/</b> hiện có <b>'+(oc.input_count||0)+'</b> tệp đề • RapidOCR Offline: <b>'+esc(oc.rapidocr_status||'?')+'</b>'+(oc.running?' • <span style="color:#d97706;font-weight:900;">⏳ ĐANG CHẠY...</span>':'');
  if(oc.log) document.getElementById('ocrLog').textContent=oc.log;
  ['btnRunHybrid','btnRunOffline','btnRunBench','btnRunSync'].forEach(id=>{document.getElementById(id).disabled=!!oc.running;});
}
async function loadState(){STATE=await api('/api/state');renderAll();}
async function addSingleKey(){
  const email=document.getElementById('inEmail').value.trim(), key=document.getElementById('inKey').value.trim(), note=document.getElementById('inNote').value.trim();
  if(!key){toast('Vui lòng dán API Key (AQ. hoặc AIza...)!');return;}
  const r=await api('/api/keys/import','POST',{email,single_key:key,note});
  document.getElementById('inKey').value='';
  toast('Đã lưu key! (+'+r.added+' mới, cập nhật '+r.updated+')');
  await loadState();
}
async function importBulkKeys(){
  const raw_text=document.getElementById('inBulk').value;
  if(!raw_text.trim()){toast('Vui lòng dán danh sách Gmail + Key!');return;}
  const r=await api('/api/keys/import','POST',{raw_text});
  document.getElementById('inBulk').value='';
  toast('Đã nhập hàng loạt: +'+r.added+' key mới, cập nhật '+r.updated+' (Tổng '+r.total+')');
  await loadState();switchTab('matrix');
}
async function editKey(id,email,note,enabled){
  await api('/api/keys/update','POST',{id,email,note,enabled});
  toast('Đã cập nhật thông tin key!');await loadState();
}
async function delKey(id){
  await api('/api/keys/delete','POST',{id});
  toast('Đã xóa key khỏi két sắt cục bộ.');await loadState();
}
function exportBackup(){window.location.href='/api/keys/export';}
async function runProbe(){
  const b=document.getElementById('btnProbe');b.disabled=true;
  document.getElementById('probeBanner').innerHTML='⏳ Đang soi LIVE song song tất cả các cặp Key × Model... chờ khoảng 5–15 giây!';
  try{
    const r=await api('/api/probe','POST',{});
    toast('Đã soi xong '+r.probed_keys+' key ('+r.probed_cells+' ô)!');
    await loadState();
  }finally{b.disabled=false;}
}
async function runSyncModels(){
  const b=document.getElementById('btnSyncModel');b.disabled=true;
  try{
    const r=await api('/api/models/sync','POST',{});
    toast('Đồng bộ xong: phát hiện '+r.discovered+' model, thêm mới +'+r.added);
    await loadState();
  }finally{b.disabled=false;}
}
async function runTestRotation(){
  const b=document.getElementById('btnTestRot');b.disabled=true;
  try{
    const r=await api('/api/test_rotation','POST',{});
    if(r.ok) toast('✅ THÀNH CÔNG! '+r.email+' ('+r.masked_key+') • '+r.gateway+' • '+r.model+' • '+r.ms+'ms');
    else toast('❌ '+r.message);
    await loadState();
  }finally{b.disabled=false;}
}
async function startDriveAutoIntake(){const u=document.getElementById('inDriveUrl').value.trim();if(!u){toast('Hãy dán link Folder Tổng Google Drive!');return;}const ao=document.getElementById('chkDriveAutoOcr').checked;const mf=parseInt(document.getElementById('inDriveMaxFiles').value||'200',10)||200;try{const r=await api('/api/drive/auto_intake','POST',{drive_url:u,auto_ocr:ao,max_files:mf,max_pages:80});toast(r.message||'🚀 Đã bắt đầu!');await loadState();clearInterval(POLL_TMR);POLL_TMR=setInterval(async()=>{await loadState();if(!STATE||!STATE.ocr||!STATE.ocr.running)clearInterval(POLL_TMR);},1800);}catch(e){toast('Lỗi: '+e.message);}}
async function confirmDriveEdgeLogin(){try{const r=await api('/api/drive/login_done','POST',{});toast(r.message||'✅ Đã xác nhận!');}catch(e){toast('Lỗi: '+e.message);}}
async function requestSoftStop(){try{const r=await api('/api/ocr/stop','POST',{});toast(r.message||'🛑 Đã gửi lệnh Phanh Mềm!');}catch(e){toast('Lỗi gửi Phanh Mềm: '+e.message);}}
async function loadLatestLog(){try{const r=await api('/api/logs/latest');const el=document.getElementById('ocrLog');el.textContent=r.text||'Chưa có log.';toast(r.has_error?'⚠️ Đang hiện FULL báo cáo lỗi OCR mới nhất!':'📋 Đang hiện nhật ký chạy OCR mới nhất.');}catch(e){toast('Lỗi đọc log: '+e.message);}}
async function runClearCooldown(){
  const r=await api('/api/cooldown/clear','POST',{});
  toast('🧹 Đã xả cooldown cho '+r.cleared+' ô RPM/RPD!');await loadState();
}
async function openFolder(which){await api('/api/open_folder','POST',{which});}
async function runOcrTask(mode){
  const r=await api('/api/ocr/run','POST',{mode});
  toast(r.message||'Đã bắt đầu chạy!');
  await loadState();
  clearInterval(POLL_TMR);
  POLL_TMR=setInterval(async()=>{await loadState();if(!STATE||!STATE.ocr||!STATE.ocr.running) clearInterval(POLL_TMR);},1800);
}
__EXTRA_TAB_JS__
loadState();
</script>
</body>
</html>
""".replace("__EXTRA_TAB_BUTTONS__", EXTRA_TAB_BUTTONS_HTML).replace("__EXTRA_TAB_VIEWS__", EXTRA_TAB_VIEWS_HTML).replace("__EXTRA_TAB_JS__", EXTRA_TAB_JS)
