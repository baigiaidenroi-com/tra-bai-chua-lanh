// =========================================================================
// FILE: 08B_AI_Vocab_Tools.gs
// DU AN: TRA BAI CHUA LANH S16 (1 Nao Bo Trung Tam - 4 Kho Du Lieu + Sandbox)
// BUILD ID: BLD-20261214-S16-V8.3 | PHASE 3 / 5
// MO TA: Bo cong cu AI IELTS soan tu vung cho tab VocabBank (8 cot COL_MAP):
//        Buoc 1: Sinh Prompt chuan IELTS (CEFR + Vi du song ngu).
//        Buoc 2: Nap ket qua AI vao VocabBank.
//        Buoc 3: Dua Than chuyen In Dam -> dau nga ~ & Auto gan nhan CEFR.
//        Buoc 4: Quet rac tu ngu khong phu hop trong IELTS_Examples.
// =========================================================================

var AiVocabS16 = (function () {
  var PROFANITY = ['fuck', 'shit', 'bitch', 'asshole', 'bastard', 'damn', 'crap', 'porn', 'suicide', 'kill yourself'];

  function buildPrompt(grade, unitNum) {
    var gSS = CoreHub.getGradeSS(grade), sh = gSS.getSheetByName('VocabBank'), B = COL_MAP.BANK;
    if (!sh || sh.getLastRow() < 2) return { status: 'error', message: 'Tab VocabBank đang trống!' };
    var vals = sh.getDataRange().getValues(), words = [];
    for (var i = 1; i < vals.length; i++) {
      if (String(vals[i][B.UNIT] || '').trim() === String(unitNum) && !String(vals[i][B.EXAMPLES] || '').trim()) {
        words.push((i + 1) + ' | ' + vals[i][B.TYPE] + ' | ' + vals[i][B.VN] + ' | ' + vals[i][B.EN]);
      }
    }
    if (!words.length) return { status: 'error', message: 'Unit ' + unitNum + ' đã có đủ Ví dụ IELTS hoặc không có từ nào!' };
    var prompt = [
      'Ban la chuyen gia IELTS (Band 8.5) soan hoc lieu cho hoc sinh THCS Viet Nam (Global Success).',
      'Hay tra ve dung dinh dang tung dong (KHONG markdown, KHONG giai thich thua):',
      'ROW_INDEX || CEFR_LEVEL (A2/B1/B2/C1) || [Speaking/Writing]: Cau vi du tieng Anh (IN HOA tu khoa). [[Dich nghia tieng Viet.]]',
      'Danh sach tu can soan (Unit ' + unitNum + '):'
    ].concat(words).join('\n');
    return { status: 'ok', count: words.length, prompt: prompt };
  }

  function bumpVocabCache_(grade, gSS) {
    var g = CoreHub.normalizeGrade(grade), cfgSh = gSS.getSheetByName('Config_LichHoc');
    if (cfgSh && cfgSh.getLastRow() > 0) {
      var cv = cfgSh.getDataRange().getValues(), ver = 'V16_' + Date.now(), found = false;
      for (var i = 1; i < cv.length; i++) if (String(cv[i][0] || '').trim() === 'VOCAB_VERSION') { cfgSh.getRange(i + 1, 2).setValue(ver); found = true; break; }
      if (!found) cfgSh.appendRow(['VOCAB_VERSION', ver]);
    }
    try { CacheService.getScriptCache().remove('S16_INIT_' + g); } catch (e) {}
  }

  function importAiResults(grade, rawText) {
    return CoreHub.withGradeLock(grade, function () {
      var gSS = CoreHub.getGradeSS(grade), sh = gSS.getSheetByName('VocabBank'), B = COL_MAP.BANK;
      if (!sh || sh.getLastRow() < 2) return { status: 'error', message: 'Thiếu tab VocabBank!' };
      var lr = sh.getLastRow(), vals = sh.getRange(2, 1, lr - 1, 8).getValues();
      var lines = String(rawText || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean), updated = 0;
      lines.forEach(function (ln) {
        var p = ln.split('||'); if (p.length < 3) return;
        var rowIdx = parseInt(p[0].trim(), 10);
        if (isNaN(rowIdx) || rowIdx < 2 || rowIdx > lr) return;
        var cefr = p[1].trim().toUpperCase(), ex = p.slice(2).join('||').trim();
        if (/^(A1|A2|B1|B2|C1|C2)$/.test(cefr)) vals[rowIdx - 2][B.CEFR] = cefr;
        if (ex) { vals[rowIdx - 2][B.EXAMPLES] = ex; updated++; }
      });
      if (updated > 0) { sh.getRange(2, 1, vals.length, 8).setValues(vals); bumpVocabCache_(grade, gSS); }
      return { status: 'ok', updated: updated, message: 'Đã nạp thành công ' + updated + ' dòng CEFR & Ví dụ IELTS vào VocabBank (đã bump cache)!' };
    }, 15000);
  }

  function magicWandBoldAndCefr(grade) {
    return CoreHub.withGradeLock(grade, function () {
      var gSS = CoreHub.getGradeSS(grade), sh = gSS.getSheetByName('VocabBank'), B = COL_MAP.BANK;
      if (!sh || sh.getLastRow() < 2) return { status: 'error', message: 'VocabBank trống!' };
      var rng = sh.getRange(2, 1, sh.getLastRow() - 1, 8), vals = rng.getValues(), rich = rng.getRichTextValues(), wrapped = 0, cefrSet = 0;
      for (var i = 0; i < vals.length; i++) {
        var rt = rich[i][B.EN];
        if (rt && rt.getRuns) {
          var runs = rt.getRuns(), out = '', changed = false;
          for (var j = 0; j < runs.length; j++) {
            var t = runs[j].getText(), st = runs[j].getTextStyle();
            if (st && st.isBold() && t.trim() && t.indexOf('~') === -1) { out += '~' + t.trim() + '~'; changed = true; }
            else out += t;
          }
          if (changed) { vals[i][B.EN] = out.trim(); wrapped++; }
        }
        if (!String(vals[i][B.CEFR] || '').trim() && vals[i][B.EN]) {
          vals[i][B.CEFR] = String(vals[i][B.EN]).length >= 10 ? 'B2' : 'B1'; cefrSet++;
        }
      }
      if (wrapped > 0 || cefrSet > 0) { rng.setValues(vals); bumpVocabCache_(grade, gSS); }
      return { status: 'ok', wrapped: wrapped, cefrSet: cefrSet, message: 'Đũa Thần hoàn tất: Chuyển ' + wrapped + ' ô in đậm -> ~...~ & gán mặc định ' + cefrSet + ' nhãn CEFR (đã bump cache).' };
    }, 15000);
  }

  function scanProfanity(grade, clearColors) {
    var gSS = CoreHub.getGradeSS(grade), sh = gSS.getSheetByName('VocabBank'), B = COL_MAP.BANK;
    if (!sh || sh.getLastRow() < 2) return { status: 'ok', flagged: 0, message: 'VocabBank trống!' };
    if (clearColors) {
      sh.getRange(2, B.EXAMPLES + 1, sh.getLastRow() - 1, 1).setBackground(null);
      return { status: 'ok', flagged: 0, message: 'Đã dọn sạch màu cảnh báo trên cột IELTS_Examples.' };
    }
    var vals = sh.getDataRange().getValues(), flagged = 0;
    for (var i = 1; i < vals.length; i++) {
      var txt = String(vals[i][B.EXAMPLES] || '').toLowerCase();
      var bad = PROFANITY.some(function (w) { return txt.indexOf(w) > -1; });
      if (bad) { sh.getRange(i + 1, B.EXAMPLES + 1).setBackground('#fecaca'); flagged++; }
    }
    return { status: 'ok', flagged: flagged, message: flagged ? ('Phát hiện ' + flagged + ' ô chứa từ ngữ nhạy cảm (đã tô đỏ)!') : 'Sạch sẽ! 0 phát hiện từ ngữ nhạy cảm.' };
  }

  return { buildPrompt: buildPrompt, importAiResults: importAiResults, magicWandBoldAndCefr: magicWandBoldAndCefr, scanProfanity: scanProfanity };
})();

