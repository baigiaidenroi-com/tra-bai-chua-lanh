// =========================================================================
// FILE: js_admin_ts10_keyhub_guide.js | S16 v3.30 — CAM NANG & XEP HANG TIER
// MO TA: 1. Phan loai & gan huy hieu Tier tu XIN NHAT -> DOM NHAT:
//           S+ (4 Argon, 4 Hydrogen) -> S (Helium) -> A+ (3.8/3.7 Flash)
//           -> A (3.6/3.5/3 Flash) -> B (3.5/3.1 Lite 500/ngay)
//           -> C (2.5 Lite, Gemma 4 31B) -> D (Gemma 4 26B).
//        2. Dich loi Google/Groq sang tieng Viet doi thuong cho nguoi no-tech.
// =========================================================================

function khKindLabel_(kind) {
  if (kind === 'GROQ') return 'GROQ · gsk_ (Chữ/JSON)';
  if (kind === 'AQ_VERTEX') return 'GEMINI AQ · VERTEX/STUDIO';
  if (kind === 'AIZA_STUDIO') return 'GEMINI AIza · STUDIO';
  return 'KHÁC';
}

function khTierStyle_(tc) {
  if (tc === 'S+') return 'background:#7c3aed;color:#fef08a;border:1px solid #facc15;';
  if (tc === 'S') return 'background:#4f46e5;color:#fff;';
  if (tc === 'A+') return 'background:#1d4ed8;color:#fff;';
  if (tc === 'A') return 'background:#0284c7;color:#fff;';
  if (tc === 'B') return 'background:#059669;color:#fff;';
  if (tc === 'C') return 'background:#d97706;color:#fff;';
  return 'background:#64748b;color:#fff;';
}

function khTierBadgeHtml_(tc) {
  var code = String(tc || 'C');
  return '<span class="pill" style="' + khTierStyle_(code) + 'font-size:10px;padding:1px 6px;font-weight:900;">Hạng ' + escapeHtml(code) + '</span>';
}

function khExplainStatusVi_(st, code) {
  if (st === 'OK') return 'Sẵn sàng chạy ngay! Key và model này đang hoạt động tốt.';
  if (st === 'RPM') return 'Bị giới hạn theo phút (RPM). Bảng KHÔNG tự soi lại ngầm để đỡ tốn lượt — sau 60 giây hãy bấm [🔄 SOI LẠI KEY VÀNG/LỖI] ở trên; nếu qua nhiều phút vẫn báo 429 thì Google đã khóa hạn mức Project/Gmail này (xem limit=0).';
  if (st === 'RPD') return 'Đã dùng hết suất miễn phí hôm nay (RPD). Tạo key mới cùng Gmail cũng không tăng suất — Google tự bơm lại lúc ~15h00 chiều mai (giờ VN).';
  if (st === 'LIMIT0') return 'Google đặt hạn mức = 0 (limit=0) trên Gmail/Project này! Chờ 1 phút hay 1 ngày cũng KHÔNG hồi — hãy tắt key này hoặc thay bằng Gmail mới khác.';
  if (st === 'QUOTA_429') return 'Google trả giới hạn 429 chung. Bấm nút [🔍 Soi] cạnh Gmail để đọc nguyên văn phản hồi từ Google.';
  if (st === 'OVERLOAD') return 'Máy chủ Google/Groq đang đông khách tạm thời (HTTP ' + (code || 503) + '). Key KHÔNG hỏng — vài phút sau tự hết.';
  if (st === 'NOT_FOUND') return 'Gói miễn phí của key này không mở model này (HTTP 404). Bình thường, App tự né sang các cột màu xanh.';
  if (st === 'INVALID') return 'Key sai chuỗi, đã bị thu hồi hoặc khóa quyền (HTTP ' + (code || 403) + '). Nên bấm Xóa và thay key khác.';
  return 'Lỗi kết nối tạm thời (HTTP ' + (code || 0) + '). Bấm [↻ Soi] ở đầu cột để thử lại.';
}

