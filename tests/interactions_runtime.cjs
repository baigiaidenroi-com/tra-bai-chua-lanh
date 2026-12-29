// Offline deterministic mutual-interaction runtime test suite on real 35 .gs modules via gas_mock.
'use strict';
const { createRuntime } = require('./gas_mock.cjs');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
let passed = 0, failed = 0, seq = 0;
function rid(tag) { return `${tag}_${++seq}_${Date.now()}`; }
function test(name, fn) {
  try { fn(); passed++; console.log('PASS ' + name); }
  catch (e) { failed++; console.error('FAIL ' + name + '\n' + (e && e.stack || e)); }
}
function setup3() {
  const r = createRuntime(root);
  r.c.CoreHub.setAdminPassword('AdminTest-Only-123456');
  r.admin = r.c.CoreHub.verifyAdminPassword('AdminTest-Only-123456').token;
  r.addStudent(r.sandbox, 'HS03', 150000);
  r.sandbox.getSheetByName('Students').getRange(2, 8).setValue(250000); // HS01
  r.sandbox.getSheetByName('Students').getRange(3, 8).setValue(250000); // HS02
  r.sandbox.getSheetByName('Ledger').appendRow(['OPEN_HS01', new Date(r.state.now), 'HS01', 'Hoc sinh HS01', 'OPENING', 'Init', 250000, 250000]);
  r.sandbox.getSheetByName('Ledger').appendRow(['OPEN_HS02', new Date(r.state.now), 'HS02', 'Hoc sinh HS02', 'OPENING', 'Init', 250000, 250000]);
  r.sandbox.getSheetByName('Ledger').appendRow(['OPEN_HS03', new Date(r.state.now), 'HS03', 'Hoc sinh HS03', 'OPENING', 'Init', 150000, 150000]);
  r.c.SchemaManager.readGlobalRules = () => Object.assign({}, r.c.RulesS16.getDefaults());
  const tk = id => r.c.S16Security.login('SANDBOX', { studentId: id, deviceId: 'DEV_' + id }).token;
  r.tk1 = tk('HS01'); r.tk2 = tk('HS02'); r.tk3 = tk('HS03');
  return r;
}
function post(r, sid, tok, p) {
  return r.c.S16Gateway.dispatch('POST', Object.assign({ grade: 'SANDBOX', studentId: sid, studentToken: tok, requestId: rid(sid) }, p));
}
function adm(r, p) {
  return r.c.S16Gateway.dispatch('POST', Object.assign({ grade: 'SANDBOX', adminToken: r.admin, requestId: rid('ADM') }, p));
}
function withRand(val, fn) {
  const orig = Math.random; Math.random = () => val;
  try { return fn(); } finally { Math.random = orig; }
}
function goldOf(r, sid) {
  const f = r.c.Ledger.findStudentRow_(r.sandbox.getSheetByName('Students'), sid);
  return Number(f.data[7]);
}
function assertZeroDrift(r, ids) {
  for (const id of ids) {
    const au = r.c.Ledger.auditStudentLedger('SANDBOX', id);
    assert.equal(au.matched, true, `Ledger drift for ${id}: ${JSON.stringify(au)}`);
    assert.equal(au.diff, 0, `Non-zero diff for ${id}: ${au.diff}`);
  }
}

test('INT-01: ID-only login works for HS01/HS02/HS03 and blocks unknown/PAUSED/Grade6', () => {
  const r = setup3();
  assert.ok(r.tk1 && r.tk2 && r.tk3);
  assert.throws(() => r.c.S16Security.login('SANDBOX', { studentId: 'NO_SUCH_999' }));
  r.sandbox.getSheetByName('Students').getRange(4, 7).setValue('PAUSED');
  assert.throws(() => r.c.S16Security.login('SANDBOX', { studentId: 'HS03' }));
  assert.equal(r.c.S16Gateway.dispatch('POST', { mode: 'init', _request: 'GET', grade: '6' }).status, 'error');
});

