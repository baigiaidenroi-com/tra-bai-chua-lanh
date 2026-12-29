// =========================================================================
// FILE: js_ts10_pro.js | S16 VER5 (PHA C: HERO COUNTDOWN 01/06/2027 + PROGRESS 5 CHI SO + KEY CONG THUC)
// =========================================================================

function getTs10ExamIsoFE_() {
  var rIso = String((AppState.rules && AppState.rules.TS10_EXAM_DATE_ISO) || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(rIso)) return rIso;
  var sIso = String((typeof Ts10State !== 'undefined' && Ts10State.server && Ts10State.server.examDateIso) || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(sIso)) return sIso;
  return '2027-06-01';
}

function calcTs10CountdownFE_() {
  var iso = getTs10ExamIsoFE_(), parts = iso.split('-');
  var disp = parts.length === 3 ? (parts[2] + '/' + parts[1] + '/' + parts[0]) : '01/06/2027';
  var targetMs = Date.parse(iso + 'T07:30:00+07:00');
  var diff = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
  var d = Math.floor(diff / 86400), h = Math.floor((diff % 86400) / 3600), m = Math.floor((diff % 3600) / 60), s = diff % 60;
  var pad = function (n) { return String(n).padStart(2, '0'); };
  return { iso: iso, displayDate: disp, days: d, hours: pad(h), mins: pad(m), secs: pad(s) };
}

function updateTs10CountdownTick_() {
  var cd = calcTs10CountdownFE_();
  [['s16Ts10CdD', String(cd.days)], ['s16Ts10CdH', cd.hours], ['s16Ts10CdM', cd.mins], ['s16Ts10CdS', cd.secs],
   ['s16Ts10HubD', String(cd.days)], ['s16Ts10HubH', cd.hours], ['s16Ts10HubM', cd.mins], ['s16Ts10HubS', cd.secs]].forEach(function (pair) {
    var el = document.getElementById(pair[0]);
    if (el) el.textContent = pair[1];
  });
}

function renderDashTs10HeroHtml_(isPrev) {
  var g = String(AppState.grade || '').toUpperCase();
  if (isPrev || (g !== '9' && g !== 'SANDBOX')) return '';
  var cd = calcTs10CountdownFE_();
  var inv = (AppState.profile && AppState.profile.inventory) || {}, ts = inv._ts10 || {};
  var stObj = ts.stats || {}, totC = 0, totT = 0;
  Object.keys(stObj).forEach(function (k) { totC += parseInt(stObj[k].c, 10) || 0; totT += parseInt(stObj[k].t, 10) || 0; });
  var seenN = ts.seen ? Object.keys(ts.seen).length : 0, goldN = parseInt(ts.totalGold, 10) || 0;
  var accPct = totT > 0 ? Math.round((totC * 100) / totT) : 0;

  return '<div class="ts10-hero-dash" data-act="openTs10" role="button" title="Bấm vào mở phòng Chiến Dịch Ôn Thi TS10">' +
    '<div class="ts10-hd-left">' +
      '<div class="ts10-hd-kicker">🎯 CHIẾN DỊCH TUYỂN SINH 10 — MÔN TIẾNG ANH (' + escapeHtml(cd.displayDate) + ')</div>' +
      '<div class="ts10-hd-sub">9 Chuyên đề chuẩn Sở GD · Key Công Thức 3 giây hiểu bản chất · <b>Đã chinh phục: ' + seenN + ' câu</b>' + (totT > 0 ? (' · Đúng <b>' + totC + '/' + totT + '</b> (' + accPct + '%)') : '') + ' · Đã thu <b style="color:#fef08a;">+' + fmtGold(goldN) + 'V</b></div>' +
    '</div>' +
    '<div class="ts10-cd-grid">' +
      '<div class="ts10-cd-box"><b id="s16Ts10CdD">' + cd.days + '</b><span>NGÀY</span></div>' +
      '<div class="ts10-cd-box"><b id="s16Ts10CdH">' + cd.hours + '</b><span>GIỜ</span></div>' +
      '<div class="ts10-cd-box"><b id="s16Ts10CdM">' + cd.mins + '</b><span>PHÚT</span></div>' +
      '<div class="ts10-cd-box"><b id="s16Ts10CdS">' + cd.secs + '</b><span>GIÂY</span></div>' +
    '</div>' +
    '<button type="button" class="btn btn-yellow ts10-hd-cta" data-act="openTs10">🚀 VÀO ÔN THI NGAY</button>' +
  '</div>';
}

