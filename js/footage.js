/* footage.js: real video scenes for the simulator.
   Each clip is a fixed-camera (or panning) recording. It becomes a three.js surface shaped by a depth map, so the
   same thin-lens renderer (render3d.js) photographs it: depth of field comes from real distances, camera shake and
   panning from turning the camera, and motion blur from averaging the real video frames that fall inside the
   exposure. Live view uses a ring of the most recent frames; a still capture first gathers the exact frames for
   its shutter time (prepare), the way a sensor collects light for as long as the shutter is open.
   Video highlights are clipped at white, so very bright pixels (flames, headlights, sun on water) are expanded
   back towards their real brightness (inverse tone mapping) before they are averaged. */
(function () {
  'use strict';
  const FF = (window.FF = window.FF || {});
  const PEX = 'https://www.pexels.com/video/';

  // minF: focal length (mm, APS-C) at which the clip fills the frame. cct: white balance the footage was graded for.
  // depth: [near m, far m] mapped from the depth map, or a single number for a flat scene. speed: subject speed m/s
  // across the frame (negative = right to left). itm: highlight expansion (how many times brighter clipped white really was).
  FF.FOOTAGE = {
    water: { minF: 18, cct: 6200, depth: [4, 40], itm: 3, speed: 5, fps: 25, credit: 'Tom Fisk', page: PEX + 'a-water-fall-cascading-down-a-big-rock-formation-2920545/', subjBox: [0.05, 0.0, 0.45, 1.0] },
    candle: { minF: 35, cct: 2000, depth: [0.5, 3], itm: 12, speed: 0, fps: 25, credit: 'Pexels contributor', page: PEX + 'a-lighted-candle-glowing-in-the-dark-8773961/', subjBox: [0.4, 0.2, 0.6, 1.0] },
    night: { minF: 18, cct: 3400, depth: [6, 80], itm: 14, speed: 12, fps: 25, credit: 'Pexels contributor', page: PEX + 'night-traffic-in-vietnamese-city-10388074/', subjBox: [0.0, 0.55, 1.0, 1.0] },
    cyclist: { minF: 24, cct: 6000, depth: 5, itm: 2, speed: -2.1, fps: 50, still: 1.0, credit: 'Pexels contributor', page: PEX + 'man-in-denim-jacket-riding-his-fixie-bicycle-passing-by-5911716/', subjBox: [0.2, 0.3, 0.8, 1.0] },
    jet: { minF: 60, cct: 5800, depth: 350, itm: 3, speed: 0, fps: 60, credit: 'Pexels contributor', page: PEX + 'aerobatic-jet-team-performing-air-show-31403537/', subjBox: [0.0, 0.3, 1.0, 0.7] },
    portrait: { minF: 35, cct: 5800, depth: [1.2, 60], itm: 2, speed: 0, fps: 24, credit: 'Pexels contributor', page: PEX + 'close-up-video-of-a-woman-looking-at-camera-4929518/', subjBox: [0.32, 0.0, 0.68, 1.0] }
  };

  const F = (FF.footage = { clips: {} });
  const RING = 16, LW = 640, LH = 360, CW = 960, CH = 540;

  /* highlight-expanding sRGB -> linear, shared by the CPU (capture) and GPU (live) paths */
  const lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const ITM0 = 0.86;   // only near-white pixels are expanded
  const itmLin = (v, k) => lin(v) * (v > ITM0 ? 1 + k * Math.pow((v - ITM0) / (1 - ITM0), 4) : 1);

  function clip(id) {
    if (F.clips[id]) return F.clips[id];
    const meta = FF.FOOTAGE[id], v = document.createElement('video');
    v.src = 'assets/footage/' + id + '.mp4'; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', '');
    const c = { id, meta, video: v, ring: [], head: -1, frames: 0, slices: null, busy: false };
    for (let i = 0; i < RING; i++) { const cv = document.createElement('canvas'); cv.width = LW; cv.height = LH; c.ring.push({ cv, ctx: cv.getContext('2d'), t: -1, tex: null }); }
    c.ready = new Promise((res) => { v.addEventListener('loadeddata', () => res(true), { once: true }); v.addEventListener('error', () => res(false), { once: true }); });
    const grab = () => {
      if (c.busy || v.readyState < 2) return;
      const k = (c.head + 1) % RING, slot = c.ring[k];
      slot.ctx.drawImage(v, 0, 0, LW, LH); slot.t = performance.now() / 1000; if (slot.tex) slot.tex.needsUpdate = true;
      c.head = k; c.frames++;
    };
    const loop = () => {
      const want = F.activeId === id && FF.sim && FF.sim.active && !c.busy;
      if (want && v.paused) v.play().catch(() => {});
      if (!want && !v.paused && !c.busy) v.pause();
      if (v.currentTime !== c.lastT) { grab(); c.lastT = v.currentTime; }   // only new frames enter the ring
      if (v.requestVideoFrameCallback && !v.paused) v.requestVideoFrameCallback(loop); else setTimeout(loop, v.paused ? 250 : 1000 / meta.fps);
    };
    c.ready.then((ok) => { if (ok) { grab(); loop(); FF.Render3D && FF.Render3D.onAsset && FF.Render3D.onAsset(id); } });
    v.load();
    return (F.clips[id] = c);
  }
  F.clip = clip;
  F.setActive = function (id) {
    F.activeId = FF.FOOTAGE[id] ? id : null;
    if (F.activeId) clip(id);
    Object.values(F.clips).forEach((c) => { if (c.id !== F.activeId && !c.video.paused) c.video.pause(); });
  };

  function seek(v, t) {
    return new Promise((res) => {
      if (Math.abs(v.currentTime - t) < 1e-4 && v.readyState >= 2) return res();
      let done = false; const fin = () => { if (!done) { done = true; res(); } };
      v.addEventListener('seeked', fin, { once: true }); setTimeout(fin, 1500); v.currentTime = t;
    });
  }

  /* Gather the real frames that fall inside this exposure into up to 8 time slices (average of each slice). */
  F.prepare = async function (plan, onProgress) {
    const sc = FF.sceneById(plan.cfg.scene); if (!sc || !sc.footage || !window.THREE) return;
    const c = clip(sc.id); if (!(await c.ready)) return;
    const v = c.video, meta = c.meta, dur = v.duration || 1, T = plan.cfg.T;
    const n = Math.max(1, Math.round(T * meta.fps)), G = Math.min(n, 96), S = Math.min(G, 8);
    c.busy = true; const wasPaused = v.paused; v.pause();
    const start = (F.activeId === sc.id && FF.sim && FF.sim.active) ? v.currentTime : (meta.still != null ? meta.still : v.currentTime), cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    const lut = new Float32Array(256); for (let i = 0; i < 256; i++) lut[i] = itmLin(i / 255, meta.itm);
    const acc = [], cnt = new Array(S).fill(0); for (let s = 0; s < S; s++) acc.push(new Float32Array(CW * CH * 4));
    for (let g = 0; g < G; g++) {
      const t = (start + (g * n / G) / meta.fps) % Math.max(0.05, dur - 0.5 / meta.fps);
      await seek(v, t); ctx.drawImage(v, 0, 0, CW, CH);
      const d = ctx.getImageData(0, 0, CW, CH).data, s = Math.min(S - 1, Math.floor(g * S / G)), a = acc[s];
      for (let i = 0; i < d.length; i += 4) { a[i] += lut[d[i]]; a[i + 1] += lut[d[i + 1]]; a[i + 2] += lut[d[i + 2]]; }
      cnt[s]++; if (onProgress) onProgress((g + 1) / G);
    }
    const T3 = window.THREE;
    if (c.slices) c.slices.tex.forEach((x) => x.dispose());
    const tex = acc.map((a, s) => {
      const k = 1 / Math.max(1, cnt[s]); for (let i = 0; i < a.length; i += 4) { a[i] *= k; a[i + 1] *= k; a[i + 2] *= k; a[i + 3] = 1; }
      // flip rows: canvas is top-down, textures are bottom-up
      const fl = new Float32Array(a.length), row = CW * 4; for (let y = 0; y < CH; y++) fl.set(a.subarray(y * row, (y + 1) * row), (CH - 1 - y) * row);
      const t3 = new T3.DataTexture(fl, CW, CH, T3.RGBAFormat, T3.FloatType); t3.minFilter = t3.magFilter = T3.LinearFilter; t3.needsUpdate = true; return t3;
    });
    c.slices = { tex, S, t0: plan.cfg.t0, T, n };
    await seek(v, (start + n / meta.fps) % dur); c.busy = false; if (!wasPaused) v.play().catch(() => {});
  };
  F.release = function (plan) { const sc = plan && FF.sceneById(plan.cfg.scene); const c = sc && F.clips[sc.id]; if (c && c.slices) { c.slices.tex.forEach((x) => x.dispose()); c.slices = null; } };

  /* ---- the three.js scene the lens renderer photographs ---- */
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const FS = [
    'uniform sampler2D uTex; uniform float uLinear; uniform float uItm; uniform vec3 uTint; uniform vec2 uShift; varying vec2 vUv;',
    'vec3 lin3(vec3 v){ return mix(v / 12.92, pow((v + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), v)); }',
    'void main(){ vec3 c = texture2D(uTex, vUv - uShift).rgb;',
    '  if (uLinear < 0.5) { vec3 x = clamp((c - 0.86) / 0.14, 0.0, 1.0); c = lin3(c) * (1.0 + uItm * x * x * x * x); }',
    '  gl_FragColor = vec4(c * uTint / 0.18, 1.0); }'
  ].join('\n');

  F.builder = function (id) {
    if (!FF.FOOTAGE[id]) return null;
    return function (T3) {
      const P = FF.phys, meta = FF.FOOTAGE[id], c = clip(id), S = P.SENSOR;
      const scene = new T3.Scene(); scene.background = new T3.Color(0.004, 0.004, 0.005);
      const tanV = (S.h / 2) / meta.minF, tanH = tanV * 16 / 9, GX = 160, GY = 90;
      const geo = new T3.PlaneGeometry(1, 1, GX, GY), pos = geo.attributes.position, uv = geo.attributes.uv;
      const flatD = typeof meta.depth === 'number' ? meta.depth : null;
      const place = (inv) => {   // inv: (u, v) -> 0 far .. 1 near
        for (let i = 0; i < pos.count; i++) {
          const u = uv.getX(i), vv = uv.getY(i);
          let d = flatD;
          if (d == null) { const q = inv(u, 1 - vv), n = meta.depth[0], f = meta.depth[1]; d = 1 / (q * (1 / n - 1 / f) + 1 / f); }
          pos.setXYZ(i, (u - 0.5) * 2 * tanH * d, (vv - 0.5) * 2 * tanV * d, -d);
        }
        pos.needsUpdate = true; geo.computeBoundingBox(); geo.computeBoundingSphere();
      };
      place(() => 0.5);
      if (flatD == null) {
        const img = new Image(); img.onload = () => {
          const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const x = cv.getContext('2d'); x.drawImage(img, 0, 0);
          const d = x.getImageData(0, 0, cv.width, cv.height).data, W = cv.width, H = cv.height;
          place((u, v) => { const px = Math.min(W - 1, Math.max(0, Math.round(u * (W - 1)))), py = Math.min(H - 1, Math.max(0, Math.round(v * (H - 1)))); return d[(py * W + px) * 4] / 255; });
          FF.Render3D && FF.Render3D.onAsset && FF.Render3D.onAsset(id);
        };
        img.src = 'assets/footage/' + id + '_depth.png';
      }
      const g = P.wbGains(meta.cct), tint = new T3.Vector3(1 / g[0], 1 / g[1], 1 / g[2]);
      const m = Math.max(tint.x, tint.y, tint.z); tint.multiplyScalar(1 / m);
      const mat = new T3.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uTex: { value: null }, uLinear: { value: 0 }, uItm: { value: meta.itm }, uTint: { value: tint }, uShift: { value: new T3.Vector2() } }, side: T3.DoubleSide });
      const mesh = new T3.Mesh(geo, mat); mesh.frustumCulled = false; scene.add(mesh);
      // poster until the video has frames
      const poster = new T3.TextureLoader().load('assets/footage/' + id + '.jpg', () => FF.Render3D && FF.Render3D.onAsset && FF.Render3D.onAsset(id));
      poster.colorSpace = T3.NoColorSpace;
      c.ring.forEach((r) => { r.tex = new T3.CanvasTexture(r.cv); r.tex.colorSpace = T3.NoColorSpace; r.tex.minFilter = T3.LinearFilter; r.tex.generateMipmaps = false; });
      // subject proxy for the meter and autofocus (invisible box over where the subject sits)
      const b = meta.subjBox, dS = flatD || FF.sceneById(id).subj.def;
      const proxy = new T3.Mesh(new T3.BoxGeometry((b[2] - b[0]) * 2 * tanH * dS, (b[3] - b[1]) * 2 * tanV * dS, 0.2), new T3.MeshBasicMaterial());
      proxy.position.set(((b[0] + b[2]) / 2 - 0.5) * 2 * tanH * dS, (0.5 - (b[1] + b[3]) / 2) * 2 * tanV * dS, -dS); proxy.visible = false; scene.add(proxy);
      // Video is a series of instants. When you pan with a moving subject, each frame is slid by the subject's own
      // motion between frames, so the subject keeps pace with the turning camera instead of jumping frame to frame.
      let dtFrame = 0;
      const pick = (tt, p) => {
        const sl = c.slices;
        if (sl && Math.abs(sl.t0 - p.t0) < 1e-6 && Math.abs(sl.T - p.T) < 1e-9) {
          mat.uniforms.uLinear.value = 1;
          const s = Math.min(sl.S - 1, Math.max(0, Math.floor((tt - p.t0) / p.T * sl.S))), per = sl.n / sl.S;
          dtFrame = (tt - p.t0) - (s * per + (per - 1) / 2) / meta.fps; return sl.tex[s];
        }
        mat.uniforms.uLinear.value = 0;
        if (c.head < 0) { dtFrame = 0; return poster; }
        // live view: the exposure ends at the newest frame; older samples reach back through the ring
        const back = Math.round((p.t0 + p.T - tt) * meta.fps), k = Math.min(Math.min(RING, c.frames) - 1, Math.max(0, back));
        dtFrame = tt - (p.t0 + p.T - k / meta.fps);
        return c.ring[(c.head - k + RING * 4) % RING].tex;
      };
      const update = (tt, p) => {
        mat.uniforms.uTex.value = pick(tt, p);
        const vu = p.panRate ? meta.speed / Math.max(0.1, p.subjD) / (2 * tanH) : 0;   // subject speed in frame widths per second
        mat.uniforms.uShift.value.set(vu * dtFrame, 0);
      };
      return { scene, lights: [], subjects: [{ obj: proxy, id: 1 }], eye: [0, 0, 0], pitch: 0, update };
    };
  };
})();
