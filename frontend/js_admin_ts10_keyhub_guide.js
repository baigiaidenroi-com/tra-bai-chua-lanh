// =========================================================================
// FILE: js_admin_ts10_keyhub_guide.js | S16 v3.28 — CAM NANG & DICH LOI AI
// MO TA: Bien toan bo thuat ngu ky thuat (RPM, RPD, TPM, 200, 429, 404, 403)
//        thanh ngon ngu tieng Viet doi thuong cho giao vien khong chuyen IT:
//        1. The "Suc Khoe Tong Quat" (den xanh/vang/do + so key san sang ngay).
//        2. Nhan trang thai de hieu + Dich loi goc thanh hanh dong cu the.
//        3. Cam nang thuat ngu & ky vong thu gon/mo rong ngay trong Tab 7.5.
// =========================================================================

function khKindLabel_(kind) {
  if (kind === 'GROQ') return 'GROQ · gsk_ (Chữ/JSON)';
  if (kind === 'AQ_VERTEX') return 'GEMINI AQ · VERTEX/STUDIO';
  if (kind === 'AIZA_STUDIO') return 'GEMINI AIza · STUDIO';
  return 'KHÁC';
}

function khExplainStatusVi_(st, code, rawMsg) {
  if (st === 'OK') return 'Sẵn sàng chạy ngay! Key và model này đang hoạt động bình thường.';
  if (st === 'RPM') return 'Đang nghỉ 1 phút (RPM = vượt số lượt/phút). Không phải lỗi hỏng — chờ 60 giây hệ thống tự chạy lại.';
  if (st === 'RPD') return 'Đã dùng hết suất miễn phí hôm nay (RPD = số lượt/ngày). Không cần tạo key mới cùng Gmail — Google tự cấp lại lúc ~15h00 chiều mai (giờ VN); app tự chuyển sang key khác.';
  if (st === 'LIMIT0') return 'Tài khoản Gmail này bị Google khóa Free Tier = 0 trên model này (tạo key mới trên cùng Gmail vẫn bằng 0). Nên dùng model khác đang xanh hoặc dùng Gmail mới.';
  if (st === 'QUOTA_429') return 'Google đang báo giới hạn 429 (chưa ghi rõ phút hay ngày). Hãy bấm nút [🔍 Soi] cạnh Gmail để xem nguyên văn, hoặc chờ 1–2 phút thử lại.';
  if (st === 'OVERLOAD') return 'Máy chủ Google/Groq đang quá tải tạm thời (HTTP ' + (code || 503) + '). Key KHÔNG hỏng — vài phút sau tự hết.';
  if (st === 'NOT_FOUND') return 'Gói miễn phí của key này không mở model này (HTTP 404). Bình thường, KHÔNG phải key chết — app sẽ tự bỏ qua và dùng các cột màu xanh.';
  if (st === 'INVALID') return 'Key bị sai chuỗi, bị thu hồi hoặc khóa quyền (HTTP ' + (code || 403) + '). Nên vào Google AI Studio tạo key mới thay thế hoặc bấm Xóa.';
  return 'Lỗi kết nối tạm thời (HTTP ' + (code || 0) + '). Bấm [↻ Soi] ở đầu cột để thử lại. ' + (rawMsg ? '' : '');
}

function khBadgeHtml_(c) {
  if (!c || !c.status) return '<span class="pill" style="background:#f1f5f9;color:#64748b;">Chưa kiểm</span>';
  var st = c.status;
  var viNote = khExplainStatusVi_(st, c.code, c.message);
  var techLine = '[' + (c.gateway || 'API') + ' · ' + (c.model || '') + (c.code ? (' · HTTP ' + c.code) : '') + (c.ms ? (' · ' + c.ms + 'ms') : '') + '] ' + (c.message || 'OK');
  var fullTip = viNote + ' || Gốc máy chủ: ' + techLine;
  var style = 'background:#f1f5f9;color:#475569;', lbl = '❌ Lỗi (' + (c.badge || st) + ')';
  if (st === 'OK') { style = 'background:#dcfce7;color:#15803d;'; lbl = '🟢 Sẵn sàng'; }
  else if (st === 'RPM') { style = 'background:#fef9c3;color:#a16207;'; lbl = '🟡 Nghỉ 1 phút'; }
  else if (st === 'LIMIT0') { style = 'background:#fecaca;color:#7f1d1d;'; lbl = '⛔ HẠN=0'; }
  else if (st === 'RPD') { style = 'background:#fee2e2;color:#b91c1c;'; lbl = '🔴 Hết ngày'; }
  else if (st === 'QUOTA_429') { style = 'background:#ffedd5;color:#9a3412;'; lbl = '🟠 429 Tạm chặn'; }
  else if (st === 'OVERLOAD') { style = 'background:#ffedd5;color:#c2410c;'; lbl = '🟠 Server bận'; }
  else if (st === 'NOT_FOUND') { style = 'background:#f1f5f9;color:#64748b;'; lbl = '⚪ Ko có model'; }
  else if (st === 'INVALID') { style = 'background:#fee2e2;color:#991b1b;'; lbl = '❌ Key hỏng (' + (c.badge || '403') + ')'; }
  return '<button type="button" class="pill" style="' + style + 'border:1px solid #cbd5e1;cursor:pointer;white-space:nowrap;" data-act="admKhShowDiag" data-msg="' + escapeHtml(fullTip) + '" title="' + escapeHtml(fullTip) + '">' + escapeHtml(lbl) + '</button>';
}

