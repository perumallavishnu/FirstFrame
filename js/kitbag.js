/* kitbag.js: the shopping list as a Hairline figure (engine: js/vendor/hairline-kernel.js, unchanged).
   An open padded camera bag stands in the middle; the kit sits around it. Tap a piece and it arcs into the bag on
   the 700ms lift curve; when it lands the bag bulges and its rim dips and settles (a spring kick). A packed piece
   leaves a dashed outline on its spot: tap the outline to take it out. Tap the bag to mark the bag itself as owned.
   Rules leaned on: 01 (hit test on rest spots), 04 (the stroke is the only highlight), 06 (honest paint order),
   07/08 (one loop, tweens for which, a spring for the bulge), 10 (names go to the read-out). */
(function () {
  'use strict';
  const FF = (window.FF = window.FF || {});
  const K = (FF.kitbag = {});

  // world units; the bag stands on the origin. Spots run back to front so their paint order is honest.
  // laid out on an arc in screen terms (across = x - y, down = x + y), then sorted back to front (rule 06)
  const ITEMS = [
    { id: 'bat', name: 'Battery', x: -65, y: -40 },
    { id: 'prime', name: 'RF 50mm', x: -28, y: -73 },
    { id: 'tele', name: 'RF-S 55-210', x: 28, y: -82 },
    { id: 'sd', name: 'SD card', x: -80, y: 10 },
    { id: 'tripod', name: 'Tripod', x: -55, y: 65 },
    { id: 'strap', name: 'Strap', x: 80, y: -40 },
    { id: 'clean', name: 'Blower', x: 35, y: 65 },
  ].sort((a, b) => a.x + a.y - (b.x + b.y));
  const BW = 32, BD = 22, BH = 34, RIM = 3.2, BR = 9;

  K.mount = function (stage, opts) {
    const HL = window.HL;
    const { Cam, fit, proj, facing, unproj, rrect, circ, rings, prism, ringAt, run, hull, poly, open, seg, clamp, lerp,
      spring, stepS, tween, tset, tval, tdone, mk, solid, put, register, pointer, disposer } = HL;
    HL.inject(document);
    const bag = disposer();
    const have = Object.assign({}, opts.have || {});
    const svg = mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);
    const C = Cam(45, 0.5, 1.95);
    fit(C, [[-96, 10, 0], [-70, 82, 0], [96, -40, 0], [50, 82, 0], [28, -96, 40], [-28, -88, 16], [0, 0, BH + 26]], 200, 166);
    const P = proj(C), front = facing(C);
    const at = (ring, dx, dy) => ring.map((q) => ({ u: q.u + dx, v: q.v + dy, nu: q.nu, nv: q.nv }));

    /* ---- the bag: far half, contents, near half (rule 06) ---- */
    const g = mk('g', {}, svg);
    const ghosts = mk('g', {}, g), behind = mk('g', {}, g);
    const bagBack = solid(g), bagRimIn = mk('path', { class: 'nf' }, g), bagSeam = mk('path', { class: 'nf lo' }, g);
    const inside = mk('g', {}, g);
    const bagFront = mk('path', { class: 'fo' }, g), bagFrontEdge = mk('path', { class: 'nf sil' }, g), bagLip = mk('path', { class: 'nf' }, g);
    const bagZip = mk('path', { class: 'nf lo' }, g), handle = mk('path', { class: 'nf sil' }, g);
    const over = mk('g', {}, g);
    const bulge = spring(1, { k: 120, c: 9 });
    let drawnS = -1, mouthZ = BH;
    function drawBag(s) {
      if (Math.abs(s - drawnS) < 0.0004) return; drawnS = s;
      const w = BW * s, d = BD * (1 + (s - 1) * 0.8), hTop = BH - (s - 1) * 26;
      const outer = rrect(-w, -d, w, d, BR, 6), inner = rrect(-w + RIM, -d + RIM, w - RIM, d - RIM, BR - RIM, 6);
      bagBack.sil.setAttribute('d', poly(hull(ringAt(P, outer, 0).concat(ringAt(P, outer, hTop)))));
      bagBack.cr.setAttribute('d', '');
      bagRimIn.setAttribute('d', poly(ringAt(P, inner, hTop)));
      bagSeam.setAttribute('d', open(ringAt(P, run(inner, (q) => !front(q)), hTop - 9)));
      const LR = (pts) => (pts[0][0] <= pts[pts.length - 1][0] ? pts : pts.slice().reverse());
      const iF = LR(ringAt(P, run(inner, front), hTop)), oT = LR(ringAt(P, run(outer, front), hTop)), oB = LR(ringAt(P, run(outer, front), 0));
      bagFront.setAttribute('d', poly([...iF, oT[oT.length - 1], ...oB.slice().reverse(), oT[0]]));
      bagFrontEdge.setAttribute('d', open([oT[0], ...oB, oT[oT.length - 1]]));
      bagLip.setAttribute('d', open(oT));
      bagZip.setAttribute('d', open(LR(ringAt(P, run(rrect(-w + 1, -d + 1, w - 1, d - 1, BR - 1, 6), front), hTop * 0.55))));
      // a padded carry handle arching over the bag, side to side
      const arch = []; for (let k = 0; k <= 16; k++) { const t = k / 16; arch.push(P(lerp(-w * 0.55, w * 0.55, t), 0, hTop + Math.sin(Math.PI * t) * 20)); }
      handle.setAttribute('d', open(arch));
      mouthZ = hTop;
    }

    /* ---- the kit, each with the features that make it what it is ---- */
    function shape(it, ox, oy, oz) {
      const X = it.x + ox, Y = it.y + oy, cyl = (r, z0, z1, n) => { const o = circ(r, n || 28), i = circ(Math.max(0.6, r - 1.2), n || 28); return prism(P, front, at(o, X, Y), at(i, X, Y), oz + z0, oz + z1); };
      const box = (w, d, z0, z1, r, b) => { const [o, i] = rings(X - w, Y - d, X + w, Y + d, r, b); return prism(P, front, o, i, oz + z0, oz + z1); };
      const top = (r, z) => poly(ringAt(P, at(circ(r, 28), X, Y), oz + z));
      switch (it.id) {
        case 'sd': return { parts: [box(9, 12, 0, 2.2, 1.6, 0.8)], marks: [seg(P(X + 5, Y - 12, oz + 2.2), P(X + 9, Y - 8, oz + 2.2)), [0, 1, 2, 3].map((k) => seg(P(X - 7 + k * 3.4, Y + 10, oz + 2.2), P(X - 7 + k * 3.4, Y + 6.5, oz + 2.2))).join('')] };
        case 'bat': return { parts: [box(9, 12, 0, 9, 2.4, 1.2)], marks: [[0, 1, 2, 3].map((k) => seg(P(X - 5 + k * 3.3, Y - 12, oz + 6.5), P(X - 5 + k * 3.3, Y - 12, oz + 3))).join('')] };
        case 'prime': return { parts: [cyl(13, 0, 13)], marks: [top(9.5, 13), top(6, 13)] };
        case 'tele': return { parts: [cyl(11, 0, 34)], marks: [open(ringAt(P, at(run(circ(11, 28), front), X, Y), oz + 16)), open(ringAt(P, at(run(circ(11, 28), front), X, Y), oz + 25)), top(7, 34)] };
        case 'strap': return { parts: [box(16, 7, 0, 1.6, 6, 0.7)], marks: [poly(ringAt(P, rrect(X - 11, Y - 2.6, X + 11, Y + 2.6, 2.6, 4), oz + 1.6))] };
        case 'clean': return { parts: [cyl(9, 0, 13, 32), cyl(2.6, 13, 24, 16)], marks: [] };
        case 'tripod': { const ap = P(X, Y, oz + 30), legs = [0, 2.09, 4.19].map((a) => seg(ap, P(X + Math.cos(a) * 15, Y + Math.sin(a) * 15, oz))).join(''); return { parts: [cyl(4.5, 30, 34, 20)], marks: [legs] }; }
      }
      return { parts: [], marks: [] };
    }
    const objs = ITEMS.map((it) => {
      const grp = mk('g', {}, it.x + it.y < -40 ? behind : over);
      const parts = shape(it, 0, 0, 0).parts.map(() => solid(grp));
      const marks = mk('path', { class: 'nf lo' }, grp);
      const ghost = mk('path', { class: 'nf dash' }, ghosts);
      const [gr] = rings(it.x - 15, it.y - 15, it.x + 15, it.y + 15, 15, 1); ghost.setAttribute('d', poly(ringAt(P, gr, 0)));
      return { it, grp, parts, marks, ghost, p: tween(have[it.id] ? 1 : 0), lift: tween(0), home: it.x + it.y < -40 ? behind : over, landed: !!have[it.id], drawn: '' };
    });
    function place(o, now) {
      const p = tval(o.p, now), lf = tval(o.lift, now), it = o.it;
      const key = p.toFixed(4) + ',' + lf.toFixed(3); if (key === o.drawn) return; o.drawn = key;
      const mz = mouthZ;
      const ox = -it.x * p, oy = -it.y * p, oz = lerp(0, mz - 16, p) + Math.sin(Math.PI * Math.min(1, p)) * 34 + lf;
      const s = shape(it, ox, oy, oz);
      s.parts.forEach((pa, i) => put(o.parts[i], pa)); o.marks.setAttribute('d', s.marks.join(''));
      // above the rim it is drawn over the bag; once inside, behind the bag's near wall (rule 06)
      const target = p > 0.86 ? inside : p > 0.02 ? over : o.home; if (o.grp.parentNode !== target) target.appendChild(o.grp);
      o.ghost.style.display = p > 0.02 ? '' : 'none';
    }

    /* ---- one loop (rule 07) ---- */
    const L = register(stage, (dt, now) => {
      let moving = stepS(bulge, dt); drawBag(bulge.x);
      objs.forEach((o) => {
        place(o, now);
        if (!tdone(o.p, now) || !tdone(o.lift, now)) moving = true;
        else if (o.p.to === 1 && !o.landed) { o.landed = true; bulge.v += 1.6; moving = true; } // the catch
      });
      return moving;
    });
    bag.add(L.unregister);

    /* ---- pointer: picks by rest spots on the ground plane, never by what is drawn (rule 01) ---- */
    const read = opts.read || { textContent: '' };
    const count = () => ITEMS.filter((it) => have[it.id]).length + (have.bag ? 1 : 0);
    const label = (n) => n + ' · ' + count() + '/8';
    // each piece is tested on its own rest height (rule 01: parts stand at different heights), the bag on its rim
    const TOP = { sd: 2, bat: 9, prime: 13, tele: 30, strap: 2, clean: 18, tripod: 20 };
    function pick([sx, sy]) {
      let best = null, bd = 17;
      objs.forEach((o) => { for (const z of [0, TOP[o.it.id] / 2, TOP[o.it.id]]) { const [x, y] = unproj(C, sx, sy, z); const d = Math.hypot(x - o.it.x, y - o.it.y); if (d < bd) { bd = d; best = o; } } });
      if (best) return best;
      for (const z of [0, BH]) { const [x, y] = unproj(C, sx, sy, z); if (Math.abs(x) < BW + 2 && Math.abs(y) < BD + 2) return 'bag'; }
      return null;
    }
    let hot = null;
    function hover(h) {
      if (h === hot) return; hot = h; const now = performance.now();
      objs.forEach((o) => { const on = o === h; tset(o.lift, on && !have[o.it.id] ? 7 : 0, now); o.parts.forEach((pa) => pa.sil.classList.toggle('hi', on)); });
      bagBack.sil.classList.toggle('hi', h === 'bag' || h === null); bagLip.classList.toggle('hi', h === 'bag' || h === null);
      read.textContent = h === null ? 'rest · ' + count() + '/8' : h === 'bag' ? label('Bag') : label(h.it.name);
      L.wake();
    }
    function tap(h) {
      if (!h) return; const now = performance.now();
      if (h === 'bag') { have.bag = !have.bag; bulge.v += have.bag ? 1.2 : -0.6; }
      else { const id = h.it.id; have[id] = !have[id]; h.landed = false; tset(h.p, have[id] ? 1 : 0, now); tset(h.lift, 0, now); }
      read.textContent = h === 'bag' ? label('Bag') : label(h.it.name);
      if (opts.onChange) opts.onChange(Object.assign({}, have));
      L.wake();
    }
    bag.add(pointer(stage, { move: (pt) => hover(pick(pt)), down: (pt) => { const h = pick(pt); hover(h); tap(h); }, leave: () => hover(null) }));
    bag.add(() => svg.remove());
    drawBag(1); objs.forEach((o) => place(o, performance.now())); hover(null); hot = undefined; hover(null);
    return {
      set(next) { Object.assign(have, next); const now = performance.now(); objs.forEach((o) => { tset(o.p, have[o.it.id] ? 1 : 0, now); if (!have[o.it.id]) o.landed = false; }); L.wake(); },
      destroy: bag.dispose,
    };
  };
})();
