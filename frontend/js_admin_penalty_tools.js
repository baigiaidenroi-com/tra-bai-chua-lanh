// =========================================================================
// FILE: js_admin_penalty_tools.js | DU AN: TRA BAI CHUA LANH S16 (BLD-20261214-S16-V8.3)
// MO TA: Cong cu cai & test API Key dang moi AQ... / AIza... (1-Click tu do
//        model han muc cao) + Cong cu hut loi L1 that tu file HK1 cu & nap tu
//        phat mau cho HS that de test upload anh AI cham ngay trong 10 giay.
// =========================================================================

var DEMO_WORDS_PRESET = 'interesting => mang lại cảm giác thú vị\ninterest => làm quan tâm\ninterested => có cảm giác thú vị\nfast => nhanh\nemployee => nhân viên\nsleepy => buồn ngủ\ntasty => ngon\ntasteless => nhạt nhẽo\npopularity => sự phổ biến\neasily => dễ dàng';

function openGeminiKeyConfigModal() {
  var ki = (PenaltyState.matrix && PenaltyState.matrix.keyInfo) || {};
  var stHtml = ki.hasKey
    ? '<div id="s16GemKeyInfo" class="neo-card" style="background:#dcfce7;border-color:#16a34a;color:#166534;font-size:12px;font-weight:800;">ĐANG LƯU KHÓA: <b>' + escapeHtml(ki.maskedKey) + '</b> [' + escapeHtml(ki.keyFormat) + ']<br>Cổng &amp; Model: <b>' + escapeHtml(ki.bestRoute || ki.customModel || 'Tự động dò') + '</b></div>'
    : '<div id="s16GemKeyInfo" class="neo-card" style="background:#fef2f2;border-color:#dc2626;color:#b91c1c;font-size:12px;font-weight:800;">Chưa gắn API Key! Dán khóa <b>AIza...</b> (39 ký tự từ AI Studio) hoặc <b>AQ....</b> (từ Vertex Express).</div>';

  var body = stHtml +
    '<div style="font-size:12px;font-weight:700;margin-bottom:6px;">Mẹo: Trên Google AI Studio (aistudio.google.com/apikey), bấm nút <b>Copy</b> ở cột <b>API key</b> (KHÔNG copy cột Name/Project). Bạn có thể bấm nút <b>HIỆN KHÓA</b> để kiểm tra lại chuỗi vừa dán:</div>' +
    '<div style="display:flex;gap:6px;margin-bottom:8px;">' +
      '<input id="s16GemKeyInp" type="password" class="inp" style="flex:1;font-size:13px;" placeholder="' + (ki.hasKey ? 'Để trống nếu giữ khóa cũ, hoặc dán khóa mới...' : 'Dán API Key (AIza... hoặc AQ....)') + '" autocomplete="new-password">' +
      '<button class="btn btn-sm btn-yellow" data-act="penToggleKeyVis">HIỆN</button>' +
    '</div>' +
    '<label style="font-size:11px;font-weight:900;display:block;margin-bottom:4px;">Chọn Model AI (khuyên giữ AUTO):</label>' +
    '<select id="s16GemModelSel" class="inp" style="padding:8px;font-size:13px;margin-bottom:8px;">' +
      ['AUTO', 'gemini-2.5-flash-lite', 'gemini-2.5-flash', 'gemini-3.1-flash-lite-preview', 'gemini-3.5-flash-lite', 'gemini-3-flash-preview'].map(function (m) {
        return '<option value="' + m + '" ' + ((ki.customModel || 'AUTO') === m ? 'selected' : '') + '>' + (m === 'AUTO' ? 'AUTO — Tự dò cổng & Model tốt nhất (Khuyên dùng)' : m) + '</option>';
      }).join('') +
    '</select><div id="s16GemTestOut"></div>';

  var foot = '<button class="btn btn-sm btn-blue" data-act="penTestGemini">TEST API KEY NGAY</button>' +
    '<button class="btn btn-sm btn-green" data-act="penSaveAndTestGemini">LƯU &amp; TEST NGAY</button>';
  AppUI.openModal('CÀI ĐẶT & TEST GEMINI API KEY (HỖ TRỢ AQ... & AIza...)', body, '#7c3aed', '#fff', foot);
}

