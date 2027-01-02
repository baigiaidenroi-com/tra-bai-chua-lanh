// =========================================================================
// FILE: js_v4_dragon_orbit.js | S16 v3.64
// MO TA: Dong co Rong Vang 3D (48 dot song uon luon) bay VONG QUANH Tu Bao Bon
//        tach 2 lop Canvas (Back z<0 sau hu | Front z>=0 truoc hu) chuan 60fps GPU,
//        tu tam dung khi an tab/mo modal/bat May Yeu (0 lag, 0 backdrop-filter).
// =========================================================================

var V4DragonOrbit3D = (function () {
  var _raf = 0, _t = 0, _lastTs = 0, _sparks = [], _running = false;
  var SEGS = 46, FOV = 520;

  function initSparks_() {
    _sparks = [];
    for (var i = 0; i < 24; i++) {
      _sparks.push({
        a: Math.random() * Math.PI * 2,
        r: 22 + Math.random() * 92,
        y: (Math.random() - 0.5) * 110,
        vy: 14 + Math.random() * 26,
        sz: 1.4 + Math.random() * 2.4,
        life: Math.random()
      });
    }
  }

  function resizePair_(cBack, cFront, wrap) {
    var w = Math.max(280, Math.min(620, Math.round(wrap.clientWidth || 460)));
    var h = Math.max(240, Math.min(410, Math.round(wrap.clientHeight || 320)));
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (cBack.width !== pw || cBack.height !== ph) {
      cBack.width = pw; cBack.height = ph;
      cFront.width = pw; cFront.height = ph;
    }
    return { w: w, h: h, dpr: dpr };
  }

  function bodyRadius_(idx, maxR) {
    if (idx === 0) return maxR * 0.92;
    if (idx < 5) return maxR * (0.82 + idx * 0.045);
    var u = (idx - 5) / (SEGS - 6);
    return Math.max(2.6, maxR * (1.0 - Math.pow(u, 1.35) * 0.84));
  }

  function buildSpine_(t, w, h) {
    var cx = w * 0.5, cy = h * 0.50;
    var rx = Math.min(w * 0.37, 195), rz = Math.min(w * 0.30, 145);
    var maxR = Math.max(10.5, Math.min(16.5, w * 0.032));
    var pts = [];
    for (var i = 0; i < SEGS; i++) {
      var th = t * 1.18 - i * 0.118;
      var x3 = rx * Math.cos(th);
      var z3 = rz * Math.sin(th);
      // True helical undulation: rises behind the treasure pot, sweeps low & close across the front
      var wave = Math.sin(th * 2.0 + t * 0.85) * (h * 0.105);
      var coil = Math.sin(th - 0.35) * (h * 0.115);
      var y3 = -h * 0.05 + wave + coil;
      var persp = FOV / Math.max(140, FOV - z3);
      pts.push({
        i: i, x: cx + x3 * persp, y: cy + y3 * persp, z: z3,
        s: persp, r: bodyRadius_(i, maxR) * persp, th: th
      });
    }
    for (var k = 0; k < SEGS; k++) {
      var prev = pts[Math.max(0, k - 1)], next = pts[Math.min(SEGS - 1, k + 1)];
      pts[k].ang = Math.atan2(prev.y - next.y, prev.x - next.x);
    }
    return pts;
  }

  function drawTailPlume_(ctx, p, dim) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.ang + Math.PI);
    var g = ctx.createLinearGradient(0, 0, 34 * p.s, 0);
    g.addColorStop(0, dim ? 'rgba(217,119,6,0.9)' : 'rgba(254,240,138,0.98)');
    g.addColorStop(0.55, dim ? 'rgba(234,88,12,0.75)' : 'rgba(250,204,21,0.92)');
    g.addColorStop(1, 'rgba(239,68,68,0)');
    ctx.fillStyle = g;
    for (var k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(15 * p.s, k * 10 * p.s, 36 * p.s, k * 5 * p.s);
      ctx.quadraticCurveTo(14 * p.s, k * 3 * p.s, 0, 0);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawClaw_(ctx, p, side, dim) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.ang + side * 1.15);
    ctx.strokeStyle = dim ? '#b45309' : '#facc15';
    ctx.lineWidth = Math.max(2, 3.2 * p.s);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(10 * p.s, 6 * p.s);
    ctx.lineTo(18 * p.s, 2 * p.s);
    ctx.stroke();
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = Math.max(1.2, 1.8 * p.s);
    for (var c = -1; c <= 1; c++) {
      ctx.beginPath();
      ctx.moveTo(17 * p.s, 2 * p.s);
      ctx.lineTo((23 + (c === 0 ? 2 : 0)) * p.s, (2 + c * 4.5) * p.s);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSegment_(ctx, p, dim) {
    var r = p.r;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.ang);

    // Subtle fiery golden aura behind body
    ctx.fillStyle = dim ? 'rgba(217,119,6,0.16)' : 'rgba(250,204,21,0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.42, 0, Math.PI * 2);
    ctx.fill();

    // Metallic golden scale cylinder gradient
    var grad = ctx.createRadialGradient(-r * 0.25, -r * 0.35, r * 0.12, 0, 0, r * 1.05);
    if (dim) {
      grad.addColorStop(0, '#fde68a');
      grad.addColorStop(0.45, '#d97706');
      grad.addColorStop(0.85, '#92400e');
      grad.addColorStop(1, '#451a03');
    } else {
      grad.addColorStop(0, '#fefce8');
      grad.addColorStop(0.32, '#facc15');
      grad.addColorStop(0.72, '#d97706');
      grad.addColorStop(1, '#78350f');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.18, r * 0.96, 0, 0, Math.PI * 2);
    ctx.fill();

    // Overlapping diamond scale rim
    ctx.strokeStyle = dim ? 'rgba(254,240,138,0.42)' : 'rgba(254,249,195,0.78)';
    ctx.lineWidth = Math.max(0.8, 1.2 * p.s);
    ctx.beginPath();
    ctx.arc(r * 0.18, 0, r * 0.72, -1.1, 1.1);
    ctx.stroke();

    // Crimson-gold dorsal fin spine every 2nd segment
    if (p.i > 1 && p.i < SEGS - 2 && p.i % 2 === 0) {
      ctx.fillStyle = dim ? '#b91c1c' : '#f97316';
      ctx.beginPath();
      ctx.moveTo(-r * 0.4, -r * 0.85);
      ctx.lineTo(-r * 1.15, -r * 1.55);
      ctx.lineTo(r * 0.35, -r * 0.88);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDragonHead_(ctx, p, t, dim) {
    var sc = p.s * 1.06;
    var goingLeft = Math.cos(p.ang) < 0;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.ang);
    if (goingLeft) ctx.scale(1, -1);

    // Golden mane flame halo
    var hg = ctx.createRadialGradient(0, 0, 4 * sc, 0, 0, 32 * sc);
    hg.addColorStop(0, 'rgba(254,240,138,0.75)');
    hg.addColorStop(0.6, 'rgba(249,115,22,0.35)');
    hg.addColorStop(1, 'rgba(249,115,22,0)');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.arc(-4 * sc, 0, 32 * sc, 0, Math.PI * 2); ctx.fill();

    // Twin regal golden antlers/horns
    ctx.strokeStyle = dim ? '#d97706' : '#fef08a';
    ctx.lineWidth = Math.max(1.8, 2.8 * sc);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4 * sc, -9 * sc);
    ctx.quadraticCurveTo(-18 * sc, -24 * sc, -30 * sc, -19 * sc);
    ctx.moveTo(-16 * sc, -18 * sc); ctx.lineTo(-22 * sc, -27 * sc);
    ctx.stroke();

    // Sculpted dragon snout & jaw
    var headG = ctx.createLinearGradient(-12 * sc, -12 * sc, 24 * sc, 10 * sc);
    headG.addColorStop(0, dim ? '#b45309' : '#f59e0b');
    headG.addColorStop(0.5, dim ? '#f59e0b' : '#facc15');
    headG.addColorStop(1, '#fef9c3');
    ctx.fillStyle = headG;
    ctx.beginPath();
    ctx.moveTo(-14 * sc, -11 * sc);
    ctx.quadraticCurveTo(6 * sc, -14 * sc, 23 * sc, -5 * sc);
    ctx.lineTo(26 * sc, 1 * sc);
    ctx.lineTo(12 * sc, 4 * sc);
    ctx.lineTo(21 * sc, 9 * sc);
    ctx.quadraticCurveTo(2 * sc, 14 * sc, -14 * sc, 10 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.2 * sc; ctx.stroke();

    // Fierce glowing golden eye
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(4 * sc, -5 * sc, 3.6 * sc, 2.2 * sc, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(4.8 * sc, -5 * sc, 1.4 * sc, 0, Math.PI * 2); ctx.fill();

    // Flowing animated sinusoidal whiskers
    var wWave = Math.sin(t * 7.5) * 6 * sc;
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = Math.max(1.2, 1.8 * sc);
    ctx.beginPath();
    ctx.moveTo(19 * sc, -1 * sc);
    ctx.bezierCurveTo(26 * sc, -12 * sc + wWave, 6 * sc, -22 * sc - wWave, -16 * sc, -14 * sc + wWave);
    ctx.moveTo(18 * sc, 3 * sc);
    ctx.bezierCurveTo(24 * sc, 14 * sc - wWave, 4 * sc, 22 * sc + wWave, -14 * sc, 16 * sc - wWave);
    ctx.stroke();

    ctx.restore();
  }

  function renderFrame_(dt) {
    var wrap = document.getElementById('s16DrgArena');
    var cB = document.getElementById('s16DrgBack'), cF = document.getElementById('s16DrgFront');
    if (!wrap || !cB || !cF) { stop(); return; }
    var dim = resizePair_(cB, cF, wrap);
    var ctxB = cB.getContext('2d'), ctxF = cF.getContext('2d');
    if (!ctxB || !ctxF) { stop(); return; }

    ctxB.setTransform(dim.dpr, 0, 0, dim.dpr, 0, 0);
    ctxF.setTransform(dim.dpr, 0, 0, dim.dpr, 0, 0);
    ctxB.clearRect(0, 0, dim.w, dim.h);
    ctxF.clearRect(0, 0, dim.w, dim.h);

    // Subtle glowing orbital rune ellipse under the Treasure Pot on Back layer
    ctxB.save();
    ctxB.translate(dim.w * 0.5, dim.h * 0.68);
    ctxB.scale(1, 0.34);
    ctxB.rotate(_t * 0.35);
    ctxB.strokeStyle = 'rgba(250, 204, 21, 0.42)';
    ctxB.lineWidth = 2.2;
    ctxB.setLineDash([12, 8]);
    ctxB.beginPath(); ctxB.arc(0, 0, Math.min(dim.w * 0.32, 145), 0, Math.PI * 2); ctxB.stroke();
    ctxB.setLineDash([]);
    ctxB.strokeStyle = 'rgba(254, 240, 138, 0.28)';
    ctxB.beginPath(); ctxB.arc(0, 0, Math.min(dim.w * 0.24, 108), 0, Math.PI * 2); ctxB.stroke();
    ctxB.restore();

    var spine = buildSpine_(_t, dim.w, dim.h);
    var backSegs = [], frontSegs = [];
    for (var i = 0; i < spine.length; i++) {
      if (spine[i].z < 0) backSegs.push(spine[i]); else frontSegs.push(spine[i]);
    }
    backSegs.sort(function (a, b) { return a.z - b.z; });
    frontSegs.sort(function (a, b) { return a.z - b.z; });

    var drawList = function (ctx, list, isBack) {
      for (var j = 0; j < list.length; j++) {
        var seg = list[j];
        if (seg.i === SEGS - 1) drawTailPlume_(ctx, seg, isBack);
        if (seg.i === 11 || seg.i === 27) { drawClaw_(ctx, seg, 1, isBack); drawClaw_(ctx, seg, -1, isBack); }
        if (seg.i === 0) drawDragonHead_(ctx, seg, _t, isBack);
        else drawSegment_(ctx, seg, isBack);
      }
    };
    drawList(ctxB, backSegs, true);
    drawList(ctxF, frontSegs, false);

    // Rising golden embers around Treasure Pot mouth (Front layer)
    if (!_sparks.length) initSparks_();
    var cx = dim.w * 0.5, cy = dim.h * 0.48;
    for (var s = 0; s < _sparks.length; s++) {
      var sp = _sparks[s];
      sp.y -= sp.vy * dt;
      sp.a += 0.7 * dt;
      sp.life += dt * 0.42;
      if (sp.life > 1 || sp.y < -dim.h * 0.46) { sp.life = 0; sp.y = 40 + Math.random() * 45; sp.r = 18 + Math.random() * 88; }
      var al = Math.sin(sp.life * Math.PI) * 0.92;
      ctxF.fillStyle = 'rgba(254, 240, 138, ' + al.toFixed(2) + ')';
      ctxF.beginPath();
      ctxF.arc(cx + Math.cos(sp.a) * sp.r, cy + sp.y, sp.sz, 0, Math.PI * 2);
      ctxF.fill();
    }
  }

  function loop_(ts) {
    if (!_running) return;
    var dt = _lastTs ? Math.min(0.05, (ts - _lastTs) / 1000) : 0.016;
    _lastTs = ts;
    var modalOpen = !!(document.getElementById('s16ModalOv') && document.getElementById('s16ModalOv').classList.contains('show'));
    if (!document.hidden && !modalOpen && AppState.screen === 'dashboard' && AppState.worldMode === 'worldB') {
      _t += dt;
      renderFrame_(dt);
    }
    _raf = window.requestAnimationFrame(loop_);
  }

  function start() {
    stop();
    if (!document.getElementById('s16DrgArena')) return;
    if (AppState && AppState.liteMode) { _t = 1.1; renderFrame_(0.016); return; }
    _running = true; _lastTs = 0;
    _raf = window.requestAnimationFrame(loop_);
  }

  function stop() {
    _running = false;
    if (_raf) { window.cancelAnimationFrame(_raf); _raf = 0; }
  }

  return { start: start, stop: stop };
})();