function khBadgeHtml_(c) {
  if (!c || !c.status) return '<span class="pill" style="background:#f1f5f9;color:#64748b;">Chưa kiểm</span>';
  var st = c.status;
  var viNote = khExplainStatusVi_(st, c.code);
  var techLine = '[' + (c.gateway || 'API') + ' · ' + (c.model || '') + (c.code ? (' · HTTP ' + c.code) : '') + (c.ms ? (' · ' + c.ms + 'ms') : '') + '] ' + (c.message || 'OK');
  var fullTip = viNote + ' || Gốc máy chủ: ' + techLine;
  var style = 'background:#f1f5f9;color:#475569;', lbl = '❌ Lỗi (' + (c.badge || st) + ')';
  if (st === 'OK') { style = 'background:#dcfce7;color:#15803d;'; lbl = '🟢 Sẵn sàng'; }
  else if (st === 'RPM') { style = 'background:#fef9c3;color:#a16207;'; lbl = '🟡 Nghỉ 1p'; }
  else if (st === 'LIMIT0') { style = 'background:#fecaca;color:#7f1d1d;'; lbl = '⛔ HẠN=0'; }
  else if (st === 'RPD') { style = 'background:#fee2e2;color:#b91c1c;'; lbl = '🔴 Hết ngày'; }
  else if (st === 'QUOTA_429') { style = 'background:#ffedd5;color:#9a3412;'; lbl = '🟠 429'; }
  else if (st === 'OVERLOAD') { style = 'background:#ffedd5;color:#c2410c;'; lbl = '🟠 Bận 503'; }
  else if (st === 'NOT_FOUND') { style = 'background:#f1f5f9;color:#64748b;'; lbl = '⚪ Ko mở'; }
  else if (st === 'INVALID') { style = 'background:#fee2e2;color:#991b1b;'; lbl = '❌ Hỏng ' + (c.badge || '403'); }
  return '<button type="button" class="pill" style="' + style + 'border:1px solid #cbd5e1;cursor:pointer;white-space:nowrap;" data-act="admKhShowDiag" data-msg="' + escapeHtml(fullTip) + '" title="' + escapeHtml(fullTip) + '">' + escapeHtml(lbl) + '</button>';
}

function khIsLimit0Key_(k) {
  if (!k || !k.enabled || (k.alive_count || 0) > 0 || !k.probe) return false;
  return Object.keys(k.probe).some(function (m) { return k.probe[m] && k.probe[m].status === 'LIMIT0'; });
}

function khPickPrimaryRowErr_(probe) {
  if (!probe) return '';
  var prio = { LIMIT0: 1, INVALID: 2, RPD: 3, QUOTA_429: 4, RPM: 5, OVERLOAD: 6, NOT_FOUND: 7, ERR: 8 };
  var best = null, bestP = 99;
  Object.keys(probe).forEach(function (m) {
    var c = probe[m];
    if (!c || !c.message || c.status === 'OK') return;
    var p = prio[c.status] || 9;
    if (p < bestP) { bestP = p; best = c; }
  });
  if (!best) return '';
  var vi = best.status === 'LIMIT0' ? '⛔ Khóa HẠN=0 (Google khóa Free Tier Gmail này — không tự hồi)'
    : (best.status === 'INVALID' ? '❌ Key hỏng/bị thu hồi'
    : (best.status === 'RPD' ? '🔴 Hết ngày (tự hồi ~15h chiều mai)'
    : (best.status === 'RPM' ? '🟡 Giới hạn phút (chờ 60s)' : '🟠 Lỗi ' + (best.code || 0))));
  return vi + ' · ' + best.message;
}