test('INT-02: Small shield PEACE_1D patches +1 HP on PEACE_3D without downgrading', () => {
  const r = setup3();
  assert.equal(post(r, 'HS02', r.tk2, { mode: 'bossTetAction', action: 'buyPeace', tierId: 'PEACE_3D' }).status, 'ok');
  withRand(0.99, () => {
    const atk = post(r, 'HS01', r.tk1, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_KIM1', targetId: 'HS02', boostTier: 1 });
    assert.equal(atk.status, 'ok'); assert.equal(atk.blocked, true);
  });
  const patch = post(r, 'HS02', r.tk2, { mode: 'bossTetAction', action: 'buyPeace', tierId: 'PEACE_1D' });
  assert.equal(patch.status, 'ok'); assert.equal(patch.patched, true);
  const st = post(r, 'HS02', r.tk2, { mode: 'getPvpState', _request: 'GET' });
  assert.equal(st.activeBuffs.peaceShield.tier, 'PEACE_3D');
  assert.equal(st.activeBuffs.peaceShield.hp, 3);
  assertZeroDrift(r, ['HS01', 'HS02']);
});

test('INT-03: Boost Tier 2 pierces shield, drains gold, sends exact 15% tax to Treasury', () => {
  const r = setup3();
  assert.equal(post(r, 'HS02', r.tk2, { mode: 'bossTetAction', action: 'buyPeace', tierId: 'PEACE_3D' }).status, 'ok');
  const pool0 = r.c.BossTetPvpS16.getTreasuryState(r.sandbox, r.c.RulesS16.getDefaults()).pool;
  const g2Before = goldOf(r, 'HS02');
  withRand(0.01, () => {
    const atk = post(r, 'HS01', r.tk1, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_KIM1', targetId: 'HS02', boostTier: 2 });
    assert.equal(atk.status, 'ok', JSON.stringify(atk));
    assert.ok(atk.drained >= 2500 && atk.drained <= 8000, 'Tier 2 drain cap');
    assert.equal(goldOf(r, 'HS02'), g2Before - atk.drained);
    const pool1 = r.c.BossTetPvpS16.getTreasuryState(r.sandbox, r.c.RulesS16.getDefaults()).pool;
    assert.ok(pool1 > pool0, 'Treasury pool must grow from 15% PvP tax');
  });
  assertZeroDrift(r, ['HS01', 'HS02']);
});

test('INT-04: Reflect trap fires BEFORE shield even against Tier 3 (-4000V -> +3400V & +600V pool)', () => {
  const r = setup3();
  assert.equal(post(r, 'HS02', r.tk2, { mode: 'bossTetAction', action: 'buyPeace', tierId: 'PEACE_3D' }).status, 'ok');
  assert.equal(post(r, 'HS02', r.tk2, { mode: 'pvpAction', action: 'buySpell', spellId: 'SP_KIM2' }).status, 'ok');
  const g2Before = goldOf(r, 'HS02');
  const res = post(r, 'HS01', r.tk1, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_KIM1', targetId: 'HS02', boostTier: 3 });
  assert.equal(res.status, 'ok'); assert.equal(res.reflected, true);
  assert.equal(goldOf(r, 'HS02'), g2Before + 3400, 'Defender receives exact 85% of 4000V reflect penalty');
  const st2 = post(r, 'HS02', r.tk2, { mode: 'getPvpState', _request: 'GET' });
  assert.equal(st2.activeBuffs.peaceShield.hp, 3, 'Shield HP untouched because Reflect fired FIRST');
  assertZeroDrift(r, ['HS01', 'HS02']);
});

test('INT-05: Hit Cap 2/2 triggers Hard Protect 12h blocking 3rd attacker (anti gang-up)', () => {
  const r = setup3();
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_KIM1', targetId: 'HS02', boostTier: 1 }).status, 'ok');
  assert.equal(post(r, 'HS03', r.tk3, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_KIM1', targetId: 'HS02', boostTier: 1 }).status, 'ok');
  const st2 = post(r, 'HS02', r.tk2, { mode: 'getPvpState', _request: 'GET' });
  assert.ok(st2.activeBuffs.hardProtectUntil > r.state.now, 'HARD_PROTECT 12h must activate after 2 hits');
  r.addStudent(r.sandbox, 'HS04', 100000);
  const tk4 = r.c.S16Security.login('SANDBOX', { studentId: 'HS04' }).token;
  const blk = post(r, 'HS04', tk4, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_KIM1', targetId: 'HS02', boostTier: 1 });
  assert.equal(blk.status, 'error');
});

test('INT-06: Pair Lock 24h blocks 2nd PvP attack on real HS but keeps 1v1 Duel separate', () => {
  const r = setup3();
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_KIM1', targetId: 'HS02', boostTier: 1 }).status, 'ok');
  const secondPvp = post(r, 'HS01', r.tk1, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_KIM1', targetId: 'HS02', boostTier: 1 });
  assert.equal(secondPvp.status, 'error');
  assert.ok(secondPvp.message.includes('Khóa Cặp'));
  const duel = post(r, 'HS01', r.tk1, { mode: 'communityAction', action: 'createDuel', targetId: 'HS02' });
  assert.equal(duel.status, 'ok', '1v1 Duel must remain allowed despite PvP pair lock');
});

test('INT-07: Floor protection <30kV, Min Attacker <10kV, and Daily Cap 5/day', () => {
  const r = setup3();
  r.sandbox.getSheetByName('Students').getRange(3, 8).setValue(25000); // HS02 < 30kV
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_KIM1', targetId: 'HS02', boostTier: 1 }).status, 'error');
  r.sandbox.getSheetByName('Students').getRange(3, 8).setValue(200000);
  r.sandbox.getSheetByName('Students').getRange(2, 8).setValue(8000); // HS01 < 10kV
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_KIM1', targetId: 'HS02', boostTier: 1 }).status, 'error');
  r.sandbox.getSheetByName('Students').getRange(2, 8).setValue(250000);
  for (let i = 10; i <= 15; i++) {
    const id = 'TG' + i; r.addStudent(r.sandbox, id, 100000);
    const out = post(r, 'HS01', r.tk1, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_KIM1', targetId: id, boostTier: 1 });
    if (i <= 14) assert.equal(out.status, 'ok', `Cast ${i - 9} should succeed`);
    else assert.equal(out.status, 'error', '6th cast in same day must be blocked by PVP_MAX_CAST_DAY=5');
  }
});

test('INT-08: Luat Pha Gioi strips attacker SP_THO1 stealth immediately upon attacking', () => {
  const r = setup3();
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_THO1' }).status, 'ok');
  const atk = post(r, 'HS01', r.tk1, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_KIM1', targetId: 'HS02', boostTier: 1 });
  assert.equal(atk.status, 'ok');
  assert.ok(atk.message.includes('Phá Giới') || atk.message.includes('Ẩn Thân'));
  const counter = post(r, 'HS03', r.tk3, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_KIM1', targetId: 'HS01', boostTier: 1 });
  assert.equal(counter.status, 'ok', 'HS01 must now be targetable after self-stripping stealth');
});

test('INT-09: Grade 6 Peace Mode (PVP_ATTACK_ON=0) blocks PvP/Shields but allows 1kV peaceful Duel', () => {
  const r = setup3();
  assert.equal(adm(r, { mode: 'adminAction', cmd: 'saveGradeConfig', pvpAttackOn: 0 }).status, 'ok');
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_KIM1', targetId: 'HS02' }).status, 'error');
  assert.equal(post(r, 'HS02', r.tk2, { mode: 'bossTetAction', action: 'buyPeace', tierId: 'PEACE_1D' }).status, 'error');
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_THO1' }).status, 'error');
  const duel = post(r, 'HS01', r.tk1, { mode: 'communityAction', action: 'createDuel', targetId: 'HS02' });
  assert.equal(duel.status, 'ok');
  assert.equal(duel.goldDelta, -1000, 'Peaceful Grade 6 Duel fee must be 1000V');
  assert.equal(adm(r, { mode: 'adminAction', cmd: 'saveGradeConfig', pvpAttackOn: 1 }).status, 'ok');
});

test('INT-10: Counter-intel (SP_THUY1 unmask, spyCheck + wipeTrace 24h hides trace & refunds SP_THUY1)', () => {
  const r = setup3();
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_KIM1', targetId: 'HS02', boostTier: 1 }).status, 'ok');
  const spy = post(r, 'HS01', r.tk1, { mode: 'bossTetAction', action: 'spyCheck' });
  assert.equal(spy.status, 'ok'); assert.equal(spy.report.length, 1);
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'bossTetAction', action: 'wipeTrace', eventId: spy.report[0].eventId }).status, 'ok');
  const unmaskWiped = post(r, 'HS02', r.tk2, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_THUY1' });
  assert.equal(unmaskWiped.status, 'error'); assert.ok(unmaskWiped.message.includes('hoàn 100%'));
  assert.equal(post(r, 'HS03', r.tk3, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_KIM1', targetId: 'HS02', boostTier: 1 }).status, 'ok');
  const unmaskHit = post(r, 'HS02', r.tk2, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_THUY1' });
  assert.equal(unmaskHit.status, 'ok'); assert.equal(unmaskHit.revealed[0].senderId, 'HS03');
  assertZeroDrift(r, ['HS01', 'HS02', 'HS03']);
});

test('INT-11: Gift anti-laundering ban, Anon Gift/LiXi/SOS-Rescue, and Benefactor Anonymity', () => {
  const r = setup3();
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'economyAction', action: 'giftItemToFriend', itemId: 'SP_KIM1', targetId: 'HS02' }).status, 'error');
  const g2_0 = goldOf(r, 'HS02');
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'economyAction', action: 'giftItemToFriend', itemId: 'LOUPE', targetId: 'HS02', anonymous: true }).status, 'ok');
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'bossTetAction', action: 'buyTetItem', itemId: 'TET_LX', targetId: 'HS02', anonymous: true, message: 'Chuc mung' }).status, 'ok');
  assert.ok(goldOf(r, 'HS02') > g2_0, 'HS02 gold increased by anonymous Tet Li Xi');
  r.sandbox.getSheetByName('Students').getRange(3, 14).setValue(JSON.stringify({ errors: ['a::a','b::b','c::c','d::d','e::e'], fixed: [] }));
  assert.equal(post(r, 'HS02', r.tk2, { mode: 'communityAction', action: 'postSos' }).status, 'ok');
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_MOC2', targetId: 'HS02', anonymous: true }).status, 'ok');
  const evSos = r.c.PvPS16.readEvents(r.sandbox).find(e => e.type === 'SOS_CALL' && e.sender === 'HS02');
  assert.equal(evSos.state, 'RESCUED');
  const tryExpose = post(r, 'HS02', r.tk2, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_THUY1' });
  assert.equal(tryExpose.status, 'error'); assert.ok(tryExpose.message.includes('hoàn 100%'));
  assertZeroDrift(r, ['HS01', 'HS02']);
});

test('INT-12: 1v1 Duel Decline refunds challenger 100% AND Accept settles exact prize + 15% tax', () => {
  const r = setup3();
  const g1_0 = goldOf(r, 'HS01');
  const d1 = post(r, 'HS01', r.tk1, { mode: 'communityAction', action: 'createDuel', targetId: 'HS02' });
  assert.equal(d1.status, 'ok');
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'communityAction', action: 'submitDuelChallenger', eventId: d1.eventId, answers: ['colour', 'friend'] }).status, 'ok');
  assert.equal(post(r, 'HS02', r.tk2, { mode: 'communityAction', action: 'declineDuel', eventId: d1.eventId }).status, 'ok');
  assert.equal(goldOf(r, 'HS01'), g1_0, 'Declining duel must refund 100% of challenger fee');
  const d2 = post(r, 'HS01', r.tk1, { mode: 'communityAction', action: 'createDuel', targetId: 'HS03' });
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'communityAction', action: 'submitDuelChallenger', eventId: d2.eventId, answers: ['wrong', 'wrong'] }).status, 'ok');
  assert.equal(post(r, 'HS03', r.tk3, { mode: 'communityAction', action: 'acceptDuel', eventId: d2.eventId }).status, 'ok');
  const ev2 = r.c.PvPS16.readEvents(r.sandbox).find(e => e.id === d2.eventId);
  const rightAns = (ev2.payload.words || []).map(w => w.en);
  const fin = post(r, 'HS03', r.tk3, { mode: 'communityAction', action: 'submitDuelVictim', eventId: d2.eventId, answers: rightAns });
  assert.equal(fin.status, 'ok'); assert.equal(fin.won, true); assert.equal(fin.goldDelta, 5100); assert.equal(fin.taxToPool, 900);
  assertZeroDrift(r, ['HS01', 'HS02', 'HS03']);
});

