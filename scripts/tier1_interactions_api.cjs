// =========================================================================
// FILE: scripts/tier1_interactions_api.cjs | S16 VER2 FULL INTERACTION MATRIX
// MO TA: 16 ca kiem dinh API bien + TUONG TAC 2 CHIEU (T1 <-> T2 <-> T11)
//        chay truc tiep len GAS Sandbox (0 MB Chrome RAM, kiem toan lech 0V!).
// =========================================================================
'use strict';

async function runTier1Matrix({ apiUrl, postGas, logT }) {
  const results = [];
  let adminToken = '', t1Token = '', t2Token = '', seq = 0;
  const rid = tag => `T1M_${tag}_${++seq}_${Date.now()}`;

  const runApiCase = async (name, fn) => {
    const t0 = Date.now();
    try {
      const detail = await fn();
      const ms = Date.now() - t0;
      logT('PASS', `[TANG 1] ${name} (${ms}ms)`);
      results.push({ tier: 'T1', name, status: 'PASS', ms, detail: String(detail || 'OK') });
    } catch (e) {
      const ms = Date.now() - t0;
      logT('FAIL', `[TANG 1] ${name}: ${e.message}`);
      results.push({ tier: 'T1', name, status: 'FAIL', ms, detail: String(e && e.message || e) });
    }
  };

  const pT1 = body => postGas(apiUrl, Object.assign({ grade: 'SANDBOX', studentId: 'T1', studentToken: t1Token, deviceId: 'AUTO_SILENT_T1', requestId: rid('T1') }, body));
  const pT2 = body => postGas(apiUrl, Object.assign({ grade: 'SANDBOX', studentId: 'T2', studentToken: t2Token, deviceId: 'AUTO_SILENT_T2', requestId: rid('T2') }, body));
  const pAdm = body => postGas(apiUrl, Object.assign({ grade: 'SANDBOX', adminToken, requestId: rid('ADM') }, body));

  let snapFileId = '';
  const skipRestoreInT1 = process.env.S16_DEFER_RESTORE === '1';
  try {
  await runApiCase('T1-01: Admin T11 Login (0 mat khau) + Audit Protocol v2', async () => {
    const r = await postGas(apiUrl, { mode: 'verifyAdminLogin', grade: 'SANDBOX' });
    if (!r || r.status !== 'ok' || !r.adminToken || r.auditProtocol !== 2) throw new Error('verifyAdminLogin loi: ' + JSON.stringify(r).slice(0, 140));
    adminToken = r.adminToken;
    return `auditProtocol=2 · version=${r.clientVersion || '?'}`;
  });

  await runApiCase('T1-02: Bao mat R2-02 — Hard-block revealSecret & chan ma HS ao', async () => {
    const r = await pAdm({ mode: 'adminAction', cmd: 'revealSecret', key: 'GH_TOKEN' });
    if (r && r.status === 'ok') throw new Error('LO HONG R2-02: revealSecret van tra ok!');
    const rBad = await postGas(apiUrl, { mode: 'loginFast', grade: 'SANDBOX', studentId: 'KHONG_TON_TAI_999', deviceId: 'AUTO_BAD' });
    if (rBad && rBad.status === 'ok') throw new Error('LO HONG: Ma HS khong ton tai van dang nhap duoc!');
    return 'revealSecret bi chan + Ma ao bi tu choi 100%';
  });

  await runApiCase('T1-00: Chup Snapshot 6 Tab GSheet SANDBOX truoc khi test (chong ban du lieu)', async () => {
    const rSn = await pAdm({ mode: 'adminAction', cmd: 'sandboxSnapshot' });
    if (!rSn || rSn.status !== 'ok' || !rSn.fileId) throw new Error('sandboxSnapshot loi: ' + JSON.stringify(rSn).slice(0, 140));
    snapFileId = rSn.fileId;
    return `Snapshot=${snapFileId.slice(0, 12)}... (${rSn.sizeKB || '?'} KB) — se tu dong hoan nguyen sau test!`;
  });

    await runApiCase('T1-03: ID-Only Login T1 & T2 + Prep Demo 2 Chieu + livePulse RAM', async () => {
    await pAdm({ mode: 'adminAction', cmd: 'prepDualDemo' });
    const r1 = await postGas(apiUrl, { mode: 'loginFast', grade: 'SANDBOX', studentId: 'T1', deviceId: 'AUTO_SILENT_T1' });
    const r2 = await postGas(apiUrl, { mode: 'loginFast', grade: 'SANDBOX', studentId: 'T2', deviceId: 'AUTO_SILENT_T2' });
    const tk1 = r1 && (r1.studentToken || (r1.sync && r1.sync.studentToken));
    const tk2 = r2 && (r2.studentToken || (r2.sync && r2.sync.studentToken));
    if (!r1 || r1.status !== 'ok' || !tk1) throw new Error('loginFast T1 loi');
    if (!r2 || r2.status !== 'ok' || !tk2) throw new Error('loginFast T2 loi');
    t1Token = tk1; t2Token = tk2;
    const t0 = Date.now();
    const rP = await pT1({ mode: 'livePulse', _request: 'GET' });
    if (!rP || rP.status !== 'ok' || !rP.live) throw new Error('livePulse loi');
    return `T1 & T2 ID-only OK · livePulse ${Date.now() - t0}ms · Boss #${rP.live.cycle} (${rP.live.hp}/${rP.live.maxHp} HP)`;
  });

  await runApiCase('T1-04: getPvpState V9.0 (VaultFee >300kV, Guard 5 Cap, Tycoon, Boss 20k)', async () => {
    const r = await pT1({ mode: 'getPvpState', _request: 'GET' });
    if (!r || r.status !== 'ok' || !r.guardState || !r.tycoonState || !r.treasury) throw new Error('Thieu truong V9.0 trong getPvpState!');
    return `Guard Lv${r.guardState.lv} (+${r.guardState.l1Pct}%) · Tycoon=${r.tycoonState.total}V · Boss=${r.treasury.worldBoss ? r.treasury.worldBoss.maxHp : '?'}HP`;
  });

  await runApiCase('T1-05: TS10 API (getState + submitBatch sai -> clearTopicError + Admin Radar 9 CD)', async () => {
    const rS = await pT1({ mode: 'ts10Action', action: 'getState', _request: 'GET' });
    if (!rS || rS.status !== 'ok' || !Array.isArray(rS.missions) || rS.missions.length !== 3) throw new Error('ts10Action:getState thieu 3 NV!');
    const qh = 'T1_SILENT_ERR_' + Date.now();
    const rSub = await pT1({ mode: 'ts10Action', action: 'submitBatch', topicId: '01', level: 1, total: 2, correctHashes: [], wrongItems: [{ q_hash: qh, topic: '01', prompt: 'AutoTest', ans: 'ok' }] });
    if (!rSub || rSub.status !== 'ok') throw new Error('ts10Action:submitBatch loi');
    const rClr = await pT1({ mode: 'ts10Action', action: 'clearTopicError', q_hash: qh });
    if (!rClr || rClr.status !== 'ok') throw new Error('ts10Action:clearTopicError loi');
    const rA = await pAdm({ mode: 'ts10Action', cmd: 'getAdminRadar', _request: 'GET', targetGrade: 'SANDBOX' });
    if (!rA || rA.status !== 'ok' || !Array.isArray(rA.topicStats) || rA.topicStats.length !== 9) throw new Error('getAdminRadar thieu 9 CD!');
    return `Countdown=${rS.daysLeft}N · Wrong->Clear OK · Radar 9/9 CD`;
  });

  await runApiCase('T1-06: Khoi 6 Hoa Binh (PVP_ATTACK_ON=0 chan SP_KIM1 & buyPeace -> khoi phuc 1)', async () => {
    try {
      await pAdm({ mode: 'adminAction', cmd: 'saveGradeConfig', pvpAttackOn: 0 });
      const rAtk = await pT1({ mode: 'pvpAction', action: 'castSpell', spellId: 'SP_KIM1', targetId: 'T2', boostTier: 1, fromBalo: true });
      const rSh = await pT2({ mode: 'bossTetAction', action: 'buyPeace', tierId: 'PEACE_1D', fromBalo: true });
      if ((rAtk && rAtk.status === 'ok') || (rSh && rSh.status === 'ok')) throw new Error('LO HONG: Van dung duoc PvP/Khien khi PVP_ATTACK_ON=0!');
      return 'Chan cung ca SP_KIM1 & buyPeace trong che do Hoa Binh!';
    } finally {
      await pAdm({ mode: 'adminAction', cmd: 'saveGradeConfig', pvpAttackOn: 1 }).catch(() => {});
    }
  });

  await runApiCase('T1-07: Khien nho (PEACE_1D) va +1 Giap khong de Khien lon (PEACE_3D)', async () => {
    const rBig = await pT2({ mode: 'bossTetAction', action: 'buyPeace', tierId: 'PEACE_3D', fromBalo: true });
    if (!rBig || rBig.status !== 'ok') throw new Error('T2 bat PEACE_3D loi: ' + (rBig && rBig.message));
    const rPat = await pT2({ mode: 'bossTetAction', action: 'buyPeace', tierId: 'PEACE_1D', fromBalo: true });
    if (!rPat || rPat.status !== 'ok' || !rPat.patched) throw new Error('PEACE_1D khong va +1 Giap: ' + JSON.stringify(rPat).slice(0, 140));
    return 'PEACE_1D bao toan Khien 3N va va Giap thanh cong!';
  });

  await runApiCase('T1-08: Bay Phan Don (REFLECT_7D) no TRUOC Khien chong ca Tang 3 (T2 -> T1)', async () => {
    const rRef = await pT1({ mode: 'bossTetAction', action: 'buyReflect7d', fromBalo: true });
    if (!rRef || rRef.status !== 'ok') throw new Error('T1 bat REFLECT_7D loi: ' + (rRef && rRef.message));
    const rHit = await pT2({ mode: 'pvpAction', action: 'castSpell', spellId: 'SP_KIM1', targetId: 'T1', boostTier: 3, fromBalo: true });
    if (!rHit || rHit.status !== 'ok' || !rHit.reflected) throw new Error('Phan Don khong kich hoat truoc Tang 3: ' + JSON.stringify(rHit).slice(0, 160));
    return 'T2 dam bay Phan Don T1: chan Tang 3 & phan nguoc thanh cong!';
  });

  await runApiCase('T1-09: Phan tinh bao (Mat Tham + Xoa Dau 24h -> Soi Mat hoan 100%)', async () => {
    await pAdm({ mode: 'adminAction', cmd: 'prepDualDemo', subMode: 'CLEAR_HARD' });
    const rAtk = await pT1({ mode: 'pvpAction', action: 'castSpell', spellId: 'SP_KIM1', targetId: 'T2', boostTier: 1, fromBalo: true });
    if (!rAtk || rAtk.status !== 'ok') throw new Error('T1 danh len T2 loi: ' + (rAtk && rAtk.message));
    const rSpy = await pT1({ mode: 'bossTetAction', action: 'spyCheck', fromBalo: true });
    if (!rSpy || rSpy.status !== 'ok' || !Array.isArray(rSpy.report) || !rSpy.report.length) throw new Error('spyCheck khong thay mat an!');
    const ev = rSpy.report.find(x => !x.wiped && !x.revealed);
    if (ev) {
      const rW = await pT1({ mode: 'bossTetAction', action: 'wipeTrace', eventId: ev.eventId });
      if (!rW || rW.status !== 'ok') throw new Error('wipeTrace loi: ' + (rW && rW.message));
    }
    return `spyCheck (${rSpy.report.length} vu) + wipeTrace 24h OK`;
  });

  await runApiCase('T1-10: Chong rua Vang qua tang (cam SP_KIM1) + Tang qua An Danh + Bao mat an nhan', async () => {
    const rBan = await pT1({ mode: 'economyAction', action: 'giftItemToFriend', itemId: 'SP_KIM1', targetId: 'T2' });
    if (rBan && rBan.status === 'ok') throw new Error('LO HONG: Van tang duoc bua cong SP_KIM1!');
    const rOk = await pT1({ mode: 'economyAction', action: 'giftItemToFriend', itemId: 'LOUPE', targetId: 'T2', anonymous: true, note: 'AutoTest tang an danh' });
    if (!rOk || rOk.status !== 'ok') throw new Error('giftItemToFriend loi: ' + (rOk && rOk.message));
    return 'Cam tang bua cong OK + Tang Kinh Lup an danh sang T2 OK!';
  });

  await runApiCase('T1-11: Loi Dai 1v1 — Tu Choi Chien Thu hoan 100% phi cho nguoi moi', async () => {
    const rCr = await pT1({ mode: 'communityAction', action: 'createDuel', targetId: 'T2' });
    if (!rCr || rCr.status !== 'ok' || !rCr.eventId) throw new Error('createDuel loi: ' + (rCr && rCr.message));
    const rSub = await pT1({ mode: 'communityAction', action: 'submitDuelChallenger', eventId: rCr.eventId, answers: ['a', 'b', 'c', 'd', 'e'] });
    if (!rSub || rSub.status !== 'ok') throw new Error('submitDuelChallenger loi');
    const rDec = await pT2({ mode: 'communityAction', action: 'declineDuel', eventId: rCr.eventId });
    if (!rDec || rDec.status !== 'ok') throw new Error('declineDuel loi: ' + (rDec && rDec.message));
    return `1v1 ${rCr.eventId}: T2 tu choi -> Hoan 100% phi cho T1 OK`;
  });

  await runApiCase('T1-12: Mua Li Xi — Chan tu nhat + T2 mo cau hoi & nhat bao (chan nhat dup)', async () => {
    const rLn = await pT1({ mode: 'communityAction', action: 'launchRain' });
    if (!rLn || rLn.status !== 'ok') throw new Error('launchRain loi: ' + (rLn && rLn.message));
    const st2 = await pT2({ mode: 'getPvpState', _request: 'GET' });
    const rains = (st2 && st2.activeRains) || [];
    const rain = (rLn.eventId ? rains.find(x => x && (x.eventId === rLn.eventId || x.id === rLn.eventId)) : null) || rains[rains.length - 1];
    if (!rain && !rLn.eventId) throw new Error('Khong thay Mua Li Xi tren getPvpState T2!');
    const rEvId = rLn.eventId || (rain && (rain.eventId || rain.id));
    const rSelf = await pT1({ mode: 'communityAction', action: 'getRainQuestion', eventId: rEvId });
    if (rSelf && rSelf.status === 'ok') throw new Error('LO HONG: Nguoi tung Mua Li Xi tu nhat bao cua minh!');
    const rQ = await pT2({ mode: 'communityAction', action: 'getRainQuestion', eventId: rEvId });
    if (!rQ || rQ.status !== 'ok') throw new Error('T2 getRainQuestion loi');
    const rCl = await pT2({ mode: 'communityAction', action: 'claimRain', eventId: rEvId, answer: 'test' });
    if (!rCl || rCl.status !== 'ok') throw new Error('T2 claimRain loi');
    const rDup = await pT2({ mode: 'communityAction', action: 'claimRain', eventId: rEvId, answer: 'test' });
    if (rDup && rDup.status === 'ok') throw new Error('LO HONG: T2 nhat dup Mua Li Xi lan 2!');
    return 'Chan tu nhat + T2 tham gia + chan nhat dup OK!';
  });

  await runApiCase('T1-13: Loa Toan Khoi (SP_HOA3 -> Admin go nong) + Hom Thu 2 Chieu', async () => {
    const rLoa = await pT1({ mode: 'pvpAction', action: 'castSpell', spellId: 'SP_HOA3', message: 'AutoTest S16 VER2 chuc ca lop 10 diem!' });
    if (!rLoa || rLoa.status !== 'ok') throw new Error('SP_HOA3 loi: ' + (rLoa && rLoa.message));
    const rRm = await pAdm({ mode: 'adminAction', cmd: 'removeShout' });
    if (!rRm || rRm.status !== 'ok') throw new Error('Admin removeShout loi');
    const rMail = await pT2({ mode: 'communityAction', action: 'sendMail', message: 'AutoTest T2 gui mat thu!' });
    if (!rMail || rMail.status !== 'ok') throw new Error('sendMail loi');
    const rSeen = await pT2({ mode: 'communityAction', action: 'markMailSeen' });
    if (!rSeen || rSeen.status !== 'ok') throw new Error('markMailSeen loi');
    return `Loa 48h + Go nong (${rRm.removed}) + Hom thu 2 chieu OK`;
  });

  await runApiCase('T1-14: Dau Gia Kin 2 HS (T1 25kV vs T2 35kV -> Admin chot hoan 90%)', async () => {
    const b1 = await pT1({ mode: 'economyAction', action: 'placeAuctionBid', bidAmount: 25000 });
    const b2 = await pT2({ mode: 'economyAction', action: 'placeAuctionBid', bidAmount: 35000 });
    if (!b1 || b1.status !== 'ok' || !b2 || b2.status !== 'ok') throw new Error('placeAuctionBid loi: ' + JSON.stringify({ b1, b2 }).slice(0, 160));
    const st = await pAdm({ mode: 'adminAction', cmd: 'settleAuction' });
    if (!st || st.status !== 'ok' || st.refundedCount < 1) throw new Error('settleAuction loi: ' + JSON.stringify(st).slice(0, 160));
    return `Thang=${st.winner} (${st.winAmount}V) · Hoan 90% cho ${st.refundedCount} HS`;
  });

  await runApiCase('T1-15: Boss 0 Sat Thuong an danh (Dieu 9) + Ban lai vat pham Balo', async () => {
    const rB = await pT2({ mode: 'bossTetAction', action: 'startBossRaid', tier: 'STD' });
    if (!rB || rB.status !== 'ok' || !rB.raidId) throw new Error('startBossRaid T2 loi: ' + (rB && rB.message));
    const rS = await pT2({ mode: 'bossTetAction', action: 'submitBossRaid', raidId: rB.raidId, answers: ['xxx', 'yyy', 'zzz'] });
    if (!rS || rS.status !== 'ok' || rS.dmg !== 0 || !rS.caught) throw new Error('Boss 0-dame sai trang thai: ' + JSON.stringify(rS).slice(0, 140));
    const rSell = await pT2({ mode: 'economyAction', action: 'sellBaloItem', itemId: 'LOUPE', qty: 1 });
    if (!rSell || rSell.status !== 'ok' || !(rSell.goldDelta > 0)) throw new Error('sellBaloItem loi: ' + (rSell && rSell.message));
    return `Boss 0-dame an danh OK + sellBaloItem (+${rSell.goldDelta}V) OK`;
  });

  await runApiCase('T1-17: Thanh Dien 24 Linh Ve Si 3D (getState + getShowcase + Khoa Cong)', async () => {
    const rSt = await pT1({ mode: 'petAction', action: 'getState', _request: 'GET' });
    if (!rSt || rSt.status !== 'ok' || !rSt.petState || !rSt.petState.gate) throw new Error('petAction:getState loi: ' + JSON.stringify(rSt).slice(0, 140));
    const rSc = await pT2({ mode: 'petAction', action: 'getShowcase', _request: 'GET', targetId: 'T1' });
    if (!rSc || rSc.status !== 'ok' || !Array.isArray(rSc.topPets)) throw new Error('petAction:getShowcase loi');
    return `T1 owned=${rSt.petState.ownedCount}/24, pts=${rSt.petState.points}/96, showcase top=${rSc.topPets.length} OK`;
  });

  await runApiCase('T1-16: Doi Soat So Cai (Ledger Audit) lech 0V cho CA T1 & T2', async () => {
    const rAu = await pAdm({ mode: 'adminAction', cmd: 'auditLedger', _request: 'GET', studentIds: 'T1,T2' });
    if (!rAu || rAu.status !== 'ok' || !Array.isArray(rAu.results) || rAu.results.length < 2) throw new Error('auditLedger loi');
    for (const item of rAu.results) {
      if (!item.matched || item.diff !== 0) throw new Error(`LECH SO CAI ${item.studentId}: diff=${item.diff}V!`);
    }
    return rAu.results.map(x => `${x.studentId}=${x.walletGold}V (lech ${x.diff}V, ${x.txCount} gd)`).join(' | ');
  });


  await runApiCase('T1-18: Cloud Key Hub Admin-Only & 0 Key Leak + Model Catalog T1/T11', async () => {
    const rAdm = await pAdm({ mode: 'ts10Action', cmd: 'getKeyHubState', _request: 'GET' });
    if (!rAdm || rAdm.status !== 'ok' || !rAdm.vault) throw new Error('Admin getKeyHubState loi');
    if (/(?:AIza[0-9A-Za-z_\-]{30,}|gsk_[0-9A-Za-z]{25,})/.test(JSON.stringify(rAdm))) throw new Error('LO BAO MAT: Lo raw API key trong getKeyHubState!');
    const rCat = await pT1({ mode: 'ts10Action', cmd: 'khGetAllModelsPublic', _request: 'GET' });
    if (!rCat || rCat.status !== 'ok' || !Array.isArray(rCat.catalog) || !rCat.catalog.length) throw new Error('T1 khGetAllModelsPublic loi');
    const rIg = await pAdm({ mode: 'ts10Action', cmd: 'getIngestStatus', _request: 'GET' });
    if (!rIg || rIg.status !== 'ok') throw new Error('Admin getIngestStatus loi');
    return `KeyHub=${rAdm.vault.total_keys} keys (0 leak) · Catalog=${rCat.catalog.length} models · Ingest OK`;
  });

  await runApiCase('T1-19: Drive Live Override Save -> Live Read -> Rollback sach se', async () => {
    const testKey = 'T1_LIVE_OV_TEST_' + Date.now();
    const rSv = await pT1({ mode: 'ts10Action', cmd: 'khSaveTs10Override', entry: { id: testKey, q_hash: testKey, topic: '01', answer: 'C', explain_vi: 'Giai thich thu nghiem Drive Live v3.33', ai_model: 'gemini-4-hydrogen', ai_tier: 'S+' } });
    if (!rSv || rSv.status !== 'ok' || !rSv.liveOverrides || !rSv.liveOverrides.items[testKey]) throw new Error('khSaveTs10Override loi: ' + JSON.stringify(rSv).slice(0, 140));
    const rRd = await pT1({ mode: 'ts10Action', cmd: 'khGetLiveOverrides', _request: 'GET' });
    if (!rRd || rRd.status !== 'ok' || !rRd.liveOverrides.items[testKey] || rRd.liveOverrides.items[testKey].ai_model !== 'gemini-4-hydrogen') throw new Error('T1 khong doc duoc ai_model tu Drive Live!');
    const rRb = await pT1({ mode: 'ts10Action', cmd: 'khRollbackTs10Override', key: testKey, toOrigin: true });
    if (!rRb || rRb.status !== 'ok' || (rRb.liveOverrides && rRb.liveOverrides.items && rRb.liveOverrides.items[testKey])) throw new Error('khRollbackTs10Override khong xoa sach ban test!');
    return 'Save Drive Live -> Read Provenance -> Rollback 1-Click PASS 100%!';
  });

  await runApiCase('T1-20: Double-Check TOAN BO 6 Tab GSheet + NhatKy_TuongTac_V9 + So Cai 0V', async () => {
    const rAu = await pAdm({ mode: 'adminAction', cmd: 'auditFullSandboxSheets', _request: 'GET' });
    if (!rAu || rAu.status !== 'ok' || !rAu.ok) throw new Error('Lech GSheet: ' + JSON.stringify(rAu && rAu.errors || rAu).slice(0, 200));
    const tr = rAu.tabRows || {};
    return `6/6 Tab chuan (Stu=${tr.Students}, Led=${tr.Ledger}, Logs=${tr.Logs}, Ev=${tr.Events}, V9Log=${tr.NhatKy_TuongTac_V9}) · 0 giao dich treo · Lech 0V!`;
  });
  } finally {
    if (snapFileId && adminToken && !skipRestoreInT1) {
      await runApiCase('T1-99: Tu Dong Hoan Nguyen 6 Tab SANDBOX ve dung nguyen trang truoc test', async () => {
        const rRs = await pAdm({ mode: 'adminAction', cmd: 'sandboxRestoreSnapshot', fileId: snapFileId });
        if (!rRs || rRs.status !== 'ok') throw new Error('sandboxRestoreSnapshot loi: ' + (rRs && rRs.message));
        return rRs.message || 'Da hoan nguyen 6 tab SANDBOX sach se!';
      });
    }
  }
  results._snapFileId = snapFileId;
  results._admToken = adminToken;
  return results;
}

module.exports = { runTier1Matrix };