function renderTs10WeakestBannerHtml_(weakestTwo) {
  var arr = Array.isArray(weakestTwo) ? weakestTwo.slice(0, 2) : [];
  if (!arr.length) return '';
  return '<div class="neo-card" style="background:#fef2f2;border-color:#dc2626;padding:10px 12px;">' +
    '<div style="font-size:13.5px;font-weight:900;color:#991b1b;margin-bottom:7px;">🩺 TỰ CHẨN ĐOÁN 2 CHUYÊN ĐỀ YẾU NHẤT (ƯU TIÊN ÔN TRƯỚC)</div>' +
    '<div class="grid-2">' + arr.map(function (w) {
      var lv = w.acc >= 80 ? 3 : (w.acc >= 60 ? 2 : 1);
      var lbl = w.total > 0 ? ('Đúng ' + w.correct + '/' + w.total + ' (' + w.acc + '%) · Sai ' + (w.wrong || 0)) : 'Chưa làm câu nào — khởi động ngay!';
      return '<div style="background:#fff;border:2.5px solid #111;border-radius:10px;padding:8px 10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
        '<div><b style="font-size:13.5px;color:#0f172a;">CĐ' + escapeHtml(w.id) + ': ' + escapeHtml(w.name) + '</b><div style="font-size:12px;font-weight:800;color:#dc2626;margin-top:2px;">' + escapeHtml(lbl) + '</div></div>' +
        '<button class="btn btn-sm btn-red" data-act="ts10Start" data-t="' + escapeHtml(w.id) + '" data-lv="' + lv + '">ÔN NGAY</button></div>';
    }).join('') + '</div></div>';
}

function renderTs10TopicCardProHtml_(tp, st, bankTotal) {
  var c = parseInt(st.correct, 10) || 0, t = parseInt(st.total, 10) || 0;
  var w = parseInt(st.wrong, 10) || Math.max(0, t - c), gEarned = parseInt(st.gold, 10) || 0;
  var bTot = Math.max(1, parseInt(bankTotal, 10) || 3);
  var doneCap = Math.min(bTot, t), rem = Math.max(0, bTot - doneCap);
  var okPct = Math.min(100, Math.round((Math.min(bTot, c) * 100) / bTot));
  var badPct = Math.min(100 - okPct, Math.round((Math.min(bTot, w) * 100) / bTot));
  var accTxt = t > 0 ? (Math.round((c * 100) / t) + '%') : '0%';

  return '<div class="neo-card" style="margin:0;background:#fff;padding:10px 11px;display:flex;flex-direction:column;justify-content:space-between;">' +
    '<div><div style="display:flex;justify-content:space-between;align-items:center;gap:5px;"><b style="font-size:14px;color:#0f172a;">' + tp.id + '. ' + escapeHtml(tp.name) + '</b><span class="pill" style="background:#e0f2fe;color:#0369a1;font-size:10.5px;">' + tp.exam_count + ' câu đề</span></div>' +
      '<div class="ts10-pbar-wrap" title="Xanh: Đúng | Đỏ: Sai | Xám: Còn lại">' +
        '<div class="ts10-pbar-ok" style="width:' + okPct + '%;"></div>' +
        '<div class="ts10-pbar-bad" style="width:' + badPct + '%;"></div>' +
      '</div>' +
      '<div class="ts10-stat-chips">' +
        '<span class="ts10-sc">Đã làm: <b>' + t + '/' + bTot + '</b></span>' +
        '<span class="ts10-sc ok">Đúng: <b>' + c + '</b> (' + accTxt + ')</span>' +
        '<span class="ts10-sc bad">Sai: <b>' + w + '</b></span>' +
        '<span class="ts10-sc">Còn: <b>' + rem + '</b></span>' +
        '<span class="ts10-sc gold">Thu: <b>+' + fmtGold(gEarned) + 'V</b></span>' +
      '</div></div>' +
    '<div class="grid-3" style="gap:5px;margin-top:7px;">' +
      '<button class="btn btn-sm btn-green" style="padding:5px 3px;font-size:11.5px !important;" data-act="ts10Start" data-t="' + tp.id + '" data-lv="1">Lv1<br>+80V</button>' +
      '<button class="btn btn-sm btn-blue" style="padding:5px 3px;font-size:11.5px !important;" data-act="ts10Start" data-t="' + tp.id + '" data-lv="2">Lv2<br>+120V</button>' +
      '<button class="btn btn-sm btn-purple" style="padding:5px 3px;font-size:11.5px !important;" data-act="ts10Start" data-t="' + tp.id + '" data-lv="3">Lv3<br>+180V</button>' +
    '</div></div>';
}

