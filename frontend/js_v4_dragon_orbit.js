// =========================================================================
// FILE: js_v4_dragon_orbit.js | S16 v3.65
// MO TA: Than Long Vang 2K (texture RGBA dau/than vay/duoi lua that) bay VONG QUANH
//        uon luon 3D (z<0 sau hu | z>=0 truoc hu) quanh Tu Bao Bon + PHUN LUA RUC RO!
// =========================================================================

var V4DragonOrbit3D = (function () {
  var _raf = 0, _t = 0, _lastTs = 0, _sparks = [], _flames = [], _running = false;
  var SEGS = 34, FOV = 540;
  var _imgs = { head: null, body: null, tail: null, ready: false };

  function loadSprites_() {
    if (_imgs.head) return;
    var mk = function (src) { var im = new Image(); im.decoding = 'async'; im.src = src; return im; };
    _imgs.head = mk('assets/dragon_head.webp');
    _imgs.body = mk('assets/dragon_body.webp');
    _imgs.tail = mk('assets/dragon_tail.webp');
  }

  function initSparks_() {
    _sparks = [];
    for (var i = 0; i < 20; i++) {
      _sparks.push({ a: Math.random() * Math.PI * 2, r: 24 + Math.random() * 96, y: (Math.random() - 0.5) * 110, vy: 15 + Math.random() * 24, sz: 1.4 + Math.random() * 2.2, life: Math.random() });
    }
  }

  function resizePair_(cBack, cFront, wrap) {
    var w = Math.max(300, Math.min(680, Math.round(wrap.clientWidth || 520)));
    var h = Math.max(250, Math.min(430, Math.round(wrap.clientHeight || 340)));
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (cBack.width !== pw || cBack.height !== ph) {
      cBack.width = pw; cBack.height = ph; cFront.width = pw; cFront.height = ph;
    }
    return { w: w, h: h, dpr: dpr };
  }

  function bodyRadius_(idx, maxR) {
    if (idx <= 2) return maxR * (0.94 + idx * 0.03);
    var u = (idx - 2) / Math.max(1, SEGS - 3);
    return Math.max(5.5, maxR * (1.0 - Math.pow(u, 1.25) * 0.68));
  }

  function buildSpine_(t, w, h) {
    var cx = w * 0.5, cy = h * 0.50;
    var rx = Math.min(w * 0.38, 215), rz = Math.min(w * 0.31, 155);
    var maxR = Math.max(16, Math.min(24, w * 0.042));
    var pts = [];
    for (var i = 0; i < SEGS; i++) {
      var th = t * 1.12 - i * 0.145;
      var x3 = rx * Math.cos(th), z3 = rz * Math.sin(th);
      var wave = Math.sin(th * 2.0 + t * 0.9) * (h * 0.095);
      var coil = Math.sin(th - 0.3) * (h * 0.11);
      var y3 = -h * 0.06 + wave + coil;
      var persp = FOV / Math.max(145, FOV - z3);
      pts.push({ i: i, x: cx + x3 * persp, y: cy + y3 * persp, z: z3, s: persp, r: bodyRadius_(i, maxR) * persp, th: th });
    }
    for (var k = 0; k < SEGS; k++) {
      var prev = pts[Math.max(0, k - 1)], next = pts[Math.min(SEGS - 1, k + 1)];
      pts[k].ang = Math.atan2(prev.y - next.y, prev.x - next.x);
    }
    return pts;
  }

  function drawSegment_(ctx, p, dim) {
    var im = _imgs.body;
    var goingLeft = Math.cos(p.ang) < 0;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.ang);
    if (goingLeft) ctx.scale(1, -1);
    if (dim) ctx.globalAlpha = 0.78;
    if (im && im.complete && im.naturalWidth > 20) {
      var slices = 12, sliceIdx = (p.i % slices), sw = Math.max(16, Math.floor(im.naturalWidth / slices));
      var sx = sliceIdx * sw, sh = im.naturalHeight;
      var dw = p.r * 2.15, dh = p.r * 2.95;
      ctx.drawImage(im, sx, 0, sw, sh, -dw * 0.5, -dh * 0.56, dw, dh);
    } else {
      ctx.fillStyle = dim ? '#b45309' : '#facc15';
      ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.2, p.r * 0.9, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawTailPlume_(ctx, p, dim) {
    var im = _imgs.tail;
    var goingLeft = Math.cos(p.ang) < 0;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.ang);
    if (goingLeft) ctx.scale(1, -1);
    if (dim) ctx.globalAlpha = 0.80;
    if (im && im.complete && im.naturalWidth > 20) {
      var tw = 112 * p.s, th = tw * (im.naturalHeight / Math.max(1, im.naturalWidth));
      ctx.drawImage(im, -tw * 0.86, -th * 0.52, tw, th);
    }
    ctx.restore();
  }

  function drawDragonHead_(ctx, p, t, dim) {
    var im = _imgs.head;
    var goingLeft = Math.cos(p.ang) < 0;
    var hw = 116 * p.s;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.ang);
    if (goingLeft) ctx.scale(1, -1);
    if (dim) ctx.globalAlpha = 0.84;

    // Fiery golden mane aura behind roaring head
    var hg = ctx.createRadialGradient(0, 0, 8 * p.s, 0, 0, hw * 0.62);
    hg.addColorStop(0, 'rgba(254, 240, 138, 0.58)');
    hg.addColorStop(0.55, 'rgba(249, 115, 22, 0.24)');
    hg.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.arc(4 * p.s, 0, hw * 0.62, 0, Math.PI * 2); ctx.fill();

    if (im && im.complete && im.naturalWidth > 20) {
      var hh = hw * (im.naturalHeight / Math.max(1, im.naturalWidth));
      ctx.drawImage(im, -hw * 0.44, -hh * 0.52, hw, hh);
    }
    ctx.restore();
  }

  function spawnFireBreath_(headPt, dt) {
    // Rhythmic blazing dragon fire bursts when head sweeps across front or every ~2.6s!
    var burstPhase = (_t % 2.8);
    var breathing = (headPt.z > -10 && burstPhase < 1.35);
    if (breathing && _flames.length < 34) {
      var goingLeft = Math.cos(headPt.ang) < 0;
      var mouthDist = 42 * headPt.s;
      var mx = headPt.x + Math.cos(headPt.ang) * mouthDist + (goingLeft ? 0 : 0);
      var my = headPt.y + Math.sin(headPt.ang) * mouthDist + (goingLeft ? -4 : 4) * headPt.s;
      for (var n = 0; n < 2; n++) {
        var spread = (Math.random() - 0.5) * 0.42;
        var spd = (150 + Math.random() * 145) * headPt.s;
        var dir = headPt.ang + spread;
        _flames.push({
          x: mx, y: my, vx: Math.cos(dir) * spd, vy: Math.sin(dir) * spd - 12,
          r: (5 + Math.random() * 9) * headPt.s, life: 0, maxLife: 0.36 + Math.random() * 0.28,
          isFront: headPt.z >= 0
        });
      }
    }
    for (var i = _flames.length - 1; i >= 0; i--) {
      var f = _flames[i];
      f.life += dt;
      if (f.life >= f.maxLife) { _flames.splice(i, 1); continue; }
      f.x += f.vx * dt; f.y += f.vy * dt;
      f.vx *= 0.96; f.vy -= 22 * dt;
      f.r += 16 * dt;
    }
  }

  function drawFlames_(ctx, forFront) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < _flames.length; i++) {
      var f = _flames[i];
      if (f.isFront !== forFront) continue;
      var u = f.life / f.maxLife, al = Math.max(0, 1 - u);
      var g = ctx.createRadialGradient(f.x, f.y, f.r * 0.1, f.x, f.y, f.r);
      if (u < 0.32) {
        g.addColorStop(0, 'rgba(255,255,235,' + (al * 0.95).toFixed(2) + ')');
        g.addColorStop(0.45, 'rgba(250,204,21,' + (al * 0.85).toFixed(2) + ')');
        g.addColorStop(1, 'rgba(249,115,22,0)');
      } else {
        g.addColorStop(0, 'rgba(251,146,60,' + (al * 0.82).toFixed(2) + ')');
        g.addColorStop(0.55, 'rgba(220,38,38,' + (al * 0.55).toFixed(2) + ')');
        g.addColorStop(1, 'rgba(153,27,27,0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function renderFrame_(dt) {
    var wrap = document.getElementById('s16DrgArena');
    var cB = document.getElementById('s16DrgBack'), cF = document.getElementById('s16DrgFront');
    if (!wrap || !cB || !cF) { stop(); return; }
    loadSprites_();
    var dim = resizePair_(cB, cF, wrap);
    var ctxB = cB.getContext('2d'), ctxF = cF.getContext('2d');
    if (!ctxB || !ctxF) { stop(); return; }

    ctxB.setTransform(dim.dpr, 0, 0, dim.dpr, 0, 0);
    ctxF.setTransform(dim.dpr, 0, 0, dim.dpr, 0, 0);
    ctxB.clearRect(0, 0, dim.w, dim.h);
    ctxF.clearRect(0, 0, dim.w, dim.h);

    // Golden rotating orbital rune beneath the Treasure Pot
    ctxB.save();
    ctxB.translate(dim.w * 0.5, dim.h * 0.72);
    ctxB.scale(1, 0.34);
    ctxB.rotate(_t * 0.35);
    ctxB.strokeStyle = 'rgba(250, 204, 21, 0.48)';
    ctxB.lineWidth = 2.2;
    ctxB.setLineDash([12, 8]);
    ctxB.beginPath(); ctxB.arc(0, 0, Math.min(dim.w * 0.32, 155), 0, Math.PI * 2); ctxB.stroke();
    ctxB.restore();

    var spine = buildSpine_(_t, dim.w, dim.h);
    spawnFireBreath_(spine[0], dt);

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
        else if (seg.i === 0) drawDragonHead_(ctx, seg, _t, isBack);
        else drawSegment_(ctx, seg, isBack);
      }
    };
    drawList(ctxB, backSegs, true);
    drawFlames_(ctxB, false);
    drawList(ctxF, frontSegs, false);
    drawFlames_(ctxF, true);

    if (!_sparks.length) initSparks_();
    var cx = dim.w * 0.5, cy = dim.h * 0.48;
    for (var s = 0; s < _sparks.length; s++) {
      var sp = _sparks[s];
      sp.y -= sp.vy * dt; sp.a += 0.65 * dt; sp.life += dt * 0.42;
      if (sp.life > 1 || sp.y < -dim.h * 0.45) { sp.life = 0; sp.y = 42 + Math.random() * 44; sp.r = 22 + Math.random() * 92; }
      ctxF.fillStyle = 'rgba(254, 240, 138, ' + (Math.sin(sp.life * Math.PI) * 0.92).toFixed(2) + ')';
      ctxF.beginPath(); ctxF.arc(cx + Math.cos(sp.a) * sp.r, cy + sp.y, sp.sz, 0, Math.PI * 2); ctxF.fill();
    }
  }

  function loop_(ts) {
    if (!_running) return;
    var dt = _lastTs ? Math.min(0.05, (ts - _lastTs) / 1000) : 0.016;
    _lastTs = ts;
    var modalOpen = !!(document.getElementById('s16ModalOv') && document.getElementById('s16ModalOv').classList.contains('show'));
    if (!document.hidden && !modalOpen && AppState.screen === 'dashboard' && AppState.worldMode === 'worldB') {
      _t += dt; renderFrame_(dt);
    }
    _raf = window.requestAnimationFrame(loop_);
  }

  function start() {
    stop();
    if (!document.getElementById('s16DrgArena')) return;
    loadSprites_();
    _flames = [];
    if (AppState && AppState.liteMode) { _t = 0.85; renderFrame_(0.016); return; }
    _running = true; _lastTs = 0;
    _raf = window.requestAnimationFrame(loop_);
  }

  function stop() {
    _running = false;
    if (_raf) { window.cancelAnimationFrame(_raf); _raf = 0; }
  }

  return { start: start, stop: stop };
})();