function openAiVocabToolsModal() {
  var ui = SpreadsheetApp.getUi();
  var r1 = ui.prompt('AI SOẠN TỪ VỰNG IELTS (1/2)', 'Nhập Khối cần soạn (SANDBOX, 6, 7, 8, 9):', ui.ButtonSet.OK_CANCEL);
  if (r1.getSelectedButton() !== ui.Button.OK) return;
  var g = CoreHub.normalizeGrade(r1.getResponseText());
  var r2 = ui.prompt('AI SOẠN TỪ VỰNG KHỐI ' + g + ' (2/2)', 'Nhập số thao tác:\n1 = Lấy Prompt theo Unit\n2 = Đũa Thần (In đậm -> ~ & Auto CEFR)\n3 = Quét rác từ ngữ\n4 = Dọn màu cảnh báo', ui.ButtonSet.OK_CANCEL);
  if (r2.getSelectedButton() !== ui.Button.OK) return;
  var ch = String(r2.getResponseText() || '').trim();
  if (ch === '1') {
    var ru = ui.prompt('CHỌN UNIT', 'Nhập số Unit (VD: 1):', ui.ButtonSet.OK_CANCEL);
    if (ru.getSelectedButton() !== ui.Button.OK) return;
    var res = AiVocabS16.buildPrompt(g, ru.getResponseText());
    if (res.status !== 'ok') { ui.alert(res.message); return; }
    var html = '<html><body style="font-family:Segoe UI,sans-serif;padding:12px;"><textarea id="p" style="width:100%;height:400px;font-family:Consolas,monospace;font-size:12px;">' + res.prompt.replace(/</g, '&lt;') + '</textarea><button onclick="navigator.clipboard.writeText(document.getElementById(\'p\').value);this.innerText=\'DA COPY!\'" style="width:100%;margin-top:8px;padding:10px;font-weight:900;background:#2563eb;color:#fff;border:none;cursor:pointer;">COPY PROMPT (' + res.count + ' TỪ)</button></body></html>';
    ui.showModalDialog(HtmlService.createHtmlOutput(html).setWidth(760).setHeight(500), 'AI Prompt IELTS - Khối ' + g);
  } else if (ch === '2') { ui.alert(AiVocabS16.magicWandBoldAndCefr(g).message); }
  else if (ch === '3') { ui.alert(AiVocabS16.scanProfanity(g, false).message); }
  else if (ch === '4') { ui.alert(AiVocabS16.scanProfanity(g, true).message); }
}