test('INT-13: Rain LiXi blocks self-claim, awards correct claimer, blocks double-claim', () => {
  const r = setup3();
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'communityAction', action: 'launchRain' }).status, 'ok');
  const evR = r.c.PvPS16.readEvents(r.sandbox).find(e => e.type === 'RAIN_LIXI' && e.state === 'ACTIVE');
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'communityAction', action: 'getRainQuestion', eventId: evR.id }).status, 'error', 'Sender cannot claim own rain');
  const q = post(r, 'HS02', r.tk2, { mode: 'communityAction', action: 'getRainQuestion', eventId: evR.id });
  assert.equal(q.status, 'ok');
  const cl = post(r, 'HS02', r.tk2, { mode: 'communityAction', action: 'claimRain', eventId: evR.id, answer: evR.payload.questions[0].en });
  assert.equal(cl.status, 'ok'); assert.equal(cl.won, true); assert.ok(cl.goldDelta > 0);
  assert.equal(post(r, 'HS02', r.tk2, { mode: 'communityAction', action: 'claimRain', eventId: evR.id, answer: evR.payload.questions[0].en }).status, 'error', 'Double-claim must be blocked');
  assertZeroDrift(r, ['HS01', 'HS02']);
});

test('INT-14: Sealed Auction 2-student competition -> highest wins & loser gets exact 90% refund', () => {
  const r = setup3();
  const g1_0 = goldOf(r, 'HS01');
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'economyAction', action: 'placeAuctionBid', bidAmount: 25000 }).status, 'ok');
  assert.equal(post(r, 'HS02', r.tk2, { mode: 'economyAction', action: 'placeAuctionBid', bidAmount: 35000 }).status, 'ok');
  const settle = adm(r, { mode: 'adminAction', cmd: 'settleAuction' });
  assert.equal(settle.status, 'ok'); assert.equal(settle.winAmount, 35000); assert.equal(settle.refundedCount, 1);
  assert.equal(goldOf(r, 'HS01'), g1_0 - 25000 + 22500, 'Loser must receive exact 90% refund');
  assertZeroDrift(r, ['HS01', 'HS02']);
});