function renderKhHealthVerdictHtml_(v) {
  var keys = (v && v.keys) || [];
  var groqLive = 0, groqTot = 0, gemLive = 0, gemTot = 0, probedAny = false;
  keys.forEach(function (k) {
    if (!k.enabled) return;
    if (k.probe && Object.keys(k.probe).length) probedAny = true;
    if (k.kind === 'GROQ') {
      groqTot++;
      if ((k.alive_count || 0) > 0) groqLive++;
    } else {
      gemTot++;
      if ((k.alive_count || 0) > 0) gemLive++;
    }
  });
  if (!keys.length) {
    return '<div class="neo-card" style="background:#fffbeb;border-color:#d97706;font-size:12.5px;font-weight:800;color:#92400e;">💡 <b>CHƯA CÓ KEY NÀO:</b> Bấm sang mục <b>[⚙️ 2. QUẢN LÝ &amp; DÁN KEY]</b> dán dàn Gmail + Key 1 lần duy nhất để App nhớ mãi.</div>';
  }
  if (!probedAny) {
    return '<div class="neo-card" style="background:#eff6ff;border-color:#2563eb;font-size:12.5px;font-weight:800;color:#1e3a8a;">ℹ️ Đã lưu sẵn <b>' + gemTot + ' key Gemini</b> &amp; <b>' + groqTot + ' key Groq</b>. Bấm nút <b>[⚡ KIỂM TRA TẤT CẢ KEY]</b> ở góc trên để xem key nào đang sẵn sàng chạy ngay!</div>';
  }
  var bg = '#f0fdf4;border-color:#16a34a;color:#14532d;', title = '✅ DÀN KEY ĐANG RẤT KHỎE — SẴN SÀNG CHẠY MƯỢT!';
  var advice = 'App sẽ tự xoay vòng giữa <b>' + gemLive + ' key Gemini sống</b> (chấm viết phạt &amp; OCR ảnh mờ) và <b>' + groqLive + ' key Groq sống</b> (ép khuôn JSON &amp; giải thích, tiết kiệm 70–100% lượt Gemini). Thầy cứ yên tâm sử dụng, KHÔNG cần để ý các ô xám/vàng!';
  if (gemLive === 0 && groqLive === 0) {
    bg = '#fef2f2;border-color:#dc2626;color:#991b1b;';
    title = '🚨 HIỆN CHƯA CÓ KEY NÀO SẴN SÀNG CHẠY!';
    advice = 'Bấm nút [🔍 Soi] cạnh 1 Gmail bất kỳ để xem nguyên nhân gốc, hoặc chờ 1 phút (nếu bị RPM) / thêm Gmail mới (nếu hết suất ngày).';
  } else if (gemLive === 0) {
    bg = '#fffbeb;border-color:#d97706;color:#92400e;';
    title = '⚠️ GROQ ĐANG KHỎE (' + groqLive + '/' + groqTot + '), NHƯNG TẠM THIẾU GEMINI NHÌN ẢNH!';
    advice = 'Các tác vụ xử lý chữ/JSON vẫn chạy mượt bằng Groq. Để chấm ảnh viết phạt &amp; quét ảnh đề mờ, hãy chờ qua 15h chiều mai hoặc thêm 1–2 Gmail Gemini mới.';
  } else if (groqLive === 0 && groqTot > 0) {
    bg = '#eff6ff;border-color:#2563eb;color:#1e3a8a;';
    title = '✅ GEMINI ĐANG KHỎE (' + gemLive + '/' + gemTot + '), GROQ TẠM BẬN!';
    advice = 'App vẫn chạy bình thường bằng dàn Gemini sống; khi Groq hồi sẽ tự động gánh lại phần chữ.';
  }
  return '<div class="neo-card" style="background:' + bg + 'font-size:12.5px;line-height:1.45;">' +
    '<div style="font-weight:900;font-size:13.5px;margin-bottom:4px;">' + title + '</div>' +
    '<div style="font-weight:700;">' + advice + '</div></div>';
}

