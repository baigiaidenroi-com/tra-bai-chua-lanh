// Local editor / bound-Sheet helpers. Never expose credentials in application logs.
function s16AuditIssueCodesUI() {
  var ui = SpreadsheetApp.getUi();
  var gr = ui.prompt('C\u1ea4P M\u00c3 RI\u00caNG', 'Nh\u1eadp kh\u1ed1i: SANDBOX, 6, 7, 8 ho\u1eb7c 9.', ui.ButtonSet.OK_CANCEL);
  if (gr.getSelectedButton() !== ui.Button.OK) return;
  var grade = gr.getResponseText().trim().toUpperCase(); S16Security.assertGrade(grade);
  var sr = ui.prompt('H\u1eccC SINH', 'Nh\u1eadp \u0111\u00fang m\u00e3 h\u1ecdc sinh c\u1ea7n c\u1ea5p/\u0111\u1ed5i m\u00e3. Phi\u00ean c\u0169 s\u1ebd b\u1ecb thu h\u1ed3i.', ui.ButtonSet.OK_CANCEL);
  if (sr.getSelectedButton() !== ui.Button.OK) return;
  var sid = sr.getResponseText().trim().toUpperCase();
  if (CoreHub.isTestBypassId(sid)) throw new Error('T1, T2, T11 d\u00f9ng m\u1eadt kh\u1ea9u Admin; kh\u00f4ng c\u1ea5p m\u00e3 h\u1ecdc sinh.');
  var login = S16Security.randomCode(), pin = S16Security.randomCode();
  CoreHub.withGradeLock(grade, function () {
    var total = CoreHub.auditProperties().totalKB;
    if (total > 440) throw new Error('Script Properties g\u1ea7n \u0111\u1ea7y; c\u1ea7n chuy\u1ec3n kho x\u00e1c th\u1ef1c tr\u01b0\u1edbc.');
    S16Security.setCodes(grade, sid, login, pin);
  });
  ui.alert('M\u00c3 CH\u1ec8 HI\u1ec6N M\u1ed8T L\u1ea6N', 'Kh\u1ed1i: ' + grade + '\nM\u00e3 HS: ' + sid + '\n\nM\u00e3 \u0111\u0103ng nh\u1eadp HS: ' + login + '\nPIN ri\u00eang ph\u1ee5 huynh: ' + pin + '\n\nG\u1eedi ri\u00eang cho \u0111\u00fang ng\u01b0\u1eddi. Kh\u00f4ng \u0111\u01b0a v\u00e0o GitHub, b\u00e1o c\u00e1o l\u1ed7i hay nh\u00f3m l\u1edbp. Kh\u00f4ng th\u1ec3 xem l\u1ea1i m\u00e3; ch\u1ec9 c\u00f3 th\u1ec3 c\u1ea5p m\u1edbi.', ui.ButtonSet.OK);
}
function s16AuditReadinessUI() {
  var p = PropertiesService.getScriptProperties(), grades = S16Security.allowedGrades();
  var fleet = CoreHub.getFleetMap(true), report = [];
  grades.forEach(function (g) {
    var rec = fleet[g]; report.push(g + ': ' + (rec ? rec.status + ' | Sheet: ' + rec.sheetId : 'CH\u01afA C\u00d3 FLEET'));
    if (rec) { var ss = CoreHub.getGradeSS(g); var pending = S16Operations.records(ss, 'AUDIT_REQUEST').filter(function (x) { return x.state !== 'DONE'; }); report.push('Giao d\u1ecbch c\u1ea7n \u0111\u1ed1i so\u00e1t: ' + pending.length); }
  });
  SpreadsheetApp.getUi().alert('KI\u1ec2M TRA C\u1ea4U H\u00ccNH AUDIT', 'Build: ' + S16_META.buildId + '\nAdmin: ' + (CoreHub.hasAdminPassword() ? '\u0110\u00e3 \u0111\u1eb7t' : 'CH\u01afA \u0110\u1eb6T') + '\n' + report.join('\n') + '\n\n\u0110\u00e2y l\u00e0 ki\u1ec3m tra c\u1ea5u h\u00ecnh, KH\u00d4NG ph\u1ea3i ph\u00ea duy\u1ec7t LIVE. Th\u1ea7y ph\u1ea3i x\u00e1c nh\u1eadn c\u00e1c Sheet \u1edf tr\u00ean l\u00e0 b\u1ea3n th\u1eed nghi\u1ec7m c\u00e1ch ly.', SpreadsheetApp.getUi().ButtonSet.OK);
}