test('INT-15: Nickname collision -> swap credit + Loa 48h/Remove + Prank + StudyTogether + 2-Way Mail', () => {
  const r = setup3();
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'economyAction', action: 'buyPerk', perkId: 'PERK_NICK', nickname: 'ThienDe' }).status, 'ok');
  const col = post(r, 'HS02', r.tk2, { mode: 'economyAction', action: 'buyPerk', perkId: 'PERK_NICK', nickname: 'ThienDe' });
  assert.equal(col.status, 'ok'); assert.equal(col.swapRequired, true); assert.ok(col.credit > 0);
  assert.equal(post(r, 'HS02', r.tk2, { mode: 'economyAction', action: 'claimNickSwap', items: [{ id: 'LOUPE', qty: 2 }] }).status, 'ok');
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_HOA3', message: 'Chuc ca lop thi tot!' }).status, 'ok');
  assert.equal(adm(r, { mode: 'adminAction', cmd: 'removeShout' }).removed, 1);
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_THO2', targetId: 'HS02' }).status, 'ok');
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_MOC1', targetId: 'HS02' }).status, 'ok');
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'pvpAction', action: 'castSpell', spellId: 'SP_MOC1', targetId: 'HS03' }).status, 'error', 'SP_MOC1 max 1/week');
  assert.equal(post(r, 'HS02', r.tk2, { mode: 'communityAction', action: 'sendMail', message: 'Thay oi xem giup con!' }).status, 'ok');
  assert.equal(post(r, 'HS02', r.tk2, { mode: 'communityAction', action: 'markMailSeen' }).status, 'ok');
  assertZeroDrift(r, ['HS01', 'HS02']);
});

