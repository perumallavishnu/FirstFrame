/* match.js: Shot Match, the exam. You see a photo the simulator took with hidden settings and recreate it.
   Level 1: one of aperture, shutter and ISO differs from the target. Level 2: two differ. Level 3: all three.
   The target is shot in M mode with Auto ISO (so it is correctly exposed), then the ISO is fixed and the frame
   is developed by the same engine as your own photos. Scoring compares settings in stops and explains each gap. */
(function () {
  'use strict';
  const FF = (window.FF = window.FF || {});
  const U = FF.ui, h = U.h, P = FF.phys;
  const X = (FF.match = {});

  // key order: the first key is the one that differs at level 1, the first two at level 2
  X.list = [
    { id: 'silk', title: 'Silk water', scene: 'water', stab: 'tripod', N: 16, t: 1, keys: ['t', 'N', 'iso'], skill: 'Long exposure',
      about: 'The water is smoothed into silk while the rocks stay crisp. Work out how long the shutter stayed open.' },
    { id: 'freeze', title: 'Every blade frozen', scene: 'fan', N: 4, t: 1 / 2000, keys: ['t', 'iso', 'N'], skill: 'Shutter speed',
      about: 'The fan blades are sharp at full speed. Freeze them the same way, with the same amount of grain.' },
    { id: 'lights', title: 'Soft café lights', scene: 'cafe', lens: 'prime', N: 1.8, t: 1 / 200, keys: ['N', 't', 'iso'], skill: 'Aperture',
      about: 'The string lights behind the cup melt into soft discs. Match how far the background is blurred.' },
    { id: 'car', title: 'Stop the car', scene: 'car', N: 5.6, t: 1 / 1000, keys: ['t', 'N', 'iso'], skill: 'Shutter speed',
      about: 'The passing car is caught without blur. Find the shutter speed and aperture that did it.' },
    { id: 'candle', title: 'By candlelight', scene: 'candle', lens: 'prime', N: 2, t: 1 / 60, keys: ['iso', 'N', 't'], skill: 'ISO',
      about: 'A hand-held photo in very little light. Match the brightness and the grain.' },
    { id: 'trails', title: 'Ribbons of traffic', scene: 'night', stab: 'tripod', N: 11, t: 10, keys: ['t', 'N', 'iso'], skill: 'Long exposure',
      about: 'Car lights drawn into long trails on a tripod. Work out the exposure time and aperture.' },
    { id: 'beach', title: 'Soft beach portrait', scene: 'portrait', lens: 'prime', N: 2, t: 1 / 1000, keys: ['N', 't', 'iso'], skill: 'Aperture',
      about: 'Real footage: her face is sharp and the town behind her has melted. Match how soft the background is.' },
    { id: 'panbike', title: 'Panned cyclist', scene: 'cyclist', N: 16, t: 1 / 30, pan: true, keys: ['t', 'N', 'iso'], skill: 'Panning',
      about: 'Real footage: the rider is sharp and the wall streaks. Pan with the subject and match the length of the streaks.' },
    { id: 'jets', title: 'Jets at 210 mm', scene: 'jet', lens: 'tele', f: 210, N: 8, t: 1 / 1600, keys: ['t', 'N', 'iso'], skill: 'Long lens',
      about: 'Real footage: the jets are crisp at full zoom. Find a shutter speed fast enough to beat hand shake.' }
  ];
  X.byId = (id) => X.list.find((c) => c.id === id);
  X.active = null; // { id, level, target: { N, t, iso, url, metrics } } (kept in memory only: the target image is rendered fresh)

  const store = U.store.get('match', {});
  const save = () => U.store.set('match', store);
  X.best = (id, level) => (store[id] && store[id][level]) || 0;

  const D = (type, payload) => FF.act.dispatch(type, payload, 'match');
  const idx = { N: (v) => P.apertureIndex(v), t: (v) => P.shutterIndex(v), iso: (v) => P.isoIndex(v) };
  const START = { N: 5.6, t: 1 / 125, iso: 400 };

  /* ----- target ----- */
  async function makeTarget(c) {
    D('match/setup', { scene: c.scene, lens: c.lens, f: c.f, pan: c.pan, stab: c.stab, aIdx: idx.N(c.N), tIdx: idx.t(c.t), iso: 'auto' });
    const e0 = FF.cam.eff;
    D('iso/set', { idx: e0.iIdx });                       // freeze the correct-exposure ISO
    const plan = FF.cam.plan();
    const canvas = await FF.cam.develop(plan, { w: 720, h: 480, passes: 6, ns: 48 });
    const shot = { plan, canvas };
    const metrics = FF.analyze(shot).metrics;
    return { N: plan.eff.N, t: plan.eff.t, iso: plan.eff.iso, url: canvas.toDataURL('image/jpeg', 0.88), metrics, lens: plan.state.lens, f: plan.cfg.f };
  }

  // the user's starting point: target values except the keys that differ at this level
  function startFor(c, level, tg) {
    const differ = level >= 3 ? ['N', 't', 'iso'] : c.keys.slice(0, level);
    const v = { N: tg.N, t: tg.t, iso: tg.iso };
    differ.forEach((k) => {
      let s = START[k];
      const gap = k === 'N' ? Math.abs(2 * Math.log2(s / tg.N)) : Math.abs(Math.log2(s / tg[k]));
      if (gap < 1.5) s = k === 'N' ? tg.N * (tg.N < 8 ? 2.8 : 0.35) : tg[k] * (k === 't' ? (tg.t < 1 / 60 ? 16 : 1 / 16) : (tg.iso < 800 ? 8 : 1 / 8));
      v[k] = s;
    });
    return { v, differ };
  }

  X.start = async function (id, level) {
    const c = X.byId(id); if (!c) return;
    if (!FF.Renderer || !FF.Renderer.ok) { U.toast('Shot Match needs WebGL 2, like the simulator.'); return; }
    if (FF.missions && FF.missions.active) FF.missions.quit();
    U.toast('Taking the target photo…');
    const target = await makeTarget(c);
    const st = startFor(c, level, target);
    D('match/setup', { scene: c.scene, lens: c.lens, f: c.f, pan: c.pan, stab: c.stab, aIdx: idx.N(st.v.N), tIdx: idx.t(st.v.t), iso: idx.iso(st.v.iso) });
    X.active = { id, level, target, differ: st.differ };
    if (location.hash === '#simulator') { FF.app.renderMissionBar(); FF.sim.refreshControls && FF.sim.refreshControls(); }
    else location.hash = 'simulator';
    setTimeout(() => { FF.sim.refreshControls && FF.sim.refreshControls(); FF.sim.setKnob && FF.sim.setKnob(); FF.app.renderMissionBar(); }, 80);
  };
  X.quit = function () { X.active = null; if (X.run) endRun(false); FF.app.renderMissionBar(); };

  /* ----- Challenge: six targets against the clock (after the Challenge mode in Canon's Outside of Auto) ----- */
  const ROUND_S = 120, HINT_S = 20, REVEAL_S = 40;
  X.run = null;
  let tick = null;
  X.startChallenge = function () {
    const ids = X.list.map((c) => c.id).sort(() => Math.random() - 0.5).slice(0, 6);
    X.run = { ids, i: 0, scores: [], deadline: 0, done: false };
    nextRound();
  };
  async function nextRound() {
    const R = X.run; if (!R) return;
    if (R.i >= R.ids.length) return endRun(true);
    await X.start(R.ids[R.i], 2);
    if (!X.run) return;
    R.deadline = Date.now() + ROUND_S * 1000; R.scored = false;
    clearInterval(tick); tick = setInterval(timer, 250);
  }
  function timer() {
    const R = X.run; if (!R) { clearInterval(tick); return; }
    const left = Math.max(0, Math.ceil((R.deadline - Date.now()) / 1000));
    document.querySelectorAll('.sm-timer').forEach((el) => { el.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'); el.classList.toggle('low', left <= 15); });
    if (left <= 0 && !R.scored) { R.scored = true; R.scores[R.i] = 0; U.toast('Time is up for this round.'); R.i++; if (FF.sim.closeReview) FF.sim.closeReview(); nextRound(); }
  }
  function endRun(finished) {
    const R = X.run; clearInterval(tick); X.run = null;
    if (!finished || !R) return;
    const sc = R.ids.map((id, k) => R.scores[k] || 0), total = sc.reduce((a, b) => a + b, 0), passed = sc.filter((s) => s >= 80).length;
    if (total > (store.challenge || 0)) { store.challenge = total; save(); }
    if (FF.progress && passed) FF.progress.add(15 * passed, 'Shot Match challenge');
    X.active = null; FF.app.renderMissionBar();
    const dlg = h('dialog', { class: 'sm-dialog sm-final', 'aria-label': 'Challenge result' },
      h('h3', null, 'Challenge complete: ' + passed + ' of ' + R.ids.length + ' passed'),
      h('p', { class: 'mono' }, total + ' / ' + (R.ids.length * 100) + ' points' + (total >= (store.challenge || 0) ? ' · your best' : ' · best ' + store.challenge)),
      h('ol', null, R.ids.map((id, k) => h('li', null, X.byId(id).title + ': ' + (R.scores[k] || 0) + '/100'))),
      h('form', { method: 'dialog' }, h('button', { class: 'btn primary', type: 'submit' }, 'Close')));
    document.body.append(dlg); dlg.addEventListener('close', () => dlg.remove()); dlg.showModal();
  }
  // a hint names the setting that is furthest off and which way to move it; a reveal shows one target value
  X.hint = function (reveal) {
    const A = X.active, R = X.run; if (!A || !R) return;
    const e = FF.cam.eff, tg = A.target;
    const gaps = { N: 2 * Math.log2(e.N / tg.N), t: Math.log2(e.t / tg.t), iso: Math.log2(e.iso / tg.iso) };
    const k = Object.keys(gaps).sort((a, b) => Math.abs(gaps[b]) - Math.abs(gaps[a]))[0], g = gaps[k];
    R.deadline -= (reveal ? REVEAL_S : HINT_S) * 1000;
    if (Math.abs(g) <= 1 / 3) { U.toast('All three settings are already within a third of a stop.'); return; }
    const name = { N: 'aperture', t: 'shutter speed', iso: 'ISO' }[k];
    if (reveal) U.toast('The target ' + name + ' is ' + (k === 'N' ? P.fmtAperture(tg.N) : k === 't' ? P.fmtShutter(tg.t) : 'ISO ' + Math.round(tg.iso)) + '.');
    else U.toast('Your ' + name + ' is furthest off: ' + (k === 'N' ? (g > 0 ? 'open it up (lower f-number).' : 'close it down (higher f-number).') : k === 't' ? (g > 0 ? 'use a faster speed.' : 'use a slower speed.') : (g > 0 ? 'lower it.' : 'raise it.')));
  };

  /* ----- scoring ----- */
  const thirds = (st) => { // 1.67 -> "1⅔"
    const n = Math.round(Math.abs(st) * 3), w = Math.floor(n / 3), r = n % 3;
    return (w ? String(w) : (r ? '' : '0')) + (r === 1 ? '⅓' : r === 2 ? '⅔' : '');
  };
  const stopWord = (st) => { const t = thirds(st); return t + (Math.abs(st) > 1.17 || Math.abs(st) < 0.17 ? ' stops' : ' stop'); };
  const part = (gap, zeroAt) => Math.max(0, Math.min(1, 1 - (Math.max(0, Math.abs(gap) - 1 / 3)) / (zeroAt - 1 / 3)));

  X.score = function (tg, e) {
    const dN = 2 * Math.log2(e.N / tg.N), dt = Math.log2(e.t / tg.t), di = Math.log2(e.iso / tg.iso);
    const dEV = dt + di - dN; // + means your photo is brighter
    const parts = [
      { key: 'ev', label: 'Brightness', v: part(dEV, 2), gap: dEV,
        say: Math.abs(dEV) <= 1 / 3 ? 'Brightness matches.' : 'Your photo is ' + stopWord(dEV) + (dEV > 0 ? ' brighter' : ' darker') + ' than the target.' },
      { key: 'N', label: 'Background blur (aperture)', v: part(dN, 3), gap: dN,
        say: Math.abs(dN) <= 1 / 3 ? 'Aperture matches, so the depth of field does too.'
          : dN > 0 ? 'Your aperture is ' + stopWord(dN) + ' smaller (higher f-number), so more of the scene is sharp. Open it up.'
            : 'Your aperture is ' + stopWord(dN) + ' wider (lower f-number), so the background is blurrier. Close it down.' },
      { key: 't', label: 'Motion (shutter speed)', v: part(dt, 4), gap: dt,
        say: Math.abs(dt) <= 1 / 3 ? 'Shutter speed matches, so movement looks the same.'
          : dt > 0 ? 'Your shutter stayed open ' + stopWord(dt) + ' longer, so moving parts blur more. Use a faster speed.'
            : 'Your shutter was ' + stopWord(dt) + ' faster, so movement is frozen more than in the target. Use a slower speed.' },
      { key: 'iso', label: 'Grain (ISO)', v: part(di, 4), gap: di,
        say: Math.abs(di) <= 1 / 3 ? 'ISO matches, so the grain does too.'
          : di > 0 ? 'Your ISO is ' + stopWord(di) + ' higher, so there is more grain. Lower it.'
            : 'Your ISO is ' + stopWord(di) + ' lower, so there is less grain than the target. Raise it.' }
    ];
    const total = Math.round(parts.reduce((a, p) => a + p.v * 25, 0));
    return { parts, total, stars: total >= 97 ? 3 : total >= 90 ? 2 : total >= 80 ? 1 : 0 };
  };

  /* ----- review panel (called by the review screen) ----- */
  X.evaluate = function (shot) {
    const A = X.active; if (!A) return null;
    const c = X.byId(A.id), tg = A.target, pl = shot.plan, e = pl.eff;
    if (pl.state.scene !== c.scene) return h('div', { class: 'callout small' }, 'Shot Match "' + c.title + '" uses the ' + FF.sceneById(c.scene).name + ' scene.');
    const r = X.score(tg, e);
    const prev = X.best(A.id, A.level);
    if (r.total > prev) { store[A.id] = store[A.id] || {}; store[A.id][A.level] = r.total; save(); if (r.stars && FF.progress) FF.progress.add(10 * r.stars + (prev ? 0 : 20), 'Shot Match level ' + A.level); }
    const lensNote = pl.state.lens !== tg.lens ? h('p', { class: 'small muted' }, 'You changed the lens. The target used the ' + FF.lensById(tg.lens).short + '.') : null;
    const bar = (p) => h('div', { class: 'sm-part' },
      h('div', { class: 'sm-part-head' }, h('span', null, p.label), h('span', { class: 'mono' }, Math.round(p.v * 25) + ' / 25')),
      h('div', { class: 'sm-bar' }, h('span', { style: { width: Math.round(p.v * 100) + '%' } })),
      h('p', null, p.say));
    const fmt = { N: (v) => P.fmtAperture(v), t: (v) => P.fmtShutter(v), iso: (v) => 'ISO ' + Math.round(v) };
    const row = (k, label) => h('tr', { class: Math.abs(k === 'N' ? 2 * Math.log2(e.N / tg.N) : Math.log2(e[k] / tg[k])) <= 1 / 3 ? 'ok' : '' }, h('th', null, label), h('td', { class: 'mono' }, fmt[k](tg[k])), h('td', { class: 'mono' }, fmt[k](e[k])));
    const R = X.run;
    if (R && !R.scored) { R.scored = true; R.scores[R.i] = Date.now() <= R.deadline ? r.total : 0; }
    const next = R ? h('button', { class: 'btn primary', type: 'button', onclick: () => { FF.sim.closeReview(); R.i++; nextRound(); } }, R.i + 1 < R.ids.length ? 'Next round (' + (R.i + 2) + ' of ' + R.ids.length + ')' : 'See the result')
      : A.level < 3 ? h('button', { class: 'btn primary', type: 'button', onclick: () => { FF.sim.closeReview(); X.start(A.id, A.level + 1); } }, 'Level ' + (A.level + 1)) : null;
    return h('section', { class: 'sm-result', 'aria-label': 'Shot Match result' },
      h('div', { class: 'sm-result-head' }, h('h4', null, 'Shot Match: ' + c.title), h('span', { class: 'sm-total mono' }, r.total + '/100')),
      h('div', { class: 'sm-pair' }, h('figure', null, h('img', { src: tg.url, alt: 'Target photo', width: 720, height: 480 }), h('figcaption', null, 'Target')), h('figure', null, h('img', { src: shot.thumb, alt: 'Your photo', width: 360, height: 240 }), h('figcaption', null, 'Yours'))),
      h('p', { class: 'sm-verdict' }, r.stars ? 'Passed at level ' + A.level + (r.stars > 1 ? ', ' + (r.stars === 3 ? 'an exact match.' : 'very close.') : '.') : 'Not a match yet. 80 passes.'),
      r.parts.map(bar), lensNote,
      h('table', { class: 'sm-reveal' }, h('thead', null, h('tr', null, h('th', null, ''), h('th', null, 'Target'), h('th', null, 'Yours'))), h('tbody', null, row('N', 'Aperture'), row('t', 'Shutter'), row('iso', 'ISO'))),
      h('div', { class: 'row' }, R ? null : h('button', { class: 'btn', type: 'button', onclick: () => FF.sim.closeReview() }, 'Try again'), next));
  };

  /* ----- bar shown above the simulator while a match is running ----- */
  X.bar = function () {
    const A = X.active; if (!A) return null;
    const c = X.byId(A.id), names = { N: 'aperture', t: 'shutter speed', iso: 'ISO' };
    const differ = A.differ.map((k) => names[k]);
    const big = h('dialog', { class: 'sm-dialog', 'aria-label': 'Target photo' }, h('img', { src: A.target.url, alt: 'Target photo', width: 720, height: 480 }), h('form', { method: 'dialog' }, h('button', { class: 'btn', type: 'submit' }, 'Close')));
    return h('div', { class: 'sm-bar-run' },
      h('button', { class: 'sm-thumb', type: 'button', 'aria-label': 'Show the target photo larger', onclick: () => big.showModal() }, h('img', { src: A.target.url, alt: '', width: 120, height: 80 })),
      h('div', { class: 'sm-bar-text' }, h('b', null, 'Shot Match · ' + c.title + ' · level ' + A.level),
        h('span', { class: 'small' }, 'Match the target in M mode. ' + (A.level >= 3 ? 'Aperture, shutter speed and ISO all differ.' : 'What differs: ' + differ.join(' and ') + '.') + ' Then take the photo.')),
      X.run ? h('div', { class: 'sm-run' }, h('span', { class: 'sm-timer mono', 'aria-live': 'off' }, '–:––'), h('span', { class: 'small mono' }, 'Round ' + (X.run.i + 1) + ' of ' + X.run.ids.length),
        h('button', { class: 'btn sm', type: 'button', title: 'Costs ' + HINT_S + ' seconds', onclick: () => X.hint(false) }, 'Hint −' + HINT_S + ' s'),
        h('button', { class: 'btn sm', type: 'button', title: 'Costs ' + REVEAL_S + ' seconds', onclick: () => X.hint(true) }, 'Reveal one −' + REVEAL_S + ' s')) : null,
      h('button', { class: 'btn sm', type: 'button', onclick: X.quit }, 'End'), big);
  };

  /* ----- page ----- */
  X.renderPage = function (root) {
    const lv = (c, n) => {
      const b = X.best(c.id, n);
      return h('button', { class: 'sm-level' + (b >= 80 ? ' passed' : ''), type: 'button', onclick: () => X.start(c.id, n), 'aria-label': c.title + ', level ' + n + (b ? ', best ' + b : '') },
        h('span', null, 'Level ' + n), h('span', { class: 'mono' }, b ? b + '/100' : n === 1 ? 'One setting' : n === 2 ? 'Two settings' : 'All three'));
    };
    root.replaceChildren(
      h('div', { class: 'page-head' }, h('h1', null, 'Shot Match'),
        h('p', { class: 'lead' }, 'The simulator takes a photo with hidden settings. You get the same scene and the same lens, and you recreate the photo with aperture, shutter speed and ISO. It is the closest thing to reading a real photo and knowing how it was made.')),
      h('ol', { class: 'sm-how' },
        h('li', null, h('b', null, 'Level 1'), ' One setting differs from the target. Find which, and fix it.'),
        h('li', null, h('b', null, 'Level 2'), ' Two settings differ.'),
        h('li', null, h('b', null, 'Level 3'), ' You start from scratch. All three differ.')),
      h('section', { class: 'sm-challenge' }, h('div', null, h('h2', null, 'Challenge'), h('p', null, 'Six random targets at level 2, ' + (ROUND_S / 60) + ' minutes each. A hint costs ' + HINT_S + ' seconds and revealing a setting costs ' + REVEAL_S + '. One attempt per round.'), store.challenge ? h('p', { class: 'small mono' }, 'Best: ' + store.challenge + ' / 600') : null),
        h('button', { class: 'btn primary', type: 'button', onclick: () => X.startChallenge() }, 'Start the challenge')),
      h('p', { class: 'small muted' }, 'Scoring: brightness, background blur, motion and grain are 25 points each. 80 passes, 90 is very close, 97 or more is an exact match. The target’s settings are shown after every attempt.'),
      h('div', { class: 'sm-list' }, X.list.map((c) => h('article', { class: 'sm-item' },
        h('div', { class: 'sm-item-text' }, h('h2', null, c.title), h('p', null, c.about), h('p', { class: 'small muted' }, FF.sceneById(c.scene).name + ' · ' + c.skill + (c.lens ? ' · ' + FF.lensById(c.lens).short : '') + (c.stab === 'tripod' ? ' · tripod' : ''))),
        h('div', { class: 'sm-levels' }, [1, 2, 3].map((n) => lv(c, n)))))));
  };
})();