function openImportOldL1Modal() {
  var curU = PenaltyState.unit || AppState.targetUnit || 7;
  var body = '<div style="font-size:12px;font-weight:700;margin-bottom:8px;">Hút các bài <b>Thi Lần 1 có lỗi sai thật</b> từ tab Logs của file Google Sheet HK1 cũ sang Khối <b>' + escapeHtml(AppState.grade) + '</b> để test ngay Sổ Viết Phạt &amp; AI Chấm Ảnh với học sinh thật:</div>' +
    '<label style="font-size:11px;font-weight:900;">1. Dán Link hoặc ID file Sheet HK1 cũ của Khối ' + escapeHtml(AppState.grade) + ':</label>' +
    '<input id="s16ImpL1Url" class="inp" style="margin:4px 0 8px 0;font-size:12px;" placeholder="https://docs.google.com/spreadsheets/d/...">' +
    '<div class="grid-2">' +
      '<div><label style="font-size:11px;font-weight:900;">2. Mã HS cần hút (VD: 61, 62 hoặc ALL5):</label><input id="s16ImpL1Ids" class="inp" style="margin-top:4px;font-size:13px;" value="ALL5"></div>' +
      '<div><label style="font-size:11px;font-weight:900;">3. Gắn vào Unit (để 0 nếu giữ Unit gốc):</label><input id="s16ImpL1Unit" type="number" class="inp" style="margin-top:4px;font-size:13px;" value="' + curU + '"></div>' +
    '</div>';
  AppUI.openModal('HÚT LỖI L1 THẬT TỪ SHEET HK1 CŨ', body, '#2563eb', '#fff', '<button class="btn btn-blue" style="width:100%;" data-act="penDoImpL1">HÚT DỮ LIỆU LỖI L1 NGAY</button>');
}

function openSeedDemoPenaltyModal() {
  var stus = (PenaltyState.matrix && PenaltyState.matrix.students) || [];
  var curU = PenaltyState.unit || AppState.targetUnit || 7;
  var opts = stus.slice(0, 60).map(function (s) { return '<option value="' + escapeHtml(s.id) + '">' + escapeHtml(s.id + ' — ' + s.name) + '</option>'; }).join('');
  var body = '<div style="font-size:12px;font-weight:700;margin-bottom:8px;">Tạo nhanh 1 bài lỗi L1 mẫu cho 1 học sinh để bạn vào đúng tài khoản HS đó bấm <b>NỘP ẢNH VIẾT PHẠT</b> và thử tải bộ ảnh vở thật lên cho AI chấm (có nút Xóa dữ liệu test 1-Click sau khi xong):</div>' +
    '<div class="grid-2" style="margin-bottom:8px;">' +
      '<div><label style="font-size:11px;font-weight:900;">Chọn Học Sinh (hoặc gõ Mã HS):</label>' +
        (opts ? '<select id="s16SeedSid" class="inp" style="padding:8px;font-size:13px;">' + opts + '</select>' : '<input id="s16SeedSid" class="inp" placeholder="VD: 91">') + '</div>' +
      '<div><label style="font-size:11px;font-weight:900;">Gắn vào Unit:</label><input id="s16SeedUnit" type="number" class="inp" style="padding:8px;font-size:13px;" value="' + curU + '"></div>' +
    '</div>' +
    '<label style="font-size:11px;font-weight:900;">Danh sách từ phạt (mỗi dòng 1 từ dạng: english =&gt; nghĩa VN — đã điền sẵn 10 từ khớp bộ ảnh vở bạn vừa gửi!):</label>' +
    '<textarea id="s16SeedWords" class="inp" style="height:175px;font-size:12px;font-family:Consolas,monospace;margin-top:4px;">' + escapeHtml(DEMO_WORDS_PRESET) + '</textarea>';
  AppUI.openModal('NẠP TỪ PHẠT MẪU ĐỂ TEST AI (10 GIÂY)', body, '#16a34a', '#fff', '<button class="btn btn-green" style="width:100%;" data-act="penDoSeedDemo">NẠP LỖI TEST CHO HỌC SINH NÀY</button>');
}

async function runGeminiKeyTestUI_() {
  var out = document.getElementById('s16GemTestOut');
  if (out) out.innerHTML = '<div style="background:#fef08a;border:2px solid #b45309;border-radius:8px;padding:8px;font-size:12px;font-weight:900;color:#78350f;">Đang dò cổng (AI Studio / Vertex Express AQ) &amp; gọi thử Gemini API...</div>';
  var r = await ApiClient.post({ mode: 'penaltyAction', cmd: 'testGeminiKey' }, 45000);
  if (r && r.keyInfo) {
    if (PenaltyState.matrix) PenaltyState.matrix.keyInfo = r.keyInfo;
    var infoEl = document.getElementById('s16GemKeyInfo');
    if (infoEl && r.keyInfo.hasKey) {
      infoEl.style.background = '#dcfce7'; infoEl.style.borderColor = '#16a34a'; infoEl.style.color = '#166534';
      infoEl.innerHTML = 'ĐANG LƯU KHÓA: <b>' + escapeHtml(r.keyInfo.maskedKey) + '</b> [' + escapeHtml(r.keyInfo.keyFormat) + ']';
    }
  }
  if (r && r.status === 'ok') {
    if (out) out.innerHTML = '<div style="background:#dcfce7;border:2px solid #16a34a;border-radius:8px;padding:9px;font-size:12px;font-weight:900;color:#166534;">' + escapeHtml(r.message) + '</div>';
    AppUI.toast('API Key hoạt động 100% (' + r.model + ')!');
    loadPenaltyMatrix(true, PenaltyState.unit);
  } else {
    PenaltyState.lastGemErr = (r && r.message) || 'Lỗi kết nối API Key!';
    if (out) out.innerHTML = '<div style="background:#fef2f2;border:2px solid #dc2626;border-radius:8px;padding:9px;font-size:12px;font-weight:800;color:#b91c1c;">' + escapeHtml(PenaltyState.lastGemErr) + '<div style="margin-top:6px;"><button class="btn btn-sm btn-yellow" data-act="penCopyGemErr">COPY LỖI NÀY GỬI AI</button></div></div>';
  }
}