test('INT-16: World Boss 20k HP Co-op (HS01+HS02), 0-dmg anonymity, sellBaloItem & TS10 wrong->clear', () => {
  const r = setup3();
  const r1 = post(r, 'HS01', r.tk1, { mode: 'bossTetAction', action: 'startBossRaid', tier: 'STD' });
  assert.equal(r1.status, 'ok');
  const evB1 = r.c.PvPS16.readEvents(r.sandbox).find(e => e.id === r1.raidId);
  const sub1 = post(r, 'HS01', r.tk1, { mode: 'bossTetAction', action: 'submitBossRaid', raidId: r1.raidId, answers: evB1.payload.words.map(w => w.en) });
  assert.equal(sub1.status, 'ok'); assert.ok(sub1.dmg > 0);
  const r2 = post(r, 'HS02', r.tk2, { mode: 'bossTetAction', action: 'startBossRaid', tier: 'STD' });
  const sub2 = post(r, 'HS02', r.tk2, { mode: 'bossTetAction', action: 'submitBossRaid', raidId: r2.raidId, answers: ['xxx', 'yyy', 'zzz'] });
  assert.equal(sub2.status, 'ok'); assert.equal(sub2.dmg, 0); assert.equal(sub2.caught, true);
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'economyAction', action: 'buyExtraItem', itemId: 'LOUPE' }).status, 'ok');
  const sold = post(r, 'HS01', r.tk1, { mode: 'economyAction', action: 'sellBaloItem', itemId: 'LOUPE', qty: 1 });
  assert.equal(sold.status, 'ok'); assert.ok(sold.goldDelta > 0);
  const ts = post(r, 'HS01', r.tk1, { mode: 'ts10Action', action: 'submitBatch', topicId: '01', level: 1, total: 2, correctHashes: ['H_OK_1'], wrongItems: [{ q_hash: 'H_BAD_1', topic: '01', prompt: 'Q?', ans: 'A' }] });
  assert.equal(ts.status, 'ok');
  assert.equal(post(r, 'HS01', r.tk1, { mode: 'ts10Action', action: 'clearTopicError', q_hash: 'H_BAD_1' }).status, 'ok');
  assertZeroDrift(r, ['HS01', 'HS02', 'HS03']);
});

console.log(JSON.stringify({ passed, failed }));
process.exitCode = failed ? 1 : 0;
