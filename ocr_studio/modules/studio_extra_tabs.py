#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Local Studio UI Extension (v3.52): Tab 5 (🚀 Cào Web Đề -> S16) & Tab 6 (🔍 Google Radar -> 1-Click Drive/OCR)."""
from __future__ import annotations

EXTRA_TAB_BUTTONS_HTML = """    <button class="tab" id="tabWeb" onclick="switchTab('web')">🚀 Cào Web Đề (YHW/TVNT)</button>
    <button class="tab" id="tabRadar" onclick="switchTab('radar');loadRadarState()">🔍 Google Radar (10 Trang)</button>"""

EXTRA_TAB_VIEWS_HTML = """  <div id="viewWeb" class="card" style="display:none;">
    <div style="font-weight:900;font-size:14px;margin-bottom:6px;">🚀 CÀO ĐỀ TỰ ĐỘNG TỪ WEBSITE (YOURHOMEWORK &amp; THƯ VIỆN NHÀ TRƯỜNG) → ĐỔ THẲNG KHO S16</div>
    <div class="banner" style="margin-bottom:10px;">
      <b>Tự động trọn gói:</b> Quét danh sách đề (lọc chỉ Tiếng Anh, mở rộng Series 16 đề, tự gỡ link <code>_pdfjs</code> tải file PDF/Word gốc hoặc bóc DOM giữ thẻ <code>&lt;u&gt;</code> + đáp án) → đổ thẳng vào <code>benchmark_input/</code> → chạy luôn <b>OCR 5× + Từ điển + 5 Cổng + TS10</b>!
    </div>
    <div class="row" style="margin-bottom:8px;">
      <select id="webModeSel" class="inp" style="width:220px;" onchange="onWebModeChange()">
        <option value="yhw">🎯 YourHomework.net (Series/Test)</option>
        <option value="tvnt">🏫 Thư Viện Nhà Trường &amp; Web Đề</option>
      </select>
      <input id="webUrlIn" class="inp mono" style="flex:1;min-width:260px;" value="https://yourhomework.net/news/vi/de-thi-tieng-anh-vao-lop-10" placeholder="Dán link mục lục, link Series hoặc link 1 đề cụ thể...">
      <input id="webMaxPg" type="number" value="6" min="1" max="15" style="width:68px;padding:7px;border:1.5px solid #cbd5e1;border-radius:8px;" title="Số trang tối đa">
      <button class="btn btn-blue" onclick="discoverWebExams()">🔍 B1: Quét Danh Sách</button>
    </div>
    <div class="row" style="margin-bottom:8px;">
      <button class="btn btn-pur" onclick="crawlSelectedWebExams()">🚀 B2: Cào Mục Đã Chọn → S16</button>
      <button class="btn btn-org" onclick="confirmDriveEdgeLogin()">✔ Đã Đăng Nhập / Xong CAPTCHA Trên Edge</button>
      <button class="btn btn-red" onclick="requestSoftStop()">🛑 Dừng An Toàn</button>
      <label style="font-size:12px;font-weight:800;"><input id="chkWebAutoOcr" type="checkbox" checked> Tự động chạy OCR 5× + Nạp TS10</label>
      <button class="btn" onclick="toggleWebSel(true)">☑ Chọn hết</button>
      <button class="btn" onclick="toggleWebSel(false)">☐ Bỏ chọn</button>
    </div>
    <div class="tbl-wrap" style="max-height:220px;overflow:auto;margin-bottom:10px;">
      <table><thead><tr><th style="width:36px;">Chọn</th><th style="text-align:left;">Tiêu đề đề phát hiện</th><th>Loại</th></tr></thead><tbody id="webDiscBody"><tr><td colspan="3" style="color:var(--muted);">Bấm <b>🔍 B1: Quét Danh Sách</b> (hoặc dán thẳng link 1 Series/Đề rồi bấm <b>🚀 B2</b>).</td></tr></tbody></table>
    </div>
    <div id="webLog" class="logbox">Sẵn sàng cào đề từ YourHomework / Thư Viện Nhà Trường vào S16.</div>
  </div>

  <div id="viewRadar" class="card" style="display:none;">
    <div style="font-weight:900;font-size:14px;margin-bottom:6px;">🔍 GOOGLE RADAR — QUÉT 10 TRANG &amp; KIỂM ĐỊNH 5 TẦNG → ĐẨY THẲNG SANG DRIVE/OCR S16</div>
    <div class="grid2" style="margin-bottom:10px;">
      <div style="border:1.5px solid #e2e8f0;border-radius:10px;padding:10px;background:#f8fafc;">
        <div style="font-weight:900;font-size:12.5px;margin-bottom:6px;">⚙️ Cấu Hình Serper Key &amp; Từ Khóa TP.HCM 2027</div>
        <div id="radarKeyInfo" style="font-size:11.5px;color:var(--muted);margin-bottom:4px;">Đang tải...</div>
        <textarea id="inSerperKeys" rows="2" class="mono" placeholder="Dán Serper API Key (mỗi dòng 1 key, miễn phí 2500 lượt tại serper.dev)..."></textarea>
        <textarea id="inRadarKws" rows="3" class="mono" style="margin-top:6px;" placeholder="Mỗi dòng 1 công thức từ khóa Google..."></textarea>
        <div class="row" style="margin-top:6px;">
          <button class="btn btn-dark" onclick="saveRadarCfg()">💾 Lưu Cấu Hình</button>
          <button class="btn btn-green" onclick="runRadar('full')">▶ Chạy Full Radar (10tr)</button>
          <button class="btn btn-blue" onclick="runRadar('audit')">🧪 Chỉ Kiểm Định Link</button>
        </div>
      </div>
      <div style="border:1.5px solid #e2e8f0;border-radius:10px;padding:10px;background:#f8fafc;">
        <div style="font-weight:900;font-size:12.5px;margin-bottom:6px;">📥 Nhập Link Tay (0đ — Dán Link Từ Google / Facebook / Zalo)</div>
        <textarea id="inRadarManual" rows="5" class="mono" placeholder="Dán mỗi dòng 1 URL (hoặc URL | Tiêu đề)..."></textarea>
        <div class="row" style="margin-top:6px;">
          <button class="btn btn-blue" onclick="importRadarManual(false)">📥 Nhập Kho Radar</button>
          <button class="btn btn-pur" onclick="importRadarManual(true)">⚡ Nhập &amp; Kiểm Định Ngay</button>
          <button class="btn btn-red" onclick="requestSoftStop()">🛑 Dừng</button>
        </div>
      </div>
    </div>
    <div class="row" style="margin-bottom:8px;">
      <select id="radarTierSel" class="inp" style="width:220px;" onchange="loadRadarState()">
        <option value="ALL">Tất cả 5 Tầng</option>
        <option value="TIER_1">🟢 TIER 1 (Drive Mở / File Tải Thẳng)</option>
        <option value="TIER_2">🔵 TIER 2 (Web Có File Ẩn / Đọc Online)</option>
        <option value="PENDING">⏳ Chờ kiểm định</option>
      </select>
      <input id="radarSearchIn" class="inp" style="width:220px;" placeholder="Lọc theo tiêu đề / tên miền..." oninput="loadRadarState()">
      <button class="btn" onclick="loadRadarState()">🔄 Làm mới bảng</button>
      <span id="radarStatTxt" style="font-size:12px;font-weight:800;color:var(--muted);"></span>
    </div>
    <div class="tbl-wrap" style="max-height:240px;overflow:auto;margin-bottom:10px;">
      <table><thead><tr><th style="text-align:left;">Tầng &amp; Tên miền</th><th style="text-align:left;">Tiêu đề &amp; Link</th><th>Thao tác 1-Click → S16</th></tr></thead><tbody id="radarBody"></tbody></table>
    </div>
    <div id="radarLog" class="logbox">Sẵn sàng quét Google Radar &amp; kiểm định 5 tầng.</div>
  </div>"""

