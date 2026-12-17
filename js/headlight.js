// Realistic preview of the 390 Adventure headlight.
//
// Geometry is traced from a photo of the real unit (x = offset from the centre
// line, y = photo row), then mirrored so both sides match. The two WS2812B
// strips sit behind the four clear light guides: the outer strip along their
// outer edges, the inner strip along their inner edges. Each LED is drawn as
// light inside its guide (additive, so bright colours burn towards white like a
// real lens), plus a soft low-resolution bloom spilling onto the housing.
'use strict';
const Lamp = (() => {
  const W = 600, H = 730, X0 = 300, Y0 = 22, K = 0.85, PY = 335;

  // light guides: start/end points of their outer and inner edges, in strip order
  // (left vertical bottom->top, left brow outer->inner, right brow, right vertical)
  const mir = ([x, y]) => [-x, y];
  const vL = { o: [[-204, 1062], [-284, 622]], i: [[-138, 1075], [-228, 619]], r: 46 };
  const eL = { o: [[-258, 531], [-88, 473]], i: [[-224, 569], [-95, 507]], r: 34 };
  const eR = { o: [mir(eL.o[1]), mir(eL.o[0])], i: [mir(eL.i[1]), mir(eL.i[0])], r: 34 };
  const vR = { o: [mir(vL.o[1]), mir(vL.o[0])], i: [mir(vL.i[1]), mir(vL.i[0])], r: 46 };
  const PIPES = [vL, eL, eR, vR];
  for (const p of PIPES) p.poly = [p.o[0], p.o[1], p.i[1], p.i[0]];

  const HL = [[-92, 336, 26], [-300, 548, 40], [-306, 592, 30], [-294, 1052, 46], [-238, 1134, 30], [-122, 1142, 16], [-74, 1098, 14]];
  const HOUSE = [...HL.map(([x, y, r]) => [-x, y, r]), ...HL.slice().reverse()];
  const CAVITY = [[-80, 486, 12], [80, 486, 12], [194, 590, 16], [126, 1092, 18], [-126, 1092, 18], [-194, 590, 16]];
  const TOP = [[-106, 350, 10], [106, 350, 10], [60, 474, 8], [-60, 474, 8]];
  const PROJ = [0, 612];

  let cv, ctx, bloom, bctx, dpr = 1, cssW = 0, cssH = 0, s = 1, ox = 0, oy = 0;
  let base = null, top = null;
  let leds = [], n = 0;
  let cur = new Float32Array(0), from = new Float32Array(0), to = new Float32Array(0);
  let t0 = 0, dur = 90, raf = 0, bri = 1, demo = null;

  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  function rpath(c, pts) {
    const m = pts.length, a = pts[m - 1], b = pts[0];
    c.beginPath();
    c.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    for (let i = 0; i < m; i++) { const p = pts[i], q = pts[(i + 1) % m]; c.arcTo(p[0], p[1], q[0], q[1], p[2] || 0) }
    c.closePath();
  }
  function poly(c, pts) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath() }
  function world(c, scale) { const k = dpr * s * K * scale; c.setTransform(k, 0, 0, k, dpr * scale * (ox + X0 * s), dpr * scale * (oy + (Y0 - PY * K) * s)) }
  function layer() { const l = document.createElement('canvas'); l.width = cv.width; l.height = cv.height; return l }

  // ---------- LED positions ----------
  function place(count, edge) {
    const other = edge === 'o' ? 'i' : 'o';
    const segs = PIPES.map((p, k) => ({ p, k, len: dist(p[edge][0], p[edge][1]) * 0.92 }));
    const half = segs[0].len + segs[1].len, V = half * 2, G = count > 1 ? V / (count - 1) : 0;
    const out = [];
    for (let i = 0; i < count; i++) {
      let d = count > 1 ? (i / (count - 1)) * (V + G) : (V + G) / 2;
      const fold = count > 1 ? 1 - Math.abs((2 * i) / (count - 1) - 1) : 1;
      if (d >= half && d < half + G) { out.push({ hidden: true, fold }); continue }  // behind the top centre
      if (d >= half + G) d -= G;
      let k = 0; while (k < 3 && d > segs[k].len) { d -= segs[k].len; k++ }
      const p = segs[k].p, t = 0.04 + 0.92 * Math.min(1, d / segs[k].len);
      const e = lerp(p[edge][0], p[edge][1], t), f = lerp(p[other][0], p[other][1], t);
      const [x, y] = lerp(e, f, 0.22);
      out.push({ x, y, pipe: k, r: p.r, fold });
    }
    return out;
  }
  function layout(no, ni) {
    leds = [...place(no, 'o'), ...place(ni, 'i')];
    leds.forEach((l, i) => l.idx = i);
    n = leds.length;
    cur = new Float32Array(n * 3); from = new Float32Array(n * 3); to = new Float32Array(n * 3);
    kick();
  }

  // ---------- static artwork ----------
  function drawBase(c) {
    world(c, 1);
    // floor shadow
    c.save(); c.translate(0, 1150); c.scale(1, 0.1);
    let g = c.createRadialGradient(0, 0, 0, 0, 0, 340);
    g.addColorStop(0, 'rgba(0,0,0,.7)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(-360, -360, 720, 720); c.restore();

    // housing: matte black plastic lit from above
    rpath(c, HOUSE);
    g = c.createLinearGradient(0, 336, 0, 1142);
    g.addColorStop(0, '#202328'); g.addColorStop(0.3, '#15171a'); g.addColorStop(1, '#0b0c0e');
    c.fillStyle = g; c.fill();
    c.save(); rpath(c, HOUSE); c.clip();
    g = c.createLinearGradient(-306, 0, 306, 0);
    g.addColorStop(0, 'rgba(255,255,255,.07)'); g.addColorStop(0.12, 'rgba(255,255,255,0)');
    g.addColorStop(0.88, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.05)');
    c.fillStyle = g; c.fillRect(-320, 320, 640, 840);
    c.lineWidth = 30; c.strokeStyle = 'rgba(0,0,0,.35)'; rpath(c, HOUSE); c.stroke();
    c.restore();
    g = c.createLinearGradient(0, 336, 0, 1142);
    g.addColorStop(0, 'rgba(255,255,255,.26)'); g.addColorStop(0.5, 'rgba(255,255,255,.07)'); g.addColorStop(1, 'rgba(255,255,255,.03)');
    c.lineWidth = 2.5; c.strokeStyle = g; rpath(c, HOUSE); c.stroke();

    // raised top panel and its two tabs
    rpath(c, TOP);
    g = c.createLinearGradient(0, 350, 0, 474);
    g.addColorStop(0, '#26292e'); g.addColorStop(1, '#141619');
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-96, 351); c.lineTo(96, 351); c.stroke();
    c.fillStyle = '#0a0b0d';
    for (const x of [-52, 44]) { c.fillRect(x, 474, 8, 34) }

    // the recess the lamps sit in
    rpath(c, CAVITY);
    g = c.createRadialGradient(0, 720, 40, 0, 720, 420);
    g.addColorStop(0, '#0b0c0e'); g.addColorStop(1, '#040506');
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 2; c.stroke();

    // light-guide recesses and unlit clear acrylic
    for (const p of PIPES) {
      poly(c, p.poly); c.lineJoin = 'round'; c.lineWidth = 16; c.strokeStyle = '#060708'; c.stroke();
      g = c.createLinearGradient(...p.o[0], ...p.i[1]);
      g.addColorStop(0, 'rgba(170,180,190,.20)'); g.addColorStop(1, 'rgba(110,120,130,.12)');
      c.fillStyle = g; c.fill();
    }

    // projector: mount, bezel, glass
    c.save(); c.translate(...PROJ);
    g = c.createRadialGradient(-30, -40, 10, 0, 0, 140);
    g.addColorStop(0, '#1d2024'); g.addColorStop(1, '#0a0b0d');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 134, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#121417';
    for (const a of [35, 145, 215, 325]) {
      c.save(); c.rotate(a * Math.PI / 180); rpath(c, [[124, -16, 4], [150, -12, 4], [150, 12, 4], [124, 16, 4]]); c.fill(); c.restore();
    }
    c.fillStyle = '#060708'; c.beginPath(); c.arc(0, 0, 108, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.06)'; c.lineWidth = 3; c.stroke();
    g = c.createRadialGradient(-26, -32, 4, 0, 0, 96);
    g.addColorStop(0, '#46525e'); g.addColorStop(0.45, '#19212a'); g.addColorStop(1, '#06080b');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 94, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 60, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-82, 10); c.lineTo(-6, 10); c.lineTo(10, -2); c.lineTo(82, -2); c.stroke();
    c.save(); c.rotate(-0.55);
    g = c.createRadialGradient(-20, -50, 2, -20, -50, 60);
    g.addColorStop(0, 'rgba(255,255,255,.30)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(-20, -50, 56, 22, 0, 0, Math.PI * 2); c.fill(); c.restore();
    c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(-46, -50, 4, 0, Math.PI * 2); c.fill();
    c.restore();

    // screws
    for (const x of [-128, 128]) {
      g = c.createRadialGradient(x - 4, 748, 1, x, 752, 13);
      g.addColorStop(0, '#4a4f56'); g.addColorStop(1, '#131518');
      c.fillStyle = g; c.beginPath(); c.arc(x, 752, 12, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#08090a'; c.beginPath();
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; c.lineTo(x + Math.cos(a) * 5, 752 + Math.sin(a) * 5) }
      c.fill();
    }

    // chin shelf
    rpath(c, [[-196, 790, 6], [196, 790, 6], [178, 814, 12], [60, 848, 20], [-60, 848, 20], [-178, 814, 12]]);
    g = c.createLinearGradient(0, 790, 0, 848);
    g.addColorStop(0, '#24272c'); g.addColorStop(1, '#0d0f11');
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-190, 791); c.lineTo(190, 791); c.stroke();

    // lower lamp: frame + prismatic lens
    rpath(c, [[-112, 872, 30], [-26, 872, 4], [0, 890, 4], [26, 872, 4], [112, 872, 30], [112, 1084, 40], [-112, 1084, 40]]);
    g = c.createLinearGradient(0, 872, 0, 1084);
    g.addColorStop(0, '#1b1e22'); g.addColorStop(1, '#0c0d0f');
    c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 2; c.stroke();
    c.save();
    c.beginPath(); c.moveTo(-84, 1046); c.lineTo(-84, 940); c.quadraticCurveTo(-80, 905, 0, 902); c.quadraticCurveTo(80, 905, 84, 940); c.lineTo(84, 1046);
    c.quadraticCurveTo(84, 1060, 70, 1060); c.lineTo(-70, 1060); c.quadraticCurveTo(-84, 1060, -84, 1046); c.closePath();
    g = c.createLinearGradient(0, 902, 0, 1060);
    g.addColorStop(0, '#5a626b'); g.addColorStop(0.35, '#2b3137'); g.addColorStop(1, '#16191c');
    c.fillStyle = g; c.fill(); c.clip();
    c.lineWidth = 1;
    for (let x = -84; x <= 84; x += 7) { c.strokeStyle = 'rgba(255,255,255,.07)'; c.beginPath(); c.moveTo(x, 900); c.lineTo(x, 1062); c.stroke() }
    for (let y = 906; y <= 1060; y += 9) { c.strokeStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.moveTo(-86, y); c.lineTo(86, y); c.stroke() }
    g = c.createLinearGradient(0, 900, 0, 960);
    g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(-86, 900, 172, 60);
    c.restore();
  }

  // drawn over the light: ribbed acrylic texture and the clear frame of each guide
  function drawTop(c) {
    world(c, 1);
    for (const p of PIPES) {
      c.save(); poly(c, p.poly); c.clip();
      const a = lerp(p.o[0], p.i[0], 0.5), b = lerp(p.o[1], p.i[1], 0.5), L = dist(a, b);
      const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, nx = -uy * 60, ny = ux * 60;
      for (let d = 0; d < L; d += 4.5) {
        const x = a[0] + ux * d, y = a[1] + uy * d;
        c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - nx, y - ny); c.lineTo(x + nx, y + ny); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - nx + ux * 2, y - ny + uy * 2); c.lineTo(x + nx + ux * 2, y + ny + uy * 2); c.stroke();
      }
      poly(c, p.poly); c.lineWidth = 11; c.strokeStyle = 'rgba(255,255,255,.08)'; c.stroke();
      c.restore();
      poly(c, p.poly); c.lineJoin = 'round'; c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.30)'; c.stroke();
    }
  }

  // ---------- per-frame light ----------
  function rgba(r, g, b, a) { return `rgba(${r | 0},${g | 0},${b | 0},${a.toFixed(3)})` }
  function draw() {
    if (!ctx || !base) return;
    const c = ctx;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    c.drawImage(base, 0, 0);
    const k = 0.35 + 0.65 * bri;

    // light inside each guide
    world(c, 1);
    c.globalCompositeOperation = 'lighter';
    let lr = 0, lg = 0, lb = 0, rr = 0, rg = 0, rb = 0;
    for (let pi = 0; pi < 4; pi++) {
      c.save(); poly(c, PIPES[pi].poly); c.clip();
      for (const l of leds) {
        if (l.hidden || l.pipe !== pi) continue;
        const j = l.idx * 3, r = cur[j], g = cur[j + 1], b = cur[j + 2];
        if (r + g + b < 4) continue;
        if (pi < 2) { lr += r; lg += g; lb += b } else { rr += r; rg += g; rb += b }
        const w = 0.4 * Math.max(r, g, b) / 255;
        const gr = c.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
        gr.addColorStop(0, rgba(r + (255 - r) * w, g + (255 - g) * w, b + (255 - b) * w, k));
        gr.addColorStop(0.45, rgba(r, g, b, 0.55 * k));
        gr.addColorStop(1, rgba(r, g, b, 0));
        c.fillStyle = gr; c.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
      }
      c.restore();
    }

    // glass of the projector picks up the DRL colour from each side
    const sum = (lr + lg + lb + rr + rg + rb) / 255;
    if (sum > 0.5) {
      const m = 1 / Math.max(1, leds.length / 2);
      c.save(); c.beginPath(); c.arc(PROJ[0], PROJ[1], 94, 0, Math.PI * 2); c.clip();
      for (const [x, r, g, b] of [[-110, lr, lg, lb], [110, rr, rg, rb]]) {
        const gr = c.createRadialGradient(x, PROJ[1], 0, x, PROJ[1], 150);
        gr.addColorStop(0, rgba(r * m, g * m, b * m, 0.35 * k)); gr.addColorStop(1, rgba(r * m, g * m, b * m, 0));
        c.fillStyle = gr; c.fillRect(x - 150, PROJ[1] - 150, 300, 300);
      }
      c.restore();
    }

    // bloom: painted at quarter resolution, smoothed by the upscale
    bctx.setTransform(1, 0, 0, 1, 0, 0); bctx.clearRect(0, 0, bloom.width, bloom.height);
    world(bctx, 0.25); bctx.globalCompositeOperation = 'lighter';
    for (const l of leds) {
      if (l.hidden) continue;
      const j = l.idx * 3, r = cur[j], g = cur[j + 1], b = cur[j + 2];
      if (r + g + b < 4) continue;
      const gr = bctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, 84);
      gr.addColorStop(0, rgba(r, g, b, 0.17 * k)); gr.addColorStop(1, rgba(r, g, b, 0));
      bctx.fillStyle = gr; bctx.fillRect(l.x - 84, l.y - 84, 168, 168);
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(bloom, 0, 0, cv.width, cv.height);
    c.globalCompositeOperation = 'source-over';
    c.drawImage(top, 0, 0);
  }

  // ---------- animation ----------
  function tick(now) {
    raf = 0;
    let more = false;
    if (demo) more = demoStep(now);
    else {
      const t = Math.min(1, (now - t0) / dur), e = t * (2 - t);
      for (let i = 0; i < cur.length; i++) cur[i] = from[i] + (to[i] - from[i]) * e;
      more = t < 1;
    }
    draw();
    if (more) raf = requestAnimationFrame(tick);
  }
  function kick() { if (!raf && cv) raf = requestAnimationFrame(tick) }

  let lastFrame = 0;
  function frame(u8, brightness) {
    demo = null; bri = brightness;
    const now = performance.now();
    dur = Math.min(160, Math.max(50, (now - lastFrame) * 0.9)); lastFrame = now;
    from.set(cur);
    for (let i = 0; i < to.length; i++) to[i] = i < u8.length ? u8[i] : 0;
    t0 = now; kick();
  }
  function hex(h) { const v = parseInt(String(h).slice(1), 16) || 0; return [v >> 16 & 255, v >> 8 & 255, v & 255] }

  // not connected: play a short power-on so the lamp looks alive, then hold colour
  function idle(startColour, colour, brightness, replay) {
    bri = brightness;
    if (demo && !replay) { demo.c1 = hex(colour); demo.sc = hex(startColour); kick(); return }
    demo = { t0: performance.now(), sc: hex(startColour), c1: hex(colour) };
    kick();
  }
  function demoStep(now) {
    const t = (now - demo.t0) / 1000, sc = demo.sc, c1 = demo.c1;
    for (const l of leds) {
      const j = l.idx * 3;
      let col = [0, 0, 0], a = 0;
      if (t < 1.5) { a = Math.max(0, Math.min(1, (t / 1.35 - l.fold) * 7)); col = sc }
      else if (t < 1.75) { a = 1; const f = 1 - (t - 1.5) / 0.25; col = sc.map(v => v + (255 - v) * f * 0.8) }
      else { const f = Math.min(1, (t - 1.75) / 0.6); a = 1; col = sc.map((v, q) => v + (c1[q] - v) * f) }
      cur[j] = col[0] * a; cur[j + 1] = col[1] * a; cur[j + 2] = col[2] * a;
    }
    return t < 2.4;
  }
  function brightness(b) { bri = b; kick() }

  // ---------- sizing ----------
  function resize() {
    if (!cv) return;
    const r = { width: cv.clientWidth, height: cv.clientHeight };  // layout size, ignores CSS transforms
    if (r.width < 2 || r.height < 2) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cssW = r.width; cssH = r.height;
    cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr);
    s = Math.min(cssW / W, cssH / H); ox = (cssW - W * s) / 2; oy = (cssH - H * s) / 2;
    base = layer(); drawBase(base.getContext('2d'));
    top = layer(); drawTop(top.getContext('2d'));
    bloom.width = Math.ceil(cv.width / 4); bloom.height = Math.ceil(cv.height / 4);
    draw();
  }
  function init(canvas) {
    cv = canvas; ctx = cv.getContext('2d');
    bloom = document.createElement('canvas'); bctx = bloom.getContext('2d');
    new ResizeObserver(() => resize()).observe(cv);
    resize();
  }
  return { init, layout, frame, idle, brightness, resize };
})();