function renderTs10FormulaFeedbackHtml_(q, s, isMcq) {
  var tp = String(q.topic || ''), blocks = [];
  if (tp === '07') {
    var cue = q.signal_cue || String(q.prompt || '').replace(/\([^)]*\)\s*$/, '').trim();
    blocks.push('<div class="ts10-fbox f-cue"><b>1. TÍN HIỆU TRONG CÂU:</b> ' + escapeHtml(cue) + '</div>');
    if (q.pos_formula || q.formula) blocks.push('<div class="ts10-fbox f-pos"><b>2. CÔNG THỨC VỊ TRÍ TỪ LOẠI:</b> ' + escapeHtml(q.pos_formula || q.formula) + '</div>');
    if (q.morph_formula) blocks.push('<div class="ts10-fbox f-morph"><b>3. CÔNG THỨC CẤU TẠO TỪ:</b> ' + escapeHtml(q.morph_formula) + '</div>');
    if (q.word_family) {
      var wfPills = String(q.word_family).split('|').map(function (x) { return '<span class="pill" style="background:#f3e8ff;color:#581c87;margin:2px;">' + escapeHtml(x.trim()) + '</span>'; }).join('');
      blocks.push('<div class="ts10-fbox f-fam"><b>4. HỌ TỪ (WORD FAMILY):</b><div style="margin-top:4px;display:flex;flex-wrap:wrap;gap:3px;">' + wfPills + '</div></div>');
    }
    if (q.explain_vi && !q.pos_formula) blocks.push('<div class="ts10-fbox"><b>💡 Giải thích:</b> ' + escapeHtml(q.explain_vi) + '</div>');
    if (q.mirror_drill && q.mirror_drill.q) {
      blocks.push('<details class="ts10-deep-box"><summary>🔁 THỬ NGAY 1 CÂU GƯƠNG CÙNG CÔNG THỨC (BẤM XEM ĐÁP ÁN)</summary><div style="margin-top:6px;font-size:13.5px;font-weight:800;">' + escapeHtml(q.mirror_drill.q) + '<div style="margin-top:4px;color:#15803d;">=> Đáp án chuẩn: <b>' + escapeHtml(q.mirror_drill.a || '') + '</b></div></div></details>');
    }
  } else if (tp === '01' || tp === '02') {
    if (Array.isArray(q.split_words) && q.split_words.length === 4) {
      var lts = ['A', 'B', 'C', 'D'];
      var spHtml = q.split_words.map(function (sw, i) {
        var isA = String(q.answer).toUpperCase() === lts[i];
        var ipaS = (Array.isArray(q.ipa) && q.ipa[i]) ? (' ' + q.ipa[i]) : '';
        return '<span class="pill" style="background:' + (isA ? '#dcfce7;color:#14532d;border-color:#16a34a;' : '#fff;color:#0f172a;') + 'margin:2px;"><b>' + lts[i] + '.</b> ' + escapeHtml(sw + ipaS) + '</span>';
      }).join('');
      blocks.push('<div class="ts10-fbox f-cue"><b>TÁCH ÂM / DẤU + &amp; IPA:</b><div style="margin-top:4px;display:flex;flex-wrap:wrap;gap:4px;">' + spHtml + '</div></div>');
    }
    if (q.formula) blocks.push('<div class="ts10-fbox f-pos"><b>📐 Công thức:</b> ' + escapeHtml(q.formula) + '</div>');
    if (q.physical_note || q.explain_vi) blocks.push('<div class="ts10-fbox f-morph"><b>🔊 Bản chất vật lý &amp; Lý do:</b> ' + escapeHtml(q.physical_note || q.explain_vi) + '</div>');
    var hasDeep = (Array.isArray(q.examples_5) && q.examples_5.length) || q.exceptions || (q.bre_ame && q.bre_ame !== 'Không có sự khác biệt.');
    if (hasDeep) {
      var dIn = (Array.isArray(q.examples_5) && q.examples_5.length ? ('<div><b>5 VÍ DỤ CÙNG QUY LUẬT:</b> ' + escapeHtml(q.examples_5.join('  |  ')) + '</div>') : '') +
        (q.exceptions ? ('<div style="margin-top:5px;"><b>NGOẠI LỆ CẦN NHỚ:</b> ' + escapeHtml(q.exceptions) + '</div>') : '') +
        (q.bre_ame && q.bre_ame !== 'Không có sự khác biệt.' ? ('<div style="margin-top:5px;"><b>BrE vs AmE:</b> ' + escapeHtml(q.bre_ame) + '</div>') : '');
      blocks.push('<details class="ts10-deep-box"><summary>📖 XEM SÂU: 5 VÍ DỤ DẤU + · NGOẠI LỆ · BrE vs AmE</summary><div style="margin-top:6px;font-size:13px;line-height:1.55;">' + dIn + '</div></details>');
    }
  } else if (tp === '09') {
    if (q.signal_cue) blocks.push('<div class="ts10-fbox f-cue"><b>1. TÍN HIỆU CÂU GỐC:</b> ' + escapeHtml(q.signal_cue) + '</div>');
    if (q.formula) blocks.push('<div class="ts10-fbox f-pos"><b>2. CẦU NỐI CÔNG THỨC:</b> ' + escapeHtml(q.formula) + '</div>');
    if (Array.isArray(q.steps) && q.steps.length) {
      blocks.push('<div class="ts10-fbox f-morph"><b>3. CÁC BƯỚC CHUYỂN ĐỔI:</b>' + q.steps.map(function (st) { return '<div style="margin-top:3px;">=> ' + escapeHtml(st) + '</div>'; }).join('') + '</div>');
    } else if (q.explain_vi) blocks.push('<div class="ts10-fbox"><b>💡 Giải thích:</b> ' + escapeHtml(q.explain_vi) + '</div>');
    if (Array.isArray(q.accepted_answers) && q.accepted_answers.length > 1) {
      blocks.push('<div class="ts10-fbox f-fam"><b>✓ Đáp án tương đương được tính điểm:</b> ' + escapeHtml(q.accepted_answers.join('  |  ')) + '</div>');
    }
  } else {
    if (q.signal_cue) blocks.push('<div class="ts10-fbox f-cue"><b>1. TÍN HIỆU:</b> ' + escapeHtml(q.signal_cue) + '</div>');
    if (q.formula) blocks.push('<div class="ts10-fbox f-pos"><b>2. CÔNG THỨC:</b> ' + escapeHtml(q.formula) + '</div>');
    if (Array.isArray(q.distractors) && q.distractors.length) {
      blocks.push('<div class="ts10-fbox f-morph"><b>3. LOẠI NHIỄU A/B/C/D:</b>' + q.distractors.map(function (d) { return '<div style="margin-top:2px;">- ' + escapeHtml(d) + '</div>'; }).join('') + '</div>');
    } else if (q.explain_vi) blocks.push('<div class="ts10-fbox"><b>💡 Giải thích:</b> ' + escapeHtml(q.explain_vi) + '</div>');
    if (Array.isArray(q.related_items) && q.related_items.length) {
      blocks.push('<div class="ts10-fbox f-fam"><b>📚 Học 1 biết 3 (Cùng họ):</b> ' + escapeHtml(q.related_items.join('  |  ')) + '</div>');
    }
  }
  return blocks.join('');
}