function renderKhHealthVerdictHtml_(v) {
  var keys = (v && v.keys) || [];
  var groqLive = 0, groqTot = 0, gemLive = 0, gemTot = 0, lim0Cnt = 0, probedAny = false;
  keys.forEach(function (k) {
    if (!k.enabled) return;
    if (k.probe && Object.keys(k.probe).length) probedAny = true;
    if (khIsLimit0Key_(k)) lim0Cnt++;
    if (k.kind === 'GROQ') { groqTot++; if ((k.alive_count || 0) > 0) groqLive++; }
    else { gemTot++; if ((k.alive_count || 0) > 0) gemLive++; }
  });
  if (!keys.length) return '<div class="neo-card" style="background:#fffbeb;border-color:#d97706;font-size:12.5px;font-weight:800;color:#92400e;">💡 <b>CHƯA CÓ KEY NÀO:</b> Bấm sang mục <b>[⚙️ 2. THÊM / XÓA KEY]</b> dán dàn Gmail + Key 1 lần để App nhớ mãi.</div>';
  if (!probedAny) return '<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;font-size:12.5px;font-weight:800;color:#1e3a8a;">ℹ️ Đã lưu <b>' + gemTot + ' key Gemini</b> &amp; <b>' + groqTot + ' key Groq</b>. Bấm <b>[⚡ KIỂM TRA SIÊU TỐC]</b> để soi gọn toàn bảng!</div>';
  var bg = '#f0fdf4;border-color:#16a34a;color:#14532d;', title = '✅ DÀN KEY ĐANG RẤT KHỎE — SẴN SÀNG CHẠY MƯỢT!';
  var advice = 'Đang có <b>' + gemLive + '/' + gemTot + ' key Gemini sống</b> (chấm viết phạt &amp; OCR mờ) + <b>' + groqLive + '/' + groqTot + ' key Groq sống</b> (ép khuôn JSON &amp; giải thích). Chỉ cần giữ 3–5 key xanh là chạy dư sức!';
  if (gemLive === 0 && groqLive === 0) {
    bg = '#fef2f2;border-color:#dc2626;color:#991b1b;'; title = '🚨 CHƯA CÓ KEY NÀO SẴN SÀNG CHẠY!';
    advice = 'Bấm [🔍 Soi] cạnh 1 Gmail bất kỳ để xem phản hồi gốc từ Google, hoặc bấm [🔄 SOI LẠI KEY VÀNG/LỖI] sau 60 giây.';
  } else if (gemLive === 0) {
    bg = '#fffbeb;border-color:#d97706;color:#92400e;'; title = '⚠️ GROQ KHỎE (' + groqLive + '/' + groqTot + '), TẠM THIẾU GEMINI NHÌN ẢNH!';
    advice = 'Phần chữ/JSON vẫn chạy mượt bằng Groq. Để chấm ảnh viết phạt &amp; OCR ảnh mờ, chờ qua 15h chiều mai hoặc thêm 1–2 Gmail mới.';
  }
  var limBtn = lim0Cnt > 0
    ? '<div style="margin-top:7px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;"><span style="color:#991b1b;font-weight:800;">⛔ Phát hiện <b>' + lim0Cnt + ' Gmail</b> bị Google khóa Free Tier <b>HẠN=0</b> (chờ 1 phút hay 1 ngày cũng không hồi):</span><button type="button" class="btn btn-sm btn-red" data-act="admKhDisableLimit0">🔇 TẮT NHANH ' + lim0Cnt + ' KEY HẠN=0 (SOI NHANH GẤP ĐÔI)</button></div>'
    : '';
  return '<div class="neo-card" style="background:' + bg + 'font-size:12.5px;line-height:1.45;"><div style="font-weight:900;font-size:13.5px;margin-bottom:3px;">' + title + '</div><div style="font-weight:700;">' + advice + '</div>' + limBtn + '</div>';
}