function renderKhNonTechGuideHtml_(isOpen) {
  var hdr = '<div class="neo-card" style="background:#f8fafc;border-color:#475569;padding:9px 12px;">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
      '<b style="font-size:12.5px;color:#0f172a;">📖 CẨM NANG NHANH CHO NGƯỜI KHÔNG CHUYÊN IT (RPM · RPD · TPM · MÀU TRẠNG THÁI LÀ GÌ?)</b>' +
      '<button type="button" class="btn btn-sm btn-dark" data-act="admKhToggleGuide">' + (isOpen ? '▲ THU GỌN' : '▼ XEM GIẢI THÍCH DỄ HIỂU') + '</button>' +
    '</div>';
  if (!isOpen) return hdr + '</div>';
  return hdr +
    '<div style="margin-top:8px;font-size:12px;line-height:1.5;color:#1e293b;">' +
      '<div style="font-weight:900;color:#1e3a8a;margin-bottom:4px;">1. Ba chỉ số giới hạn miễn phí của Google AI Studio:</div>' +
      '<div>• <b>RPM (Lượt / Phút):</b> Số lần tối đa 1 Gmail được hỏi AI trong <b>1 phút</b> (vd: 5 hoặc 15 lần/phút). Vượt quá chỉ cần nghỉ <b>60 giây</b> là tự chạy lại.</div>' +
      '<div>• <b>RPD (Lượt / Ngày):</b> Tổng số lần tối đa 1 Gmail được hỏi AI trong <b>1 ngày</b> (vd: <i>3.5-Lite / 3.1-Lite</i> được <b>500 lần/ngày</b>; <i>Gemma 4</i> được <b>14.400 lần/ngày</b>; <i>3-Flash</i> chỉ <b>20 lần/ngày</b>). Dùng hết thì <b>~15h00 chiều hôm sau (giờ VN)</b> Google tự bơm đầy lại.</div>' +
      '<div>• <b>TPM (Độ dài chữ / Phút):</b> Lượng chữ tối đa gửi đi trong 1 phút (250K tương đương ~150 trang sách/phút — rất rộng, hiếm khi đụng).</div>' +
      '<div style="font-weight:900;color:#1e3a8a;margin:8px 0 4px;">2. Nhìn màu trên bảng — Thầy cần làm gì?</div>' +
      '<div>• <b>🟢 Sẵn sàng:</b> Chạy ngon lành. Chỉ cần cả bảng có từ <b>3–5 key xanh</b> là dạy học &amp; OCR dư sức.</div>' +
      '<div>• <b>🟡 Nghỉ 1 phút (RPM):</b> Hỏi hơi dồn trong 1 phút — <b>không làm gì cả</b>, 1 phút sau tự xanh lại.</div>' +
      '<div>• <b>🔴 Hết ngày (RPD):</b> Gmail này đã dùng hết suất hôm nay — <b>không cần tạo key mới cùng Gmail</b> (vì Google tính chung theo Gmail), để mai tự hồi.</div>' +
      '<div>• <b>⛔ HẠN=0:</b> Google khóa suất miễn phí của model đó trên Gmail này — bỏ qua hoặc dùng Gmail khác.</div>' +
      '<div>• <b>🟠 Server bận (503) / ⚪ Ko có model (404):</b> Không phải key hỏng! App tự động bỏ qua ô này và chọn ô màu xanh để chạy.</div>' +
      '<div>• <b>❌ Key hỏng (401/403):</b> Chỉ duy nhất loại này mới cần bấm <b>Xóa</b> hoặc tạo lại key mới.</div>' +
    '</div></div>';
}

function renderKhModelPickerHtml_(v, dis) {
  var all = (v && Array.isArray(v.all_discovered_models)) ? v.all_discovered_models : [];
  if (!all.length) return '';
  var curIds = {};
  ((v && v.models) || []).forEach(function (m) { curIds[m.id] = true; });
  var chips = all.map(function (m) {
    var on = !!curIds[m.id];
    var bg = on ? '#0f172a;color:#facc15;' : '#f1f5f9;color:#475569;';
    return '<button type="button" class="btn btn-sm" style="background:' + bg + 'padding:3px 8px;font-size:11px;" data-act="admKhToggleModel" data-model="' + escapeHtml(m.id) + '" data-label="' + escapeHtml(m.label || m.id) + '" data-tier="' + escapeHtml(m.tier || '20/ngày') + '"' + dis + '>' + (on ? '✓ ' : '+ ') + escapeHtml(m.label || m.id) + ' (' + escapeHtml(m.tier || '') + ')</button>';
  }).join('');
  return '<div class="neo-card" style="background:#f8fafc;padding:8px 10px;"><div style="font-size:11.5px;font-weight:900;color:#0f172a;margin-bottom:5px;">🎛️ CHỌN MODEL HIỆN TRONG BẢNG (TỰ ĐỘNG LẤY TỪ GOOGLE · BẤM ĐỂ BẬT/ẨN CỘT):</div><div style="display:flex;gap:5px;flex-wrap:wrap;">' + chips + '</div></div>';
}