async function handlePenaltyToolsClick(act, el) {
  if (act === 'penCfgGemini') { openGeminiKeyConfigModal(); return true; }
  if (act === 'penToggleKeyVis') {
    var inpV = document.getElementById('s16GemKeyInp');
    if (inpV) { inpV.type = (inpV.type === 'password') ? 'text' : 'password'; el.textContent = (inpV.type === 'password') ? 'HIỆN' : 'ẨN'; }
    return true;
  }
  if (act === 'penCopyGemErr') { copyPlainText(PenaltyState.lastGemErr || '', 'Đã copy chi tiết lỗi API Key!'); return true; }
  if (act === 'penTestGemini') { await runGeminiKeyTestUI_(); return true; }
  if (act === 'penSaveAndTestGemini') {
    var kVal = String((document.getElementById('s16GemKeyInp') || {}).value || '').trim();
    var mVal = String((document.getElementById('s16GemModelSel') || {}).value || 'AUTO').trim();
    var hasOld = !!(PenaltyState.matrix && PenaltyState.matrix.hasGeminiKey);
    var sendKey = (!kVal && hasOld) ? '__KEEP__' : kVal;
    var rK = await ApiClient.post({ mode: 'penaltyAction', cmd: 'saveGeminiKey', apiKey: sendKey, customModel: mVal });
    if (!rK || rK.status !== 'ok') { AppUI.toast((rK && rK.message) || 'Lỗi lưu khóa!'); return true; }
    AppUI.toast(rK.message);
    if (sendKey) await runGeminiKeyTestUI_();
    else { AppUI.closeModal(); loadPenaltyMatrix(true, PenaltyState.unit); }
    return true;
  }
  if (act === 'penOpenImpL1') { openImportOldL1Modal(); return true; }
  if (act === 'penDoImpL1') {
    var uOld = String((document.getElementById('s16ImpL1Url') || {}).value || '').trim();
    var ids = String((document.getElementById('s16ImpL1Ids') || {}).value || 'ALL5').trim();
    var mpU = parseInt((document.getElementById('s16ImpL1Unit') || {}).value, 10) || 0;
    AppUI.toast('Đang hút lỗi L1 từ file Sheet cũ...');
    var rI = await ApiClient.post({ mode: 'penaltyAction', cmd: 'importOldL1Errors', oldSheetUrl: uOld, studentIds: ids, mapToUnit: mpU }, 45000);
    if (rI && rI.status === 'ok') { AppUI.closeModal(); AppUI.alert('HÚT LỖI L1 THÀNH CÔNG', rI.message); loadPenaltyMatrix(true, mpU || PenaltyState.unit); }
    else AppUI.alert('THÔNG BÁO', (rI && rI.message) || 'Không hút được dữ liệu!');
    return true;
  }
  if (act === 'penOpenSeedDemo') { openSeedDemoPenaltyModal(); return true; }
  if (act === 'penDoSeedDemo') {
    var sid = String((document.getElementById('s16SeedSid') || {}).value || '').trim().toUpperCase();
    var uS = parseInt((document.getElementById('s16SeedUnit') || {}).value, 10) || 7;
    var wTxt = String((document.getElementById('s16SeedWords') || {}).value || '').trim();
    var rS = await ApiClient.post({ mode: 'penaltyAction', cmd: 'seedDemoPenalty', studentId: sid, unit: uS, wordsText: wTxt }, 25000);
    if (rS && rS.status === 'ok') { AppUI.closeModal(); AppUI.alert('NẠP DỮ LIỆU TEST THÀNH CÔNG', rS.message); loadPenaltyMatrix(true, uS); }
    else AppUI.toast((rS && rS.message) || 'Lỗi nạp từ mẫu!');
    return true;
  }
  if (act === 'penClearDemo') {
    if (!(await AppUI.confirm('XÓA DỮ LIỆU TEST PHẠT', 'Xóa sạch toàn bộ dòng lỗi test (IMP_TEST / DEMO_PEN) khỏi Khối ' + AppState.grade + '?'))) return true;
    var rC = await ApiClient.post({ mode: 'penaltyAction', cmd: 'clearDemoPenalty' }, 25000);
    AppUI.toast((rC && rC.message) || 'Đã dọn sạch!'); loadPenaltyMatrix(true, PenaltyState.unit); return true;
  }
  return false;
}
