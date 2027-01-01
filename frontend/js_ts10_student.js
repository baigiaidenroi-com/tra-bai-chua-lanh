// =========================================================================
// FILE: js_ts10_student.js | S16 V9.0 — ON THI TS10 TP.HCM 2027 (KHOI 9)
// MO TA: Countdown 2027, 3 Nhiem vu thich ung, 9 Chuyen de x 3 Level,
//        Reading 2 cot PC / lat nhanh Mobile to sang evidence_quote nguyen van
//        + Dich + Paraphrase + Bay So + luu Ky Uc + 4 IPA & Cong thuc + So Den CD.
// =========================================================================

var Ts10State = {
  matrix: null, manifest: null, server: null, cache: {}, view: 'hub', mobTab: 'q',
  session: null, loading: false, showTrans: false, savedKeys: {}, selLv: 1
};

async function fetchTs10Json_(fileName) {
  if (Ts10State.cache[fileName]) return Ts10State.cache[fileName];
  var resp = await fetch('data/ts10/' + fileName + '?v=v9_4b', { cache: 'no-cache' });
  if (!resp.ok) throw new Error('Không tải được kho TS10 (' + fileName + ')!');
  var data = await resp.json();
  Ts10State.cache[fileName] = data;
  return data;
}

function prewarmTs10Cache_() {
  var g = String(AppState.grade || '').toUpperCase();
  if (g !== '9' && g !== 'SANDBOX') return;
  if (!Ts10State.matrix) fetchTs10Json_('matrix_hcm_2027.json').then(function (m) { Ts10State.matrix = m; try { S16Local.setItem('s16_ts10_mx', JSON.stringify(m)); } catch (e) {} }).catch(function () {});
  if (!Ts10State.manifest) fetchTs10Json_('MANIFEST_TS10.json').then(function (mf) { Ts10State.manifest = mf; try { S16Local.setItem('s16_ts10_mf', JSON.stringify(mf)); } catch (e) {} }).catch(function () {});
}

async function enterTs10Hub() {
  var g = String(AppState.grade || '').toUpperCase();
  if (g !== '9' && g !== 'SANDBOX') {
    AppUI.toast('🎯 Chiến dịch Ôn Thi TS10 TP.HCM 2027 dành riêng cho Khối 9!');
    return;
  }
  if (!Ts10State.matrix) { try { Ts10State.matrix = JSON.parse(S16Local.getItem('s16_ts10_mx') || 'null'); } catch (e) {} }
  if (!Ts10State.manifest) { try { Ts10State.manifest = JSON.parse(S16Local.getItem('s16_ts10_mf') || 'null'); } catch (e) {} }
  var svKey = 's16_ts10_sv_' + g + '_' + (AppState.studentId || '');
  if (!Ts10State.server) { try { Ts10State.server = JSON.parse(S16Local.getItem(svKey) || 'null'); } catch (e) {} }
  if (Ts10State.server && Ts10State.server.liveOverrides && typeof setTs10LiveOverrides_ === 'function') setTs10LiveOverrides_(Ts10State.server.liveOverrides);

  AppState.screen = 'ts10'; Ts10State.view = 'hub';
  Ts10State.loading = !Ts10State.matrix;
  renderCurrentScreen();

  var needMx = !Ts10State.matrix ? fetchTs10Json_('matrix_hcm_2027.json').then(function (m) { Ts10State.matrix = m; try { S16Local.setItem('s16_ts10_mx', JSON.stringify(m)); } catch (e) {} }) : Promise.resolve();
  var needMf = !Ts10State.manifest ? fetchTs10Json_('MANIFEST_TS10.json').then(function (mf) { Ts10State.manifest = mf; try { S16Local.setItem('s16_ts10_mf', JSON.stringify(mf)); } catch (e) {} }).catch(function () {}) : Promise.resolve();
  Promise.all([needMx, needMf]).then(function () {
    Ts10State.loading = false;
    if (AppState.screen === 'ts10' && Ts10State.view === 'hub') renderCurrentScreen();
  }).catch(function (e) { Ts10State.loading = false; AppUI.toast('Lỗi nạp TS10: ' + e.message); });

  ApiClient.get('ts10Action', { action: 'getState', studentId: AppState.studentId }, 20000).then(function (r) {
    if (r && r.status === 'ok') {
      Ts10State.server = r;
      if (r.liveOverrides && typeof setTs10LiveOverrides_ === 'function') setTs10LiveOverrides_(r.liveOverrides);
      if (Ts10State.session && Array.isArray(Ts10State.session.items) && typeof applyTs10LiveOverrides_ === 'function') applyTs10LiveOverrides_(Ts10State.session.items);
      try { S16Local.setItem(svKey, JSON.stringify(r)); } catch (e) {}
      if (AppState.screen === 'ts10') renderCurrentScreen();
    }
  }).catch(function () {});
}