function renderKhNonTechGuideHtml_(isOpen) {
  var hdr = '<div class="neo-card" style="background:#f8fafc;border-color:#475569;padding:8px 12px;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<b style="font-size:12.5px;color:#0f172a;">📖 CẨM NANG NHANH (XẾP HẠNG S+ → D · RPM/RPD/TPM · VÌ SAO Ô VÀNG CHƯA TỰ ĐỔI XANH?)</b>' +
      '<button type="button" class="btn btn-sm btn-dark" data-act="admKhToggleGuide">' + (isOpen ? '▲ THU GỌN' : '▼ XEM GIẢI THÍCH') + '</button></div>';
  if (!isOpen) return hdr + '</div>';
  return hdr +
    '<div style="margin-top:8px;font-size:12px;line-height:1.5;color:#1e293b;">' +
      '<div><b>1. Thang xếp hạng Model từ XỊN NHẤT → DỎM NHẤT:</b> ' +
        khTierBadgeHtml_('S+') + ' 4 Argon / 4 Hydrogen (đỉnh nhất · 20/ngày) → ' +
        khTierBadgeHtml_('S') + ' 4 Helium (rất xịn · 20/ngày) → ' +
        khTierBadgeHtml_('A+') + ' 3.8 / 3.7 Flash → ' +
        khTierBadgeHtml_('A') + ' 3.6 / 3.5 / 3 Flash → ' +
        khTierBadgeHtml_('B') + ' 3.5 / 3.1 Lite (siêu bền · <b>500/ngày</b>) → ' +
        khTierBadgeHtml_('C') + ' 2.5 Lite / Gemma 4 31B (<b>14.4K/ngày</b>) → ' +
        khTierBadgeHtml_('D') + ' Gemma 4 26B (nhẹ nhất · <b>14.4K/ngày</b>).</div>' +
      '<div style="margin-top:5px;"><b>2. Vì sao nghỉ 1 phút mà ô vàng chưa tự xanh?</b> Bảng KHÔNG tự soi ngầm để khỏi đốt lượt miễn phí của thầy. Sau 60 giây thầy bấm nút <b>[🔄 SOI LẠI KEY VÀNG/LỖI]</b> (mất 3 giây). Nếu bấm lại mà vẫn 429 hoặc hiện <b>⛔ HẠN=0</b> tức là Gmail/Project đó đã bị Google khóa Free Tier = 0 (hoặc đang bị App khác như VAM chạy chung) — không hồi sau 1 phút!</div>' +
      '<div style="margin-top:5px;"><b>3. RPM / RPD / TPM:</b> <b>RPM</b> = lượt/phút (chờ 60s tự hồi) · <b>RPD</b> = lượt/ngày (tự bơm lại lúc <b>~15h00 chiều hôm sau</b> giờ VN) · <b>TPM</b> = độ dài chữ/phút.</div>' +
    '</div></div>';
}

function renderKhModelPickerHtml_(v, dis) {
  var all = (v && Array.isArray(v.all_discovered_models)) ? v.all_discovered_models : [];
  if (!all.length) return '';
  var curIds = {};
  ((v && v.models) || []).forEach(function (m) { curIds[m.id] = true; });
  var chips = all.map(function (m) {
    var on = !!curIds[m.id], tc = m.tierCode || 'C';
    var bg = on ? '#0f172a;color:#facc15;' : '#f1f5f9;color:#475569;';
    return '<button type="button" class="btn btn-sm" style="background:' + bg + 'padding:3px 7px;font-size:11px;display:inline-flex;align-items:center;gap:4px;" data-act="admKhToggleModel" data-model="' + escapeHtml(m.id) + '" data-label="' + escapeHtml(m.label || m.id) + '" data-tier="' + escapeHtml(m.tier || '20/ngày') + '"' + dis + '>' +
      (on ? '✓' : '+') + ' ' + khTierBadgeHtml_(tc) + ' <span>' + escapeHtml(m.label || m.id) + ' (' + escapeHtml(m.tier || '') + ')</span></button>';
  }).join('');
  return '<div class="neo-card" style="background:#f8fafc;padding:8px 10px;"><div style="font-size:11.5px;font-weight:900;color:#0f172a;margin-bottom:5px;">🎛️ CHỌN MODEL HIỆN TRONG BẢNG (XẾP TỪ XỊN NHẤT S+ → DỎM NHẤT D · BẤM ĐỂ BẬT/ẨN):</div><div style="display:flex;gap:5px;flex-wrap:wrap;">' + chips + '</div></div>';
}