EXTRA_TAB_JS = """
let WEB_ITEMS = [];
function onWebModeChange(){
  const m=document.getElementById('webModeSel').value;
  const inp=document.getElementById('webUrlIn');
  inp.value = m==='yhw' ? 'https://yourhomework.net/news/vi/de-thi-tieng-anh-vao-lop-10' : 'https://thuviennhatruong.edu.vn/de-online/lop-9/tieng-anh-phap-nga-trung-nhat';
}
async function discoverWebExams(){
  const mode=document.getElementById('webModeSel').value, url=document.getElementById('webUrlIn').value.trim();
  const max_pages=parseInt(document.getElementById('webMaxPg').value||'6',10)||6;
  toast('🔍 Đang quét danh sách đề...');
  try{
    const r=await api('/api/web/discover','POST',{mode,url,max_pages,english_only:true});
    WEB_ITEMS=r.items||[];
    document.getElementById('webDiscBody').innerHTML=WEB_ITEMS.length ? WEB_ITEMS.map((it,i)=>
      `<tr><td><input type="checkbox" class="web-chk" data-idx="${i}" checked></td><td style="text-align:left"><b>${esc(it.title)}</b><div class="mono" style="font-size:10.5px;color:#64748b">${esc(it.url)}</div></td><td><span class="badge b-blue">${esc(it.kind)}</span></td></tr>`
    ).join('') : '<tr><td colspan="3">Không tìm thấy link đề nào. Thầy có thể dán thẳng link 1 Series/Đề rồi bấm B2.</td></tr>';
    toast('✅ Tìm thấy '+WEB_ITEMS.length+' đề!');
  }catch(e){toast('Lỗi quét: '+e.message);}
}
function toggleWebSel(v){document.querySelectorAll('.web-chk').forEach(c=>{c.checked=v;});}
async function crawlSelectedWebExams(){
  const mode=document.getElementById('webModeSel').value, auto_ocr=document.getElementById('chkWebAutoOcr').checked;
  let urls=[];
  document.querySelectorAll('.web-chk:checked').forEach(c=>{const it=WEB_ITEMS[+c.dataset.idx];if(it&&it.url)urls.push(it.url);});
  if(!urls.length){const raw=document.getElementById('webUrlIn').value.trim();if(raw.startsWith('http'))urls=[raw];}
  if(!urls.length){toast('Hãy quét danh sách hoặc dán link đề!');return;}
  try{
    const r=await api('/api/web/crawl','POST',{mode,urls,auto_ocr});
    toast(r.message||'🚀 Đã bắt đầu cào!');
    await loadState(); clearInterval(POLL_TMR);
    POLL_TMR=setInterval(async()=>{await loadState();if(!STATE||!STATE.ocr||!STATE.ocr.running)clearInterval(POLL_TMR);},1800);
  }catch(e){toast('Lỗi: '+e.message);}
}
async function loadRadarState(){
  const tier=document.getElementById('radarTierSel').value||'ALL', q=encodeURIComponent(document.getElementById('radarSearchIn').value.trim());
  try{
    const r=await api('/api/radar/state?tier='+tier+'&q='+q);
    const cfg=r.config||{};
    document.getElementById('radarKeyInfo').textContent='Serper Keys đang lưu: '+(cfg.serper_count||0)+' ('+(cfg.serper_masked||[]).join(', ')+')';
    const kwBox=document.getElementById('inRadarKws');
    if(kwBox && !kwBox.value.trim()) kwBox.value=(cfg.keywords||[]).join('\\n');
    document.getElementById('radarStatTxt').textContent='Tổng kho Radar: '+(r.total||0)+' link';
    document.getElementById('radarBody').innerHTML=(r.items||[]).map(it=>{
      const u=it.final_url||it.norm_url, hids=it.hidden_files||[];
      const drv=hids.find(x=>/drive\\.google\\.com|docs\\.google\\.com/i.test(x))||(/drive\\.google\\.com|docs\\.google\\.com/i.test(u)?u:'');
      const dir=hids.find(x=>/\\.(pdf|docx|zip)(\\?|$)/i.test(x))||(/\\.(pdf|docx|zip)(\\?|$)/i.test(u)?u:'');
      let acts='';
      if(drv) acts+=`<button class="btn btn-pur" style="padding:4px 8px;font-size:11px" onclick="sendRadarToDrive('${esc(drv)}')">🌐 Thu Drive → S16</button> `;
      if(dir) acts+=`<button class="btn btn-green" style="padding:4px 8px;font-size:11px" onclick="dlRadarDirect('${esc(dir)}')">📥 Tải Vào Input</button> `;
      if(!acts) acts=`<a class="btn" style="padding:4px 8px;font-size:11px;text-decoration:none" href="${esc(u)}" target="_blank">🔗 Mở</a>`;
      return `<tr><td style="text-align:left"><b>${esc(it.tier)}</b><div style="font-size:11px;color:#64748b">${esc(it.domain)}</div></td><td style="text-align:left"><b>${esc(it.title||'(Không tiêu đề)')}</b><div class="mono" style="font-size:10.5px;color:#475569">${esc(u.slice(0,90))}</div><div style="font-size:11px;color:#15803d">${esc(it.can_download)}</div></td><td>${acts}</td></tr>`;
    }).join('') || '<tr><td colspan="3" style="color:var(--muted);">Chưa có link trong kho Radar. Hãy nhập Serper Key hoặc dán link tay rồi chạy kiểm định!</td></tr>';
  }catch(e){toast('Lỗi tải Radar: '+e.message);}
}
async function saveRadarCfg(){
  const serper_keys_text=document.getElementById('inSerperKeys').value.trim();
  const keywords_text=document.getElementById('inRadarKws').value;
  try{const r=await api('/api/radar/config','POST',{serper_keys_text,keywords_text,max_pages:10});document.getElementById('inSerperKeys').value='';toast(r.message||'💾 Đã lưu!');await loadRadarState();}catch(e){toast('Lỗi: '+e.message);}
}
async function importRadarManual(runAud){
  const raw_text=document.getElementById('inRadarManual').value;
  if(!raw_text.trim()){toast('Hãy dán ít nhất 1 link!');return;}
  try{
    const r=await api('/api/radar/import_manual','POST',{raw_text});
    document.getElementById('inRadarManual').value=''; toast(r.message);
    if(runAud) await runRadar('audit'); else await loadRadarState();
  }catch(e){toast('Lỗi: '+e.message);}
}
async function runRadar(action){
  try{
    const r=await api('/api/radar/run','POST',{action,max_pages:10});
    toast(r.message||'🔍 Đang chạy Radar!');
    await loadState(); clearInterval(POLL_TMR);
    POLL_TMR=setInterval(async()=>{await loadState();if(!STATE||!STATE.ocr||!STATE.ocr.running){clearInterval(POLL_TMR);await loadRadarState();}},1800);
  }catch(e){toast('Lỗi: '+e.message);}
}
function sendRadarToDrive(drvUrl){
  switchTab('drive');
  document.getElementById('inDriveUrl').value=drvUrl;
  toast('🌐 Đã điền link Drive sang Tab 1-Click Drive — bấm 🚀 BẮT ĐẦU TỰ ĐỘNG A → Z!');
}
async function dlRadarDirect(url){
  try{const r=await api('/api/radar/download_direct','POST',{url});toast(r.message);await loadState();}catch(e){toast('Lỗi tải: '+e.message);}
}
"""