function escapeRxTs10_(s) { return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function highlightEvidenceHtml_(passage, quote, active) {
  var raw = String(passage || '');
  if (!active || !quote) return escapeHtml(raw).replace(/\n/g, '<br>');
  var qClean = String(quote || '').trim();
  if (!qClean) return escapeHtml(raw).replace(/\n/g, '<br>');
  var parts = qClean.split(/\s+/).map(escapeRxTs10_);
  var rx = new RegExp(parts.join('\\s+'), 'i'), m = raw.match(rx);
  if (!m) return escapeHtml(raw).replace(/\n/g, '<br>');
  var idx = m.index, hit = m[0];
  return (escapeHtml(raw.slice(0, idx)) + '<mark id="s16Ts10EvMark" class="ts10-ev-hl">' + escapeHtml(hit) + '</mark>' + escapeHtml(raw.slice(idx + hit.length))).replace(/\n/g, '<br>');
}

function renderTs10HubHtml_() {
  var sv = Ts10State.server || { daysLeft: 0, daily: { gold: 0, chest: 0, batches: 0 }, rewards: { lv1: 80, lv2: 120, lv3: 180, dailyCap: 1200 }, seenCount: 0, bbCount: 0, bb: [], missions: [], topicSummary: [] };
  var mx = Ts10State.matrix || { topics: [] }, dCap = (sv.rewards && sv.rewards.dailyCap) || 1200;
  var dGold = (sv.daily && sv.daily.gold) || 0, dPct = Math.min(100, Math.round((dGold * 100) / Math.max(1, dCap)));
  var statMap = {}; (sv.topicSummary || []).forEach(function (x) { statMap[x.id] = x; });

  var cd = (typeof calcTs10CountdownFE_ === 'function') ? calcTs10CountdownFE_() : { displayDate: '01/06/2027', days: sv.daysLeft || 0, hours: '00', mins: '00', secs: '00' };
  var m9 = (Ts10State.manifest && Ts10State.manifest.matrix_9x3) || {}, totalBankQ = (Ts10State.manifest && Ts10State.manifest.total_questions) || 27;
  var hero = '<div class="neo-card ts10-hero">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
      '<div><div style="font-size:17px;font-weight:900;color:#fef08a;">🎯 CHIẾN DỊCH TUYỂN SINH 10 — TIẾNG ANH (' + escapeHtml(cd.displayDate) + ')</div>' +
      '<div style="font-size:13px;font-weight:800;color:#e0f2fe;margin-top:3px;">Cụm câu mới đạt &ge; 60% nhận <b>+' + (sv.rewards.lv1 || 80) + ' / +' + (sv.rewards.lv2 || 120) + ' / +' + (sv.rewards.lv3 || 180) + 'V</b> (trần ' + fmtGold(dCap) + 'V/N) + <b>1 🟡 Rương Nhiệm Vụ</b>!</div></div>' +
      '<div class="ts10-cd-grid"><div class="ts10-cd-box"><b id="s16Ts10HubD">' + cd.days + '</b><span>NGÀY</span></div><div class="ts10-cd-box"><b id="s16Ts10HubH">' + cd.hours + '</b><span>GIỜ</span></div><div class="ts10-cd-box"><b id="s16Ts10HubM">' + cd.mins + '</b><span>PHÚT</span></div><div class="ts10-cd-box"><b id="s16Ts10HubS">' + cd.secs + '</b><span>GIÂY</span></div></div>' +
    '</div>' +
    '<div class="grid-3" style="margin-top:10px;">' +
      '<div class="ts10-kpi"><span>💰 Vàng TS10 hôm nay (Tổng: +' + fmtGold(sv.totalGold || 0) + 'V)</span><b>' + fmtGold(dGold) + ' / ' + fmtGold(dCap) + 'V</b><div class="vltk-prog-track"><div class="vltk-prog-fill" style="width:' + dPct + '%;"></div></div></div>' +
      '<div class="ts10-kpi"><span>🟡 Rương hôm nay</span><b>' + (sv.daily && sv.daily.chest ? '✅ Đã nhận 1/1' : 'Chưa nhận (0/1)') + '</b><small>Đạt &ge;60% 1 cụm để nhận!</small></div>' +
      '<div class="ts10-kpi"><span>📚 Tiến độ kho TS10</span><b>' + (sv.seenCount || 0) + ' / ' + totalBankQ + ' câu</b><small>Sổ Đen CĐ: ' + (sv.bbCount || 0) + ' câu cần ôn</small></div>' +
    '</div></div>';

  var selLv = Math.max(1, Math.min(3, parseInt(Ts10State.selLv, 10) || 1));
  var lvBar = '<div class="ts10-lv-picker" role="tablist" aria-label="Chọn mức độ luyện TS10">' +
    [[1, 'Lv1 · Cơ bản', sv.rewards.lv1 || 80], [2, 'Lv2 · Thông hiểu', sv.rewards.lv2 || 120], [3, 'Lv3 · Vận dụng', sv.rewards.lv3 || 180]].map(function (lvIt) {
      var active = selLv === lvIt[0];
      return '<button type="button" class="ts10-lv-tab' + (active ? ' active' : '') + '" data-act="ts10PickLv" data-lv="' + lvIt[0] + '"><b>' + lvIt[1] + '</b><span>+' + lvIt[2] + 'V/câu</span></button>';
    }).join('') + '</div>';

  var grid9 = '<div class="neo-card ts10-grid9-card"><div class="ts10-grid9-head"><b style="font-size:15.5px;color:#1e3a8a;">📖 9 CHUYÊN ĐỀ ÔN THI TS10 TP.HCM 2027</b><span class="pill" style="background:#EFF6FF;color:#1E40AF;">Chọn cấp bên dưới → bấm Luyện</span></div>' + lvBar +
    '<div class="ts10-topic-grid9">' + (mx.topics || []).map(function (tp) {
      var st = statMap[tp.id] || { correct: 0, wrong: 0, total: 0, gold: 0, acc: -1 };
      var bTot = (m9[tp.id] && m9[tp.id].total) || 3;
      return (typeof renderTs10TopicCardProHtml_ === 'function') ? renderTs10TopicCardProHtml_(tp, st, bTot, selLv) : '';
    }).join('') + '</div></div>';

  var bbList = (sv.bb || []).slice(0, 12);
  var bbHtml = '<div class="neo-card" style="background:#fef2f2;border-color:#dc2626;"><div style="font-weight:900;font-size:13.5px;color:#991b1b;margin-bottom:7px;">⚖️ SỔ ĐEN CHUYÊN ĐỀ TS10 (' + (sv.bbCount || 0) + ' CÂU CẦN ÔN LẠI)</div>' +
    (bbList.length ? bbList.map(function (b) {
      return '<div style="background:#fff;border:2px solid #111;border-radius:9px;padding:8px 10px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
        '<div style="flex:1;min-width:180px;"><span class="pill" style="background:#dc2626;color:#fff;font-size:10px;">CĐ' + escapeHtml(b.topic) + ' · Lv' + b.level + '</span> <b style="font-size:12.5px;">' + escapeHtml(b.prompt) + '</b><div style="font-size:12px;color:#15803d;font-weight:800;margin-top:2px;">Đáp án: ' + escapeHtml(b.answer) + (b.trap ? (' · ⚡ ' + escapeHtml(b.trap)) : '') + '</div></div>' +
        '<div style="display:flex;gap:4px;"><button class="btn btn-sm btn-yellow" data-act="ts10Start" data-t="' + escapeHtml(b.topic) + '" data-lv="' + b.level + '">ÔN LẠI</button><button class="btn btn-sm btn-green" data-act="ts10ClearErr" data-qh="' + escapeHtml(b.q_hash) + '">✓ ĐÃ THUỘC</button></div></div>';
    }).join('') : '<div style="font-size:12.5px;font-weight:800;color:#15803d;text-align:center;padding:8px;">🎉 Sổ Đen Chuyên Đề đang sạch 0 câu!</div>') + '</div>';

  var hubTop = '<div class="ts10-hub-topbar"><button type="button" class="btn btn-sm ts10-back-btn" data-act="goDash">← QUAY LẠI SẢNH</button></div>';
  var draftB = typeof renderTs10DraftBannerHtml_ === 'function' ? renderTs10DraftBannerHtml_() : '';
  return hubTop + draftB + hero + grid9 + bbHtml;
}

function renderTs10PlayHtml_() {
  var s = Ts10State.session, q = s && s.items && s.items[s.idx];
  if (!s || !q) { Ts10State.view = 'hub'; Ts10State.session = null; return renderTs10HubHtml_(); }
  var hasPass = !!q.passage, isMcq = Array.isArray(q.options) && q.options.length > 0;
  var letters = ['A', 'B', 'C', 'D'];

  var mobNav = typeof renderTs10NavMobileBarHtml_ === 'function' ? renderTs10NavMobileBarHtml_(s) : '';
  var topRow = '<div class="ts10-play-toprow ts10-fs-bar">' +
    '<div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;"><button type="button" class="btn btn-sm ts10-back-btn" data-act="ts10BackHub">← QUAY LẠI</button>' +
    (s.idx > 0 ? '<button type="button" class="btn btn-sm" style="background:#fff;" data-act="ts10JumpQ" data-idx="' + (s.idx - 1) + '">← Câu ' + s.idx + '</button>' : '') +
    '<span class="ts10-saved-tag">✓ Tự lưu tiến độ</span></div>' +
    '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;"><span class="pill" style="background:#111;color:#facc15;">CĐ' + escapeHtml(s.topic) + ': ' + escapeHtml(s.topicName) + ' · Lv' + s.level + '</span>' +
    '<span class="pill" style="background:#2563eb;color:#fff;">Câu ' + (s.idx + 1) + '/' + s.items.length + ' · Đúng: ' + s.correctHashes.length + '</span></div></div>' + mobNav;

  var mobFlip = hasPass ? ('<div class="ts10-mob-tabs">' +
    '<button class="btn btn-sm ' + (Ts10State.mobTab === 'p' ? 'btn-yellow' : 'btn-dark') + '" data-act="ts10MobTab" data-tab="p">📖 ĐOẠN VĂN / BÀI ĐỌC</button>' +
    '<button class="btn btn-sm ' + (Ts10State.mobTab === 'q' ? 'btn-yellow' : 'btn-dark') + '" data-act="ts10MobTab" data-tab="q">❓ CÂU HỎI (' + (s.idx + 1) + '/' + s.items.length + ')</button></div>') : '';

  var passCol = hasPass ? ('<div class="neo-card ts10-pass-col' + (Ts10State.mobTab === 'q' ? ' mob-hide-ts' : '') + '">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;border-bottom:2px dashed #cbd5e1;padding-bottom:6px;">' +
      '<b style="font-size:13.5px;color:#1e3a8a;">📖 ĐOẠN VĂN / DỮ LIỆU GỐC</b>' +
      '<div style="display:flex;gap:4px;">' +
        (q.evidence_quote && s.checked ? '<button class="btn btn-sm btn-yellow" data-act="ts10ScrollEv">🔍 SOI DẪN CHỨNG</button>' : '') +
        (q.passage_vi ? '<button class="btn btn-sm btn-blue" data-act="ts10ToggleTrans">' + (Ts10State.showTrans ? 'ẨN DỊCH' : '🇻🇳 DỊCH') + '</button>' : '') +
      '</div></div>' +
    '<div id="s16Ts10PassBox" class="ts10-pass-text">' + highlightEvidenceHtml_(q.passage, q.evidence_quote, s.checked) + '</div>' +
    (Ts10State.showTrans && q.passage_vi ? ('<div class="neo-card" style="background:#f0fdf4;border-color:#16a34a;margin-top:8px;margin-bottom:0;font-size:12.5px;font-weight:700;color:#14532d;line-height:1.55;"><b>🇻🇳 DỊCH THAM KHẢO:</b><br>' + escapeHtml(q.passage_vi) + '</div>') : '') +
  '</div>') : '';

  var citeBadge = (q.source_citation && String(q.source_citation).trim()) ? ('<div style="margin-bottom:6px;"><span class="pill" style="background:#fef3c7;color:#92400e;border:1.5px solid #d97706;font-size:11px;font-weight:900;">🏛️ Đề chính thức: ' + escapeHtml(String(q.source_citation).trim()) + (Array.isArray(q.also_in) && q.also_in.length ? (' · Cũng ra: ' + escapeHtml(q.also_in.join(', '))) : '') + '</span></div>') : '';
  var signBox = citeBadge + (q.sign_text ? ('<div class="ts10-sign-box">⚠️ ' + escapeHtml(q.sign_text) + '</div>') : '');
  var promptHtml = '<div class="ts10-prompt-txt">' + escapeHtml(q.prompt).replace(/&lt;u&gt;/g, '<u style="color:#B91C1C;text-decoration-thickness:2.5px;">').replace(/&lt;\/u&gt;/g, '</u>').replace(/\n/g, '<br>') + '</div>';

  var ansArea = '';
  if (isMcq) {
    ansArea = q.options.map(function (opt, i) {
      var lt = letters[i] || String(i + 1), isAns = String(q.answer).toUpperCase() === lt, isPicked = s.picked === lt;
      var cls = !s.checked ? '' : (isAns ? 'ts10-opt-ok' : (isPicked ? 'ts10-opt-bad' : ''));
      var ipaTag = (s.checked && Array.isArray(q.ipa) && q.ipa[i]) ? (' <span class="ts10-ipa-inline">' + escapeHtml(q.ipa[i]) + '</span>') : '';
      return '<button type="button" class="ts10-opt-btn ' + cls + '" ' + (s.checked ? 'disabled' : ('data-act="ts10PickOpt" data-lt="' + lt + '"')) + '><b>' + lt + '.</b> <span>' + escapeHtml(opt) + ipaTag + '</span></button>';
    }).join('');
  } else {
    ansArea = (q.root_word ? '<div class="pill" style="background:#fef08a;color:#9a3412;margin-bottom:6px;">Từ gốc: ' + escapeHtml(q.root_word) + '</div>' : '') +
      '<input id="s16Ts10Inp" class="inp" value="' + escapeHtml(s.userText || '') + '" ' + (s.checked ? 'disabled' : '') + ' placeholder="Gõ đáp án chính xác vào đây..." autocomplete="off">' +
      (!s.checked ? '<button class="btn btn-green" style="width:100%;margin-top:8px;" data-act="ts10CheckInp">✅ KIỂM TRA ĐÁP ÁN</button>' : '');
  }

  var fbHtml = '';
  if (s.checked) {
    var paraHtml = (Array.isArray(q.paraphrase_table) && q.paraphrase_table.length)
      ? '<div class="ts10-para-wrap"><div class="ts10-para-head">🔄 Đối chiếu Paraphrase (Câu hỏi → Đoạn văn)</div>' +
        q.paraphrase_table.map(function (pr) {
          return '<div class="ts10-para-pair"><div class="ts10-para-q"><span class="ts10-para-lbl">Câu hỏi:</span> ' + escapeHtml(pr.question_phrase) + '</div>' +
            '<div class="ts10-para-p"><span class="ts10-para-lbl">Trong bài:</span> ' + escapeHtml(pr.passage_phrase) + '</div></div>';
        }).join('') + '</div>'
      : '';
    var spkWord = (isMcq && Array.isArray(q.ipa)) ? q.options.join(', ') : (q.answer || '');
    var savedM = !!Ts10State.savedKeys[q.q_hash];
    fbHtml = '<div class="neo-card" style="margin-top:10px;background:' + (s.isRight ? '#f0fdf4;border-color:#16a34a;' : '#fef2f2;border-color:#dc2626;') + '">' +
      '<div style="font-size:15px;font-weight:900;color:' + (s.isRight ? '#15803d' : '#b91c1c') + ';margin-bottom:5px;">' + (s.isRight ? '✅ CHÍNH XÁC TUYỆT VỜI!' : ('❌ CHƯA ĐÚNG — Đáp án chuẩn: ' + escapeHtml(q.answer))) + '</div>' +
      (typeof renderTs10FormulaFeedbackHtml_ === 'function' ? renderTs10FormulaFeedbackHtml_(q, s, isMcq) : ((q.formula ? ('<div>📐 <b>Công thức:</b> ' + escapeHtml(q.formula) + '</div>') : '') + (q.explain_vi ? ('<div>💡 ' + escapeHtml(q.explain_vi) + '</div>') : ''))) +
      (q.trap_note ? ('<div class="ts10-trap-box">⚡ BẪY SỞ GD: ' + escapeHtml(q.trap_note) + '</div>') : '') +
      (typeof renderTs10InspectorBarHtml_ === 'function' ? renderTs10InspectorBarHtml_(q, 'play') : '') +
      paraHtml +
      '<div class="ts10-fb-acts" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:9px;">' +
        '<button class="btn btn-sm ' + (savedM ? 'btn-disabled' : 'btn-purple') + '" ' + (savedM ? 'disabled' : 'data-act="ts10SaveMem"') + '>' + (savedM ? '❤️ ĐÃ LƯU' : '❤️ LƯU KÝ ỨC') + '</button>' +
        (spkWord ? '<button class="btn btn-sm btn-yellow" data-act="speakText" data-txt="' + escapeHtml(spkWord) + '" data-acc="UK">🇬🇧 UK</button><button class="btn btn-sm btn-blue" data-act="speakText" data-txt="' + escapeHtml(spkWord) + '" data-acc="US">🇺🇸 US</button>' : '') +
        '<button class="btn btn-sm btn-green ts10-next-btn" style="flex:1;" data-act="ts10Next">' + (s.idx + 1 < s.items.length ? 'CÂU TIẾP THEO →' : (s.serverRes ? '📊 QUAY LẠI BẢNG ĐIỂM' : '🏁 NỘP BÀI &amp; NHẬN THƯỞNG')) + '</button>' +
      '</div></div>';
  }

  var qCol = '<div class="neo-card ts10-q-col' + (!hasPass ? ' s16-read-cap' : '') + (hasPass && Ts10State.mobTab === 'p' ? ' mob-hide-ts' : '') + '">' + signBox + promptHtml + ansArea + fbHtml + '</div>';
  var mainBody = mobFlip + (hasPass ? ('<div class="ts10-read-split">' + passCol + qCol + '</div>') : qCol);
  if (hasPass) {
    var horizNav = typeof renderTs10NavHorizBarHtml_ === 'function' ? renderTs10NavHorizBarHtml_(s) : '';
    return topRow + horizNav + mainBody;
  }
  var sideNav = typeof renderTs10NavSidebarHtml_ === 'function' ? renderTs10NavSidebarHtml_(s) : '';
  return topRow + (sideNav ? ('<div class="ts10-play-shell"><div>' + mainBody + '</div>' + sideNav + '</div>') : mainBody);
}

function renderTs10ResultHtml_() {
  var s = Ts10State.session, r = (s && s.serverRes) || {};
  if (!s) { Ts10State.view = 'hub'; return renderTs10HubHtml_(); }
  return '<div class="neo-card" style="text-align:center;background:#fff;">' +
    '<div style="font-size:44px;margin-bottom:4px;">' + (r.passed60 ? '🏆' : '💪') + '</div>' +
    '<h2 style="margin:0 0 6px 0;">KẾT QUẢ CỤM ÔN THI TS10 — CĐ' + escapeHtml(s.topic) + ' (Lv' + s.level + ')</h2>' +
    '<div style="font-size:36px;font-weight:900;color:' + (r.passed60 ? '#16a34a' : '#dc2626') + ';">' + s.correctHashes.length + ' / ' + s.items.length + ' (' + (r.pct || 0) + '%)</div>' +
    '<div class="neo-card" style="background:' + (r.passed60 ? '#f0fdf4;border-color:#16a34a;color:#14532d;' : '#fef2f2;border-color:#dc2626;color:#991b1b;') + 'font-size:13.5px;font-weight:900;margin:10px 0;">' + escapeHtml(r.message || 'Đã lưu kết quả!') + '</div>' +
    '<div class="grid-3"><button class="btn btn-sm" style="background:#fff;" data-act="ts10ReviewBack">🔍 XEM LẠI ĐÁP ÁN</button><button class="btn btn-sm btn-yellow" data-act="ts10Start" data-t="' + escapeHtml(s.topic) + '" data-lv="' + s.level + '">🔁 LUYỆN TIẾP CĐ' + escapeHtml(s.topic) + '</button><button class="btn btn-sm btn-blue" data-act="ts10BackHub">🎯 VỀ TRUNG TÂM TS10</button></div></div>';
}

function renderTs10Screen(root) {
  var isFs = (Ts10State.view === 'play' || Ts10State.view === 'result');
  document.body.classList.toggle('ts10-fullscreen', isFs);
  var inner = Ts10State.loading ? '<div class="neo-card" style="text-align:center;padding:28px;font-weight:900;">⏳ Đang tải kho chuyên đề TS10 TP.HCM 2027...</div>'
    : (Ts10State.view === 'play' ? renderTs10PlayHtml_() : (Ts10State.view === 'result' ? renderTs10ResultHtml_() : renderTs10HubHtml_()));
  var frameHead = isFs ? '' : buildStudyFrameHead_('<span class="pill" style="background:#dc2626;color:#fef08a;">🎯 TS10 TP.HCM 2027</span>');
  root.innerHTML = buildImpersonateBarHtml() + '<div class="royal-frame' + (isFs ? ' ts10-fs-frame' : '') + '">' + frameHead +
    '<div class="royal-body' + (isFs ? ' ts10-fs-body' : '') + '" style="background:var(--ds-canvas);">' + inner + '</div></div>';
  if (typeof startDashBuffClock_ === 'function') startDashBuffClock_();
  if (Ts10State.view === 'play' && Ts10State.session && Ts10State.session.checked) {
    setTimeout(function () { var mk = document.getElementById('s16Ts10EvMark'); if (mk && mk.scrollIntoView) mk.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 80);
  }
}

async function startTs10Practice_(topicId, lvNum) {
  var tid = String(topicId || '01').padStart(2, '0'), lv = Math.max(1, Math.min(3, parseInt(lvNum, 10) || 1));
  if (!Ts10State.matrix) Ts10State.matrix = await fetchTs10Json_('matrix_hcm_2027.json');
  var meta = (Ts10State.matrix.topics || []).find(function (t) { return t.id === tid; });
  if (!meta) { AppUI.toast('Không tìm thấy chuyên đề ' + tid); return; }
  var batch = [], dripSessionId = '';
  try {
    var drp = await ApiClient.get('ts10Action', { cmd: 'startDripSession', studentId: AppState.studentId, topic: tid, level: lv, count: 15 }, 15000);
    if (drp && drp.status === 'ok' && drp.dripMode && Array.isArray(drp.items) && drp.items.length) {
      batch = drp.items; dripSessionId = drp.sessionId || '';
    }
  } catch (eDrp) {}
  if (!batch.length) {
    try {
      var data = await fetchTs10Json_(meta.file), all = Array.isArray(data.items) ? data.items.map(function (it) { return Object.assign({}, it); }) : [];
      if (typeof applyTs10LiveOverrides_ === 'function') applyTs10LiveOverrides_(all);
      var byLv = all.filter(function (x) { return Number(x.level) === lv; }), pool = byLv.length ? byLv : all;
      var seen = {}; ((Ts10State.server && Ts10State.server.seenHashes) || []).forEach(function (h) { seen[h] = true; });
      pool.sort(function (a, b) { return (seen[a.q_hash] ? 1 : 0) - (seen[b.q_hash] ? 1 : 0); });
      batch = pool.slice(0, 15);
    } catch (eFb) { AppUI.toast('🔒 Kho đề TS10 đã khóa kín trên Drive — thầy hãy đồng bộ OCR để mở cấp phát nhỏ giọt!'); return; }
  }
  if (!batch.length) { AppUI.toast('Chuyên đề này chưa có câu hỏi — hãy nạp file OCR qua 6_NAP_DE_OCR_TS10.bat!'); return; }
  Ts10State.session = { topic: tid, topicName: meta.name, level: lv, dripSessionId: dripSessionId, items: batch, idx: 0, answers: {}, flags: {}, checked: false, picked: '', userText: '', isRight: false, correctHashes: [], wrongItems: [], startMs: Date.now(), serverRes: null };
  if (typeof Ts10DraftMgr !== 'undefined') Ts10DraftMgr.save(Ts10State.session);
  Ts10State.view = 'play'; Ts10State.mobTab = 'q'; Ts10State.showTrans = false;
  renderCurrentScreen();
}

async function gradeTs10Current_(userVal, isMcq) {
  var s = Ts10State.session; if (!s || s.checked) return;
  var q = s.items[s.idx], ok = false;
  if (isMcq) s.picked = String(userVal || '').toUpperCase(); else s.userText = String(userVal || '').trim();
  if (s.dripSessionId && q._dripLocked) {
    try {
      var gr = await ApiClient.post({ mode: 'ts10Action', cmd: 'gradeDripQuestion', studentId: AppState.studentId, sessionId: s.dripSessionId, questionKey: String(q.id || q.q_hash || ('Q' + s.idx)), userVal: isMcq ? s.picked : s.userText, isMcq: !!isMcq }, 15000);
      if (gr && gr.status === 'ok') {
        ok = !!gr.ok; q.answer = gr.answer; q.accepted_answers = gr.accepted_answers || [];
        q.explain_vi = gr.explain_vi || ''; q.trap_note = gr.trap_note || '';
        q.evidence_quote = gr.evidence_quote || ''; q.passage_vi = gr.passage_vi || '';
        q.paraphrase_table = gr.paraphrase_table || []; q._dripLocked = false;
      }
    } catch (eGr) { AppUI.toast('Lỗi chấm câu Server: ' + eGr.message); return; }
  } else if (isMcq) {
    ok = s.picked === String(q.answer || '').toUpperCase();
  } else {
    var acc = Array.isArray(q.accepted_answers) && q.accepted_answers.length ? q.accepted_answers : [q.answer];
    ok = acc.some(function (a) { return matchSmartFE(s.userText, a); });
  }
  s.checked = true; s.isRight = ok;
  s.answers = s.answers || {};
  s.answers[s.idx] = { checked: true, picked: s.picked || '', userText: s.userText || '', isRight: ok };
  var qhNow = q.q_hash || q.id;
  if (ok) { if (s.correctHashes.indexOf(qhNow) === -1) s.correctHashes.push(qhNow); }
  else { if (!s.wrongItems.some(function (w) { return w.q_hash === qhNow; })) s.wrongItems.push({ q_hash: qhNow, id: q.id, prompt: q.prompt, answer: q.answer, trap_note: q.trap_note || '' }); }
  if (typeof Ts10DraftMgr !== 'undefined') Ts10DraftMgr.save(s);
  renderCurrentScreen();
}

async function finishTs10Batch_() {
  var s = Ts10State.session; if (!s) return;
  var dur = Math.max(1, Math.round((Date.now() - s.startMs) / 1000));
  AppUI.toast('⏳ Đang chấm cụm TS10 & cộng thưởng máy chủ...', 5000);
  var res = await ApiClient.post({
    mode: 'ts10Action', action: 'submitBatch', studentId: AppState.studentId,
    txId: 'TS10_' + AppState.studentId + '_' + s.startMs, topic: s.topic, level: s.level,
    totalCount: s.items.length, correctCount: s.correctHashes.length,
    correctHashes: s.correctHashes, wrongItems: s.wrongItems, durationSec: dur
  }, 25000);
  if (res && res.status === 'ok') {
    syncGoldAndInvFromRes(res);
    if (Ts10State.server) {
      Ts10State.server.daily = res.daily; Ts10State.server.bbCount = res.bbCount; Ts10State.server.bb = res.bb;
      Ts10State.server.missions = res.missions; Ts10State.server.topicSummary = res.topicSummary;
      if (res.totalGold !== undefined) Ts10State.server.totalGold = res.totalGold;
      if (res.weakestTwo) Ts10State.server.weakestTwo = res.weakestTwo;
    }
    s.serverRes = res; Ts10State.view = 'result';
    if (typeof Ts10DraftMgr !== 'undefined') Ts10DraftMgr.clear();
    if (res.goldDelta > 0 && typeof spawnGoldCoinRain === 'function') spawnGoldCoinRain(12);
    renderCurrentScreen();
  } else { AppUI.toast((res && res.message) || 'Lỗi nộp bài TS10!'); }
}

async function handleTs10Click(act, el) {
  if (typeof handleAiInspectorClick_ === 'function' && (await handleAiInspectorClick_(act, el))) return true;
  if (act === 'openTs10') { await enterTs10Hub(); return true; }
  if (act === 'ts10BackHub') { if (typeof confirmLeaveTs10Session_ === 'function') await confirmLeaveTs10Session_('hub'); else { Ts10State.view = 'hub'; Ts10State.session = null; renderCurrentScreen(); } return true; }
  if (act === 'ts10PickLv') { Ts10State.selLv = Math.max(1, Math.min(3, parseInt(el.getAttribute('data-lv'), 10) || 1)); renderCurrentScreen(); return true; }
  if (act === 'ts10ReviewBack') { if (Ts10State.session) { Ts10State.view = 'play'; renderCurrentScreen(); } return true; }
  if (act === 'ts10Start') { await startTs10Practice_(el.getAttribute('data-t'), el.getAttribute('data-lv') || Ts10State.selLv); return true; }
  if (act === 'ts10MobTab') { Ts10State.mobTab = el.getAttribute('data-tab') || 'q'; renderCurrentScreen(); return true; }
  if (act === 'ts10ToggleTrans') { Ts10State.showTrans = !Ts10State.showTrans; renderCurrentScreen(); return true; }
  if (act === 'ts10ScrollEv') {
    Ts10State.mobTab = 'p'; renderCurrentScreen();
    setTimeout(function () { var mk = document.getElementById('s16Ts10EvMark'); if (mk && mk.scrollIntoView) mk.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60);
    return true;
  }
  if (act === 'ts10PickOpt') { gradeTs10Current_(el.getAttribute('data-lt'), true); return true; }
  if (act === 'ts10CheckInp') {
    var v = String((document.getElementById('s16Ts10Inp') || {}).value || '').trim();
    if (!v) { AppUI.toast('Hãy nhập đáp án trước khi kiểm tra!'); return true; }
    gradeTs10Current_(v, false); return true;
  }
  if (act === 'ts10Next') {
    var s = Ts10State.session; if (!s) return true;
    if (s.idx + 1 < s.items.length) { if (typeof jumpTs10Question_ === 'function') jumpTs10Question_(s.idx + 1); else { s.idx++; s.checked = false; s.picked = ''; s.userText = ''; s.isRight = false; Ts10State.mobTab = 'q'; renderCurrentScreen(); } }
    else if (s.serverRes) { Ts10State.view = 'result'; renderCurrentScreen(); }
    else await finishTs10Batch_();
    return true;
  }
  if (act === 'ts10SaveMem') {
    var sM = Ts10State.session, qM = sM && sM.items[sM.idx]; if (!qM || !AppState.profile) return true;
    var box = JSON.parse(JSON.stringify(AppState.profile.memoryBox || { vocab: [], prep: [], wordform: [] }));
    var enVal = Array.isArray(qM.options) ? (qM.options[['A','B','C','D'].indexOf(String(qM.answer).toUpperCase())] || qM.answer) : qM.answer;
    var card = { vn: '[TS10 CĐ' + qM.topic + '] ' + String(qM.prompt || '').replace(/<[^>]+>/g, '').slice(0, 120), en: String(enVal || qM.answer), type: 'vocab', meaning: String(qM.trap_note || qM.explain_vi || '').slice(0, 160) };
    box.vocab = box.vocab || [];
    if (!box.vocab.some(function (x) { return x.vn === card.vn; })) box.vocab.push(card);
    var rM = await ApiClient.post({ mode: 'saveMemoryBox', studentId: AppState.studentId, memoryBox: box });
    if (rM && rM.status === 'ok') { AppState.profile.memoryBox = box; Ts10State.savedKeys[qM.q_hash] = true; AppUI.toast('❤️ Đã lưu câu TS10 vào Hộp Ký Ức!'); renderCurrentScreen(); }
    return true;
  }
  if (act === 'ts10ClearErr') {
    var qh = el.getAttribute('data-qh');
    var rC = await ApiClient.post({ mode: 'ts10Action', action: 'clearTopicError', studentId: AppState.studentId, qHash: qh });
    if (rC && rC.status === 'ok') { if (Ts10State.server) { Ts10State.server.bbCount = rC.bbCount; Ts10State.server.bb = rC.bb; } AppUI.toast(rC.message); renderCurrentScreen(); }
    return true;
  }
  return false;
}
