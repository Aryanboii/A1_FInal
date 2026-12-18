/* 3D renderer for the plot explorer (Three.js, self-hosted in /assets/vendor/three). Loaded lazily. */
import * as THREE from "../vendor/three/three.module.min.js";
import { OrbitControls } from "../vendor/three/OrbitControls.js";
import { mergeGeometries } from "../vendor/three/BufferGeometryUtils.js";
import { addLandmarks } from "./plot-landmarks-v1.js";

const H = 1.4, SEL = 3.2;                       // plot height / extra lift of the selected plot (feet)
const rnd = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const inside = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; };

export function create3D(el, data, hooks = {}) {
  const S = 1 / data.meta.pxPerFt, plots = data.plots, N = plots.length;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const p of plots) for (const [x, y] of p.polygon) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  x0 = Math.min(x0, data.mainRoad.x[0]); x1 = Math.max(x1, data.mainRoad.x[1]); y0 = Math.min(y0, data.mainRoad.y[0]);
  const CX = (x0 + x1) / 2, CY = (y0 + y1) / 2, HW = (x1 - x0) * S / 2, HD = (y1 - y0) * S / 2;
  const P = (x, y) => [(x - CX) * S, (y - CY) * S];
  const shapeOf = pts => new THREE.Shape(pts.map(([x, y]) => { const [wx, wz] = P(x, y); return new THREE.Vector2(wx, -wz); }));
  const flat = (g, y) => { g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });   // throws when WebGL is unavailable
  const small = Math.min(el.clientWidth || 800, el.clientHeight || 600) < 520;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement; canvas.style.cssText = "display:block;width:100%;height:100%;outline:none";
  canvas.setAttribute("aria-label", "Interactive 3D layout of Shri Ram Enclave. Use the plot list for a keyboard-accessible alternative."); canvas.setAttribute("role", "img");
  el.appendChild(canvas);

  const scene = new THREE.Scene(); scene.background = new THREE.Color("#e9efdc"); scene.fog = new THREE.Fog("#e9efdc", 7600, 11600);
  const camera = new THREE.PerspectiveCamera(32, 1, 20, 14000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfd8c0, 2.1));
  const sun = new THREE.DirectionalLight(0xfff1de, 2.2); sun.position.set(-520, 760, 430); sun.castShadow = true;
  const sc = sun.shadow.camera; sc.left = -HW * 1.15; sc.right = HW * 1.15; sc.top = HD * 1.2; sc.bottom = -HD * 1.2; sc.near = 50; sc.far = 2200;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.4; scene.add(sun);

  const disposables = [];
  const mk = (geo, mat, o = {}) => { const m = new THREE.Mesh(geo, mat); Object.assign(m, o); disposables.push(geo, mat); scene.add(m); return m; };
  const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });

  /* ---- ground, site, tail ---- */
  mk(flat(new THREE.CircleGeometry(7600, 72), -0.3), lam("#e9efdc"), { receiveShadow: true });
  mk(flat(new THREE.ShapeGeometry(shapeOf(data.site.boundary)), -0.12), lam("#d8e4c6"), { receiveShadow: true });
  mk(flat(new THREE.ShapeGeometry(shapeOf(data.site.tail)), -0.06), lam("#e9eedd"), { receiveShadow: true });

  /* ---- roads ---- */
  const RC = { 30: "#4b4e56", 24: "#575b64", 22: "#61656e" };
  const hBands = [], vCentre = [];
  for (const r of data.roads) {
    const gs = [];
    for (const poly of r.polygons) {
      const sh = shapeOf(poly[0]); sh.holes = poly.slice(1).map(h => shapeOf(h));
      gs.push(flat(new THREE.ShapeGeometry(sh), 0.1));
      const xs = poly[0].map(p => p[0]), ys = poly[0].map(p => p[1]);
      const bb = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      if (bb[1] - bb[0] > bb[3] - bb[2]) { const [, z0] = P(0, bb[2]), [, z1] = P(0, bb[3]); hBands.push({ x0: P(bb[0], 0)[0], x1: P(bb[1], 0)[0], z: (z0 + z1) / 2, z0, z1, w: r.widthFt }); }
      else { const [, a] = P(0, bb[2]), [, b] = P(0, bb[3]); vCentre.push({ x: P((bb[0] + bb[1]) / 2, 0)[0], z0: a, z1: b }); }
    }
    if (gs.length) { const g = mergeGeometries(gs, false); gs.forEach(x => x.dispose()); mk(g, lam(RC[r.widthFt]), { receiveShadow: true }); }
  }
  const mr = data.mainRoad, [mx0, mz0] = P(mr.x[0], mr.y[0]), [mx1, mz1] = P(mr.x[1], mr.y[1]);
  mk(flat(new THREE.PlaneGeometry(mx1 - mx0, mz1 - mz0).translate((mx0 + mx1) / 2, -(mz0 + mz1) / 2, 0), 0.1), lam("#43464e"), { receiveShadow: true });
  /* centre-line dashes */
  const dashes = [];
  for (const b of hBands) for (let x = b.x0 + 8; x < b.x1 - 8; x += 15) { if (vCentre.some(v => Math.abs(x - v.x) < 22)) continue; dashes.push([x, b.z, 0]); }
  for (const v of vCentre) for (let z = v.z0 + 10; z < v.z1 - 10; z += 15) { if (hBands.some(b => z > b.z0 - 3 && z < b.z1 + 3)) continue; dashes.push([v.x, z, 1]); }
  for (let x = mx0 + 10; x < mx1 - 10; x += 16) dashes.push([x, (mz0 + mz1) / 2, 0]);
  const dg = new THREE.BoxGeometry(7, 0.06, 0.45), dm = new THREE.MeshBasicMaterial({ color: "#e8e2d4" }); disposables.push(dg, dm);
  const dI = new THREE.InstancedMesh(dg, dm, dashes.length), tmp = new THREE.Object3D();
  dashes.forEach(([x, z, v], i) => { tmp.position.set(x, 0.16, z); tmp.rotation.set(0, v ? Math.PI / 2 : 0, 0); tmp.updateMatrix(); dI.setMatrixAt(i, tmp.matrix); }); scene.add(dI);

  /* ---- plots: one merged mesh, vertex colours, picking by vertex range ---- */
  const geos = [], ranges = [], pidOf = [];
  let vcount = 0;
  plots.forEach((p, i) => {
    const g = new THREE.ExtrudeGeometry(shapeOf(p.polygon), { depth: H, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    const n = g.attributes.position.count;
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    ranges.push([vcount, n]); vcount += n; geos.push(g);
  });
  const plotGeo = mergeGeometries(geos, false); geos.forEach(g => g.dispose());
  const pidArr = new Uint16Array(vcount), shade = new Float32Array(vcount), nrm = plotGeo.attributes.normal.array;
  ranges.forEach(([s, n], i) => { for (let v = s; v < s + n; v++) { pidArr[v] = i; shade[v] = Math.abs(nrm[v * 3 + 1]) > 0.5 ? 1 : 0.84; } });
  const plotMesh = mk(plotGeo, lam("#ffffff", { vertexColors: true }), { castShadow: true, receiveShadow: true });
  const colArr = plotGeo.attributes.color.array, baseC = plots.map(p => new THREE.Color(p.color)), DIM = new THREE.Color("#ebe6de");
  let styleOf = () => "normal", hov = -1, sel = -1;
  const labelCol = plots.map(() => new THREE.Color("#1d1612"));
  let labelGeo, labelColArr;
  function paintAll() {
    for (let i = 0; i < N; i++) {
      const st = styleOf(plots[i]), c = baseC[i].clone();
      if (st === "dim") c.lerp(DIM, 0.8);
      if (i === hov && i !== sel) c.lerp(new THREE.Color("#ffffff"), 0.38);
      if (i === sel) c.lerp(DIM, 0.55);
      const [s, n] = ranges[i];
      for (let v = s; v < s + n; v++) { const k = shade[v]; colArr[v * 3] = c.r * k; colArr[v * 3 + 1] = c.g * k; colArr[v * 3 + 2] = c.b * k; }
      const lc = st === "dim" ? "#c4bdb4" : "#1d1612";
      for (let q = 0; q < 4; q++) { const c2 = new THREE.Color(lc); labelColArr[(i * 4 + q) * 3] = c2.r; labelColArr[(i * 4 + q) * 3 + 1] = c2.g; labelColArr[(i * 4 + q) * 3 + 2] = c2.b; }
    }
    plotGeo.attributes.color.needsUpdate = true; if (labelGeo) labelGeo.attributes.color.needsUpdate = true; invalidate();
  }

  /* outlines as flat ribbons (stay visible at every zoom level) */
  function ribbonGeo(polys, w, y) {
    const pos = [];
    for (const poly of polys) for (let i = 0; i < poly.length; i++) {
      const [ax, az] = P(...poly[i]), [bx, bz] = P(...poly[(i + 1) % poly.length]);
      const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, nx = -uz * w / 2, nz = ux * w / 2, ex = ux * w / 2, ez = uz * w / 2;
      const A = [ax - ex + nx, y, az - ez + nz], B = [ax - ex - nx, y, az - ez - nz], C = [bx + ex - nx, y, bz + ez - nz], D = [bx + ex + nx, y, bz + ez + nz];
      pos.push(...A, ...B, ...C, ...A, ...C, ...D);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); return g;
  }
  const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, ...o });
  mk(ribbonGeo(plots.map(p => p.polygon), 0.85, H + 0.04), basic("#4d433c"));

  /* labels: one canvas atlas, one merged quad mesh, tinted with vertex colours */
  const cols = 16, cw = 128, ch = 64, rows = Math.ceil(N / cols);
  const atlas = document.createElement("canvas"); atlas.width = cols * cw; atlas.height = rows * ch;
  const actx = atlas.getContext("2d");
  function drawAtlas() {
    actx.clearRect(0, 0, atlas.width, atlas.height); actx.fillStyle = "#fff"; actx.textAlign = "center"; actx.textBaseline = "middle"; actx.font = "700 46px Archivo, 'Segoe UI', Arial, sans-serif";
    plots.forEach((p, i) => actx.fillText(p.plotNumber, (i % cols) * cw + cw / 2, Math.floor(i / cols) * ch + ch / 2 + 2));
  }
  drawAtlas();
  const atlasTex = new THREE.CanvasTexture(atlas); atlasTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); atlasTex.colorSpace = THREE.SRGBColorSpace; disposables.push(atlasTex);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { drawAtlas(); atlasTex.needsUpdate = true; invalidate(); });
  const labMat = new THREE.MeshBasicMaterial({ map: atlasTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); disposables.push(labMat);
  function labelQuad(i, y) {
    const p = plots[i], [cx, cz] = P(...p.labelPoint), dia = p.inradiusPx * 2 * S, w = Math.min(Math.max(dia * 0.95, 10), 34), h = w / 2;
    const c = i % cols, r = Math.floor(i / cols), u0 = c / cols, u1 = (c + 1) / cols, v1 = 1 - r / rows, v0 = 1 - (r + 1) / rows;
    return { pos: [cx - w / 2, y, cz - h / 2, cx + w / 2, y, cz - h / 2, cx + w / 2, y, cz + h / 2, cx - w / 2, y, cz + h / 2], uv: [u0, v1, u1, v1, u1, v0, u0, v0] };
  }
  { const pos = [], uv = [], idx = [];
    for (let i = 0; i < N; i++) { const q = labelQuad(i, H + 0.1); pos.push(...q.pos); uv.push(...q.uv); const b = i * 4; idx.push(b, b + 2, b + 1, b, b + 3, b + 2); }
    labelGeo = new THREE.BufferGeometry(); labelGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); labelGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    labelColArr = new Float32Array(N * 4 * 3); labelGeo.setAttribute("color", new THREE.BufferAttribute(labelColArr, 3)); labelGeo.setIndex(idx);
    const lm = new THREE.Mesh(labelGeo, labMat); lm.renderOrder = 2; scene.add(lm); disposables.push(labelGeo); }

  /* availability dots (only for plots whose status is known) */
  const dotG = new THREE.CylinderGeometry(1.9, 1.9, 0.5, 18), dotM = new THREE.MeshBasicMaterial({ color: "#ffffff" }); disposables.push(dotG, dotM);
  const dots = new THREE.InstancedMesh(dotG, dotM, N); dots.renderOrder = 3; scene.add(dots);
  const STC = { available: "#2e9e5b", booked: "#f28c28", sold: "#d64545", hold: "#e6c229", reserved: "#3b82f6" };
  function setStatuses() {
    plots.forEach((p, i) => {
      const [cx, cz] = P(...p.labelPoint), known = STC[p.status];
      tmp.rotation.set(0, 0, 0); tmp.position.set(cx, H + 0.35, cz - Math.min(Math.max(p.inradiusPx * 2 * S * 0.95, 10), 34) / 4 - 3.2);
      tmp.scale.setScalar(known ? 1 : 0); tmp.updateMatrix(); dots.setMatrixAt(i, tmp.matrix); dots.setColorAt(i, new THREE.Color(known || "#a3a8ad"));
    }); tmp.scale.setScalar(1); dots.instanceMatrix.needsUpdate = true; if (dots.instanceColor) dots.instanceColor.needsUpdate = true; invalidate();
  }

  /* ---- boundary wall, road labels ---- */
  { const pos = []; const b = data.site.boundary;
    for (let i = 0; i < b.length; i++) { const a = b[i], c = b[(i + 1) % b.length]; if (Math.max(a[1], c[1]) > 1140) continue; const [ax, az] = P(...a), [cx, cz] = P(...c); pos.push(ax, 0, az, cx, 0, cz, cx, 2.6, cz, ax, 0, az, cx, 2.6, cz, ax, 2.6, az); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    mk(g, new THREE.MeshLambertMaterial({ color: "#ff6a1a", side: THREE.DoubleSide }), { castShadow: true });
    mk(ribbonGeo([b.filter(p => p[1] <= 1140)], 1.2, 2.65), basic("#ff5a00")); }
  mk(ribbonGeo([data.site.tail], 0.9, 0.0), basic("#ff8a4c"));
  function textMesh(text, wFt, color, rot) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 64; const x = c.getContext("2d");
    x.fillStyle = color; x.font = "700 54px Archivo, 'Segoe UI', Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, 256, 34);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(wFt, wFt / 8), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    m.rotation.order = "YXZ"; m.rotation.set(-Math.PI / 2, rot ? -Math.PI / 2 : 0, 0); m.renderOrder = 2; disposables.push(m.geometry, m.material, t); scene.add(m); return m;
  }
  for (const l of data.roadLabels) { const m = textMesh(l.text, l.text.length > 9 ? 104 : 72, "#f4efe7", l.rot); const [x, z] = P(l.x, l.y); m.position.set(x, 0.2, z); }
  { const m = textMesh("MAIN ROAD", 170, "#f4efe7", 0); m.position.set((mx0 + mx1) / 2, 0.2, (mz0 + mz1) / 2); }

  /* ---- trees + street lights (illustrative, instanced) ---- */
  { const R = rnd(7), spots = [], bp = data.site.boundary;
    for (let i = 0; i < bp.length; i++) {
      const a = bp[i], b = bp[(i + 1) % bp.length]; if (Math.max(a[1], b[1]) > 1140) continue;
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.floor(L / 62));
      for (let s = 0; s < k; s++) { const t = (s + 0.5) / k, mx = a[0] + (b[0] - a[0]) * t, my = a[1] + (b[1] - a[1]) * t; let nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
        if (inside([mx + nx * 10, my + ny * 10], bp)) { nx = -nx; ny = -ny; } const d = 16 + R() * 12; spots.push([mx + nx * d, my + ny * d]); }
    }
    for (let x = mx0 / S + CX + 40; x < mx1 / S + CX - 40; x += 58 + R() * 14) { spots.push([x, 20 + R() * 5]); spots.push([x + 20, 92 + R() * 8]); }
    const tg = new THREE.ConeGeometry(3.4, 10, 7).translate(0, 8.5, 0), trg = new THREE.CylinderGeometry(0.5, 0.7, 4, 6).translate(0, 2, 0);
    const fm = new THREE.MeshLambertMaterial({ color: "#ffffff" }), tm = new THREE.MeshLambertMaterial({ color: "#7a5a40" }); disposables.push(tg, trg, fm, tm);
    const fol = new THREE.InstancedMesh(tg, fm, spots.length), trk = new THREE.InstancedMesh(trg, tm, spots.length); fol.castShadow = true; trk.castShadow = true;
    const greens = ["#4f9a5b", "#5fae6b", "#3f8a55", "#76b872", "#4a9560"];
    spots.forEach(([x, y], i) => { const [wx, wz] = P(x, y), s = 0.8 + R() * 0.55; tmp.position.set(wx, 0, wz); tmp.rotation.set(0, R() * 6, 0); tmp.scale.set(s, s * (0.9 + R() * 0.3), s); tmp.updateMatrix(); fol.setMatrixAt(i, tmp.matrix); trk.setMatrixAt(i, tmp.matrix); fol.setColorAt(i, new THREE.Color(greens[i % greens.length])); });
    scene.add(fol, trk);
    const lamps = [];
    for (const v of vCentre) for (let z = v.z0 + 40; z < v.z1 - 30; z += 120) { if (hBands.some(b => z > b.z0 - 14 && z < b.z1 + 14)) continue; lamps.push([v.x, z]); }
    for (const b of hBands) for (let x = b.x0 + 40; x < b.x1 - 30; x += 130) { if (vCentre.some(v => Math.abs(x - v.x) < 30)) continue; lamps.push([x, b.z]); }
    const pg = new THREE.CylinderGeometry(0.3, 0.4, 15, 6).translate(0, 7.5, 0), hg = new THREE.SphereGeometry(1.1, 10, 8).translate(0, 15.4, 0);
    const pm = new THREE.MeshLambertMaterial({ color: "#3b3d42" }), hm = new THREE.MeshBasicMaterial({ color: "#ffe9a8" }); disposables.push(pg, hg, pm, hm);
    const pI = new THREE.InstancedMesh(pg, pm, lamps.length), hI = new THREE.InstancedMesh(hg, hm, lamps.length);
    lamps.forEach(([x, z], i) => { tmp.position.set(x, 0.1, z); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(1); tmp.updateMatrix(); pI.setMatrixAt(i, tmp.matrix); hI.setMatrixAt(i, tmp.matrix); });
    scene.add(pI, hI); tmp.scale.setScalar(1); }

  /* ---- selection (raised copy + outline + label) ---- */
  const selGroup = new THREE.Group(); scene.add(selGroup);
  function clearSel() { selGroup.children.slice().forEach(o => { selGroup.remove(o); o.geometry && o.geometry.dispose(); o.material && o.material.dispose(); }); }
  function buildSel(i) {
    clearSel(); if (i < 0) return; const p = plots[i];
    const g = new THREE.ExtrudeGeometry(shapeOf(p.polygon), { depth: SEL + 0.02, bevelEnabled: false, curveSegments: 1 }); g.rotateX(-Math.PI / 2); g.translate(0, H - 0.02, 0);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: baseC[i].clone().lerp(new THREE.Color("#ffffff"), 0.12), emissive: "#ff5a00", emissiveIntensity: 0.07 })); m.castShadow = true; m.receiveShadow = true; selGroup.add(m);
    selGroup.add(new THREE.Mesh(ribbonGeo([p.polygon], 1.5, H + SEL + 0.06), basic("#ff5a00")));
    selGroup.add(new THREE.Mesh(ribbonGeo([p.polygon], 3.2, 0.24), basic("#ff8a4c", { transparent: true, opacity: 0.55 })));
    const q = labelQuad(i, H + SEL + 0.12), lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(q.pos, 3)); lg.setAttribute("uv", new THREE.Float32BufferAttribute(q.uv, 2)); lg.setIndex([0, 2, 1, 0, 3, 2]);
    lg.setAttribute("color", new THREE.Float32BufferAttribute(new THREE.Color("#1d1612").toArray().concat(new THREE.Color("#1d1612").toArray(), new THREE.Color("#1d1612").toArray(), new THREE.Color("#1d1612").toArray()), 3));
    const lm = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ map: atlasTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); lm.renderOrder = 4; selGroup.add(lm);
  }

  /* ---- camera / controls ---- */
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.09; controls.minDistance = 45; controls.maxDistance = 6200; controls.maxPolarAngle = 1.46; controls.rotateSpeed = 0.7; controls.zoomSpeed = 0.9; controls.panSpeed = 0.9;
  controls.addEventListener("start", () => { intro = null; if (introAnim) { anim = null; introAnim = false; } });
  controls.listenToKeyEvents(canvas); canvas.tabIndex = 0;
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lmk = addLandmarks(THREE, scene, { north: data.meta.northDegClockwiseFromPlanUp || 0, disposables, small, reduce });
  let intro = null, introAnim = false, fitRef = 0;
  const VIEWS = { get iso() { return camera.aspect < 0.85 ? { az: -0.3, pol: 0.72 } : { az: -0.42, pol: 0.9 }; }, top: { az: 0, pol: 0.002 } };
  const corners = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const sy of [0, 8]) corners.push(new THREE.Vector3(sx * HW, sy, sz * HD));
  const wideCorners = []; for (const sx of [-1250, 1250]) for (const sz of [-1550, 1450]) for (const sy of [0, 200]) wideCorners.push(new THREE.Vector3(sx, sy, sz));
  const wideDist = (az, pol) => Math.min(fitDist(az, pol, 0.9, wideCorners), controls.maxDistance);
  const tcam = new THREE.PerspectiveCamera(32, 1, 1, 9000);
  function fitDist(az, pol, pad = 0.95, pts = corners) {
    tcam.fov = camera.fov; tcam.aspect = camera.aspect; tcam.updateProjectionMatrix(); let d = 900;
    for (let k = 0; k < 6; k++) {
      tcam.position.set(d * Math.sin(pol) * Math.sin(az), d * Math.cos(pol), d * Math.sin(pol) * Math.cos(az)); tcam.lookAt(0, 0, 0); tcam.updateMatrixWorld(); tcam.matrixWorldInverse.copy(tcam.matrixWorld).invert();
      let m = 0; for (const c of pts) { const v = c.clone().applyMatrix4(tcam.matrixWorldInverse).applyMatrix4(tcam.projectionMatrix); const w = v.z > 1 ? 9 : 1; m = Math.max(m, Math.abs(v.x) * w, Math.abs(v.y) * w); }
      d *= m / pad;
    } return Math.min(d, controls.maxDistance);
  }
  const getState = () => { const off = camera.position.clone().sub(controls.target), dist = off.length(); return { target: controls.target.clone(), az: Math.atan2(off.x, off.z), pol: Math.acos(Math.min(1, Math.max(-1, off.y / dist))), dist }; };
  const applyState = s => { camera.position.set(s.target.x + s.dist * Math.sin(s.pol) * Math.sin(s.az), s.target.y + s.dist * Math.cos(s.pol), s.target.z + s.dist * Math.sin(s.pol) * Math.cos(s.az)); controls.target.copy(s.target); camera.lookAt(s.target); };
  let anim = null;
  function flyTo(to, ms = 750) {
    const from = getState(); let da = to.az - from.az; da = Math.atan2(Math.sin(da), Math.cos(da)); to = { ...to, az: from.az + da };
    if (reduce || ms === 0) { applyState(to); controls.update(); invalidate(); return; }
    anim = { t0: performance.now(), ms, from, to }; invalidate();
  }
  const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function setView(name) {
    if (name === "around") { const s = getState(); flyTo({ target: new THREE.Vector3(0, 0, 0), az: s.az, pol: Math.max(0.85, Math.min(s.pol, 1.1)), dist: wideDist(s.az, Math.max(0.85, Math.min(s.pol, 1.1))) }, 1100); return; }
    if (name === "fit") { const s = getState(); flyTo({ target: new THREE.Vector3(0, 0, 0), az: s.az, pol: s.pol, dist: fitDist(s.az, s.pol) }); return; }
    const v = VIEWS[name === "reset" ? "iso" : name]; if (!v) return;
    flyTo({ target: new THREE.Vector3(0, 0, 0), az: v.az, pol: v.pol, dist: fitDist(v.az, v.pol) });
  }
  function zoom(f) { const s = getState(); s.dist = Math.min(controls.maxDistance, Math.max(controls.minDistance, s.dist * f)); flyTo(s, 260); }
  function centreOf(i) { const [x, z] = P(...plots[i].labelPoint); return new THREE.Vector3(x, 0, z); }

  /* ---- render loop (on demand) ---- */
  let raf = 0, visible = true, dead = false;
  function invalidate() { if (!raf && !dead) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0; if (dead) return; if (!visible) return;
    let moving = false;
    if (anim) { const k = Math.min(1, (now - anim.t0) / anim.ms), e = ease(k), f = anim.from, t = anim.to; applyState({ target: f.target.clone().lerp(t.target, e), az: f.az + (t.az - f.az) * e, pol: f.pol + (t.pol - f.pol) * e, dist: f.dist + (t.dist - f.dist) * e }); if (k >= 1) { anim = null; introAnim = false; } moving = true; }
    if (controls.update()) moving = true;
    if (lmk.on) { lmk.update(now / 1000, camera.position.distanceTo(controls.target) / (fitRef || 1e9)); if (!reduce) moving = true; }
    renderer.render(scene, camera);
    if (hooks.onCamera) hooks.onCamera(controls.getAzimuthalAngle() * 180 / Math.PI);
    if (moving || anim) invalidate();
  }
  controls.addEventListener("change", invalidate);
  const lim = { x: HW * 1.05, z: HD * 1.05 };
  controls.addEventListener("end", () => { const t = controls.target, dx = Math.max(-lim.x, Math.min(lim.x, t.x)) - t.x, dz = Math.max(-lim.z, Math.min(lim.z, t.z)) - t.z, dy = -t.y; if (dx || dz || dy) { const s = getState(); s.target.add(new THREE.Vector3(dx, dy, dz)); flyTo(s, 350); } });
  function resize() { const w = el.clientWidth || 1, h = el.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); invalidate(); }
  const ro = new ResizeObserver(() => { const first = !ready; resize(); if (first) { ready = true; const fit = { target: new THREE.Vector3(), az: VIEWS.iso.az, pol: VIEWS.iso.pol, dist: fitDist(VIEWS.iso.az, VIEWS.iso.pol) };
    fitRef = fit.dist;
    if (reduce) applyState(fit); else { applyState({ target: new THREE.Vector3(), az: fit.az - 0.9, pol: 1.02, dist: wideDist(fit.az - 0.9, 1.02) }); intro = fit; if (!io) { const f = intro; intro = null; introAnim = true; flyTo(f, 2800); } }
    controls.update(); } });
  let ready = false; ro.observe(el);
  const io = "IntersectionObserver" in window ? new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) { if (intro) { const f = intro; intro = null; setTimeout(() => { introAnim = true; flyTo(f, 2800); }, 450); } invalidate(); } }) : null; if (io) io.observe(el);

  /* ---- picking ---- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(cx, cy) { const r = canvas.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); const h = ray.intersectObject(plotMesh, false)[0]; return h ? pidArr[h.face.a] : -1; }
  let down = null, hovRaf = 0, hx = 0, hy = 0;
  const onDown = e => { down = { x: e.clientX, y: e.clientY, t: performance.now(), b: e.button }; };
  const onUp = e => { if (!down) return; const d = Math.hypot(e.clientX - down.x, e.clientY - down.y), t = performance.now() - down.t, b = down.b; down = null; if (d < 7 && t < 700 && b === 0) { const i = pick(e.clientX, e.clientY); if (i >= 0 && hooks.onPick) hooks.onPick(plots[i].plotNumber); } };
  const onMove = e => { if (e.pointerType !== "mouse" || e.buttons) return; hx = e.clientX; hy = e.clientY; if (hovRaf) return; hovRaf = requestAnimationFrame(() => { hovRaf = 0; const i = pick(hx, hy); if (i !== hov) { hov = i; canvas.style.cursor = i >= 0 ? "pointer" : "grab"; paintAll(); } if (hooks.onHover) hooks.onHover(i >= 0 ? plots[i].plotNumber : null, hx, hy); }); };
  const onLeave = () => { if (hov !== -1) { hov = -1; paintAll(); } if (hooks.onHover) hooks.onHover(null); };
  canvas.addEventListener("pointerdown", onDown); window.addEventListener("pointerup", onUp); canvas.addEventListener("pointermove", onMove); canvas.addEventListener("pointerleave", onLeave);
  const onLost = e => { e.preventDefault(); if (hooks.onContextLost) hooks.onContextLost(); }; canvas.addEventListener("webglcontextlost", onLost);

  setStatuses(); paintAll();
  const idx = new Map(plots.map((p, i) => [p.plotNumber, i]));

  return {
    kind: "3d", canvas,
    setStyles(fn) { styleOf = fn; paintAll(); },
    setStatuses,
    select(num, opt = {}) { const i = num == null ? -1 : (idx.get(num) ?? -1); sel = i; buildSel(i); paintAll(); if (i >= 0 && opt.fly) { const s = getState(); flyTo({ target: centreOf(i), az: s.az, pol: Math.min(s.pol, 1.05), dist: Math.min(Math.max(s.dist * 0.7, 170), Math.max(170, Math.min(s.dist, 320))) }, 800); } },
    setView, zoom, resize,
    toggleLandmarks() { lmk.setVisible(!lmk.on); invalidate(); return lmk.on; },
    dispose() {
      dead = true; if (raf) cancelAnimationFrame(raf); if (hovRaf) cancelAnimationFrame(hovRaf); ro.disconnect(); if (io) io.disconnect();
      canvas.removeEventListener("pointerdown", onDown); window.removeEventListener("pointerup", onUp); canvas.removeEventListener("pointermove", onMove); canvas.removeEventListener("pointerleave", onLeave); canvas.removeEventListener("webglcontextlost", onLost);
      controls.dispose(); clearSel(); disposables.forEach(d => d && d.dispose && d.dispose());
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); });
      dots.dispose(); renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) {} canvas.remove();
    }
  };
}
