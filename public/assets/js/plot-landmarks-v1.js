/* Stylised, animated landmarks around the 3D layout (not to scale). Loaded by plot-3d-v2.js. */
export const LANDMARKS = [
  { id: "film", name: "Film City", dist: "4 km", bearing: 75, r: 900 },
  { id: "exp", name: "Yamuna Expressway", dist: "5 km", bearing: 250, r: 1000 },
  { id: "uni", name: "Galgotias University", dist: "10 km", bearing: 352, r: 1180 },
  { id: "air", name: "Jewar Airport", dist: "10 km", bearing: 172, r: 1260 },
  { id: "f1", name: "Buddh Circuit (F1)", dist: "~15 km", bearing: 318, r: 1480 },
];

export function addLandmarks(THREE, scene, ctx) {
  const { north = 0, disposables = [], small = false, reduce = false } = ctx;
  const group = new THREE.Group(); group.name = "landmarks"; scene.add(group);
  const anim = [];                                      // per-frame updaters
  const D2R = Math.PI / 180;
  const dir = b => { const a = (b + north) * D2R; return new THREE.Vector3(Math.sin(a), 0, -Math.cos(a)); };
  const track = (...o) => { disposables.push(...o); };
  const lam = (c, o = {}) => { const m = new THREE.MeshLambertMaterial({ color: c, ...o }); track(m); return m; };
  const bas = (c, o = {}) => { const m = new THREE.MeshBasicMaterial({ color: c, ...o }); track(m); return m; };
  const box = (w, h, d, mat, x = 0, y = 0, z = 0, parent = group) => { const g = new THREE.BoxGeometry(w, h, d); track(g); const m = new THREE.Mesh(g, mat); m.position.set(x, y + h / 2, z); parent.add(m); return m; };
  const cyl = (rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 14, parent = group) => { const g = new THREE.CylinderGeometry(rt, rb, h, seg); track(g); const m = new THREE.Mesh(g, mat); m.position.set(x, y + h / 2, z); parent.add(m); return m; };

  /* ---- label sprites ---- */
  function label(text, sub, w = 620) {
    const c = document.createElement("canvas"); c.width = 640; c.height = 170; const x = c.getContext("2d");
    const r = 85; x.fillStyle = "rgba(29,22,18,.92)"; x.beginPath(); x.moveTo(r, 6); x.lineTo(634 - r, 6); x.arc(634 - r, 91, 85, -Math.PI / 2, Math.PI / 2); x.lineTo(r, 176 - 6); x.arc(r, 91, 85, Math.PI / 2, Math.PI * 1.5); x.fill();
    x.fillStyle = "#ff5a00"; x.beginPath(); x.arc(78, 85, 30, 0, 7); x.fill(); x.fillStyle = "#fff"; x.beginPath(); x.arc(78, 85, 11, 0, 7); x.fill();
    x.fillStyle = "#fff"; x.font = "800 50px system-ui, -apple-system, Segoe UI, Roboto, sans-serif"; x.textBaseline = "middle"; x.fillText(text, 132, sub ? 68 : 86, 480);
    if (sub) { x.fillStyle = "#ffb27c"; x.font = "700 36px system-ui, -apple-system, Segoe UI, Roboto, sans-serif"; x.fillText(sub, 132, 126, 480); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false }); track(t, m);
    const s = new THREE.Sprite(m); s.scale.set(w, w * 170 / 640, 1); s.renderOrder = 20; return s;
  }

  /* ---- generic pad + connector + travelling pulse ---- */
  const padGeo = new THREE.CircleGeometry(1, 40), ringGeo = new THREE.RingGeometry(0.9, 1, 48); track(padGeo, ringGeo);
  const origin = new THREE.Vector3();
  function base(L, radius) {
    const d = dir(L.bearing), pos = d.clone().multiplyScalar(L.r);
    const g = new THREE.Group(); g.position.copy(pos); group.add(g);
    const pad = new THREE.Mesh(padGeo, lam("#f6efe4")); pad.rotation.x = -Math.PI / 2; pad.scale.setScalar(radius); pad.position.y = 0.15; g.add(pad);
    const ringM = bas("#ff5a00", { transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
    const ring = new THREE.Mesh(ringGeo, ringM); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.4; g.add(ring);
    anim.push(t => { const k = (t * 0.45 + L.r * 0.003) % 1; ring.scale.setScalar(radius * (0.55 + k * 0.75)); ringM.opacity = 0.75 * (1 - k); });
    // connector from the layout edge to the landmark
    const from = d.clone().multiplyScalar(560), len = pos.distanceTo(from) - radius;
    if (len > 40) {
      const sg = new THREE.PlaneGeometry(len, 5); track(sg);
      const strip = new THREE.Mesh(sg, bas("#ff5a00", { transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })); track(strip.material);
      strip.rotation.set(-Math.PI / 2, 0, 0);
      const holder = new THREE.Group(); holder.position.copy(from.clone().add(d.clone().multiplyScalar(len / 2))); holder.rotation.y = -Math.atan2(d.z, d.x); holder.add(strip); strip.position.y = 0.5; group.add(holder);
      const pg = new THREE.SphereGeometry(7, 10, 8); track(pg); const pm = bas("#ff5a00"); track(pm);
      const pulses = [0, 1, 2].map(() => { const m = new THREE.Mesh(pg, pm); m.position.y = 7; group.add(m); return m; });
      anim.push(t => pulses.forEach((m, i) => { const k = ((t * 0.16 + i / 3) % 1); m.position.copy(from).addScaledVector(d, k * len); m.position.y = 7; m.scale.setScalar(0.6 + Math.sin(k * Math.PI) * 0.7); }));
    }
    return { g, pos, d };
  }
  const place = (L, mk, labelY, radius = 170) => {
    const b = base(L, radius); mk(b.g, b); const s = label(L.name, L.dist + " from the project"); s.position.set(0, labelY, 0); b.g.add(s); return b;
  };
  const white = lam("#ffffff"), dark = lam("#3d4047"), grey = lam("#5b5f68"), orange = lam("#ff6a1a"), glass = lam("#9fc7d8"), cream = lam("#f3e9dc"), asphalt = lam("#45484f");

  /* ============ Film City ============ */
  const film = LANDMARKS[0];
  place(film, g => {
    box(180, 52, 100, lam("#2b2d33"), 0, 0, 0, g); box(184, 6, 104, orange, 0, 52, 0, g);
    box(60, 34, 14, lam("#14151a"), 0, 0, 58, g);                    // sound-stage door
    box(26, 70, 26, lam("#e8dccb"), -110, 0, -10, g);                 // tower
    // clapperboard
    const cl = new THREE.Group(); cl.position.set(70, 0, 92); g.add(cl); cl.lookAt(new THREE.Vector3(0, 0, 0));
    box(78, 52, 6, lam("#17181c"), 0, 0, 0, cl);
    const stripes = lam("#ffffff"); for (let i = 0; i < 4; i++) box(10, 40, 1, stripes, -28 + i * 19, 6, 3.5, cl);
    const hinge = new THREE.Group(); hinge.position.set(-39, 52, 0); cl.add(hinge);
    const bar = box(78, 13, 6, lam("#17181c"), 39, 0, 0, hinge); for (let i = 0; i < 5; i++) { const s = box(8, 13, 1, white, 8 + i * 15, 0, 3.5, hinge); s.rotation.z = 0; }
    anim.push(t => { const k = (t % 2.6) / 2.6; hinge.rotation.z = k < 0.5 ? 0.62 * Math.sin(k / 0.5 * Math.PI / 2) : (k < 0.62 ? 0.62 * (1 - (k - 0.5) / 0.12) : 0); });
    // searchlights
    const bm = new THREE.MeshBasicMaterial({ color: "#fff2b0", transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }); track(bm);
    [-1, 1].forEach((s, i) => {
      const pivot = new THREE.Group(); pivot.position.set(s * 130, 4, 60); g.add(pivot); cyl(5, 7, 8, dark, s * 130, 0, 60, 10, g);
      const cg = new THREE.ConeGeometry(34, 330, 16, 1, true); cg.translate(0, 165, 0); track(cg); const cone = new THREE.Mesh(cg, bm); cone.rotation.z = 0.55 * s; pivot.add(cone);
      anim.push(t => { pivot.rotation.y = t * 0.7 * (i ? -1 : 1) + i * 2; });
    });
  }, 235, 150);

  /* ============ Yamuna Expressway ============ */
  const ex = LANDMARKS[1], ed = dir(ex.bearing), along = dir(ex.bearing + 90);
  {
    const eb = base(ex, 70), len = 4400, W = 78;
    eb.g.rotation.y = 0;
    const road = new THREE.Group(); road.position.copy(eb.pos); road.rotation.y = -Math.atan2(along.z, along.x); group.add(road);
    box(len, 0.5, W, asphalt, 0, 0.1, 0, road);
    box(len, 0.2, 5, lam("#d9a416"), 0, 0.62, 0, road);                                   // median
    [-1, 1].forEach(s => box(len, 0.2, 2, white, 0, 0.62, s * (W / 2 - 3), road));       // edge lines
    const dashG = new THREE.BoxGeometry(18, 0.2, 1.6); track(dashG); const dashM = bas("#e8e2d4"); track(dashM);
    const nd = Math.floor(len / 46), dI = new THREE.InstancedMesh(dashG, dashM, nd * 2), tmp = new THREE.Object3D();
    for (let i = 0; i < nd; i++) [-1, 1].forEach((s, k) => { tmp.position.set(-len / 2 + i * 46, 0.7, s * 13); tmp.updateMatrix(); dI.setMatrixAt(i * 2 + k, tmp.matrix); });
    road.add(dI);
    // gantry sign
    const gx = -120; [-1, 1].forEach(s => cyl(2.5, 2.5, 44, grey, gx, 0, s * (W / 2 + 4), 8, road));
    box(5, 5, W + 12, grey, gx, 42, 0, road);
    const sc = document.createElement("canvas"); sc.width = 1024; sc.height = 200; const sx = sc.getContext("2d"); sx.fillStyle = "#0b6b3a"; sx.fillRect(0, 0, 1024, 200); sx.strokeStyle = "#fff"; sx.lineWidth = 8; sx.strokeRect(10, 10, 1004, 180);
    sx.fillStyle = "#fff"; sx.font = "800 84px system-ui, sans-serif"; sx.textAlign = "center"; sx.textBaseline = "middle"; sx.fillText("YAMUNA EXPRESSWAY", 512, 100);
    const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace; st.anisotropy = 4; const sm = new THREE.MeshBasicMaterial({ map: st, side: THREE.DoubleSide }); const sg = new THREE.PlaneGeometry(W + 4, (W + 4) * 200 / 1024 * 0.9); track(st, sm, sg);
    const sign = new THREE.Mesh(sg, sm); sign.rotation.y = Math.PI / 2; sign.position.set(gx, 60, 0); road.add(sign);
    // cars
    const colors = ["#ff5a00", "#ffffff", "#2b6cb0", "#d83a3a", "#f2c230", "#1d1612", "#3aa76d", "#8e8e93"];
    const NC = small ? 14 : 24, cg = new THREE.BoxGeometry(17, 6, 8); track(cg); const cm = new THREE.MeshLambertMaterial({ color: "#ffffff" }); track(cm);
    const cars = new THREE.InstancedMesh(cg, cm, NC), spec = [];
    for (let i = 0; i < NC; i++) { const dirn = i % 2 ? 1 : -1; spec.push({ lane: dirn * (14 + (i % 3) * 8), sp: 70 + (i * 37) % 60, off: (i * 977) % len, dirn }); cars.setColorAt(i, new THREE.Color(colors[i % colors.length])); }
    road.add(cars);
    const upd = t => { for (let i = 0; i < NC; i++) { const c = spec[i]; let x = ((c.off + c.dirn * c.sp * t) % len + len) % len - len / 2; tmp.position.set(x, 4.5, c.lane); tmp.rotation.set(0, c.dirn > 0 ? 0 : Math.PI, 0); tmp.updateMatrix(); cars.setMatrixAt(i, tmp.matrix); } cars.instanceMatrix.needsUpdate = true; };
    upd(0); anim.push(upd);
    const s = label(ex.name, ex.dist + " from the project"); s.position.set(0, 175, 0); eb.g.add(s);
  }

  /* ============ University ============ */
  place(LANDMARKS[2], g => {
    box(200, 46, 62, cream, 0, 0, 0, g); box(200, 4, 66, lam("#d9c7ae"), 0, 46, 0, g);
    box(70, 66, 74, lam("#efe2d0"), 0, 0, 6, g);
    for (let i = -2; i <= 2; i++) cyl(3.4, 3.4, 58, white, i * 13, 0, 46, 10, g);
    box(76, 6, 28, lam("#d9c7ae"), 0, 58, 46, g);
    const dg = new THREE.SphereGeometry(30, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2); track(dg); const dome = new THREE.Mesh(dg, lam("#ff8a3d")); dome.position.set(0, 66, 6); g.add(dome);
    cyl(1.4, 1.4, 30, white, 0, 96, 6, 6, g);
    [-1, 1].forEach(s => { box(46, 62, 46, lam("#efe2d0"), s * 105, 0, 4, g); });
    cyl(1.3, 1.3, 90, white, 140, 0, 56, 6, g);
    const fg = new THREE.PlaneGeometry(36, 20); track(fg); const flag = new THREE.Mesh(fg, bas("#ff5a00", { side: THREE.DoubleSide })); track(flag.material); flag.position.set(158, 78, 56); g.add(flag);
    anim.push(t => { flag.rotation.y = Math.sin(t * 3) * 0.35; flag.scale.x = 0.9 + Math.sin(t * 5) * 0.08; });
    // graduation cap
    const cap = new THREE.Group(); cap.position.set(0, 150, 6); g.add(cap);
    const black = lam("#17181c"); box(56, 4, 56, black, 0, 0, 0, cap).rotation.y = Math.PI / 4;
    cyl(16, 20, 14, black, 0, -14, 0, 18, cap);
    const tas = cyl(1.2, 1.2, 26, lam("#ffb200"), 22, -22, 22, 6, cap); tas.rotation.z = 0.0;
    anim.push(t => { cap.rotation.y = t * 0.8; cap.position.y = 150 + Math.sin(t * 1.6) * 6; });
    // trees
    const tg = new THREE.ConeGeometry(9, 26, 7); track(tg); const tm = lam("#4f9a5b");
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(tg, tm); m.position.set(-110 + i * 27, 13, -58 - (i % 2) * 10); g.add(m); }
  }, 200, 190);

  /* ============ Jewar Airport ============ */
  place(LANDMARKS[3], g => {
    const rw = box(760, 0.6, 46, lam("#33363d"), 0, 0, -40, g);
    const dm = bas("#f2efe8"), dgm = new THREE.BoxGeometry(24, 0.3, 2); track(dgm); const ds = new THREE.InstancedMesh(dgm, dm, 24), tp = new THREE.Object3D();
    for (let i = 0; i < 24; i++) { tp.position.set(-345 + i * 30, 0.9, -40); tp.updateMatrix(); ds.setMatrixAt(i, tp.matrix); } g.add(ds);
    box(230, 26, 60, lam("#eef1f5"), 0, 0, 40, g); box(240, 6, 70, lam("#2f6f9f"), 0, 26, 40, g); box(210, 14, 2, glass, 0, 8, 71, g);
    cyl(7, 9, 74, lam("#e8e8ee"), -150, 0, 40, 10, g); cyl(15, 8, 16, glass, -150, 74, 40, 12, g); box(24, 3, 24, white, -150, 90, 40, g);
    // aircraft
    const jet = new THREE.Group(); g.add(jet);
    const fgm = new THREE.CylinderGeometry(5.5, 4, 58, 12); fgm.rotateZ(Math.PI / 2); track(fgm); jet.add(new THREE.Mesh(fgm, white));
    const ng = new THREE.SphereGeometry(5.5, 12, 8); ng.translate(29, 0, 0); track(ng); jet.add(new THREE.Mesh(ng, white));
    box(14, 1.4, 78, white, 2, -1, 0, jet); box(9, 1.2, 28, white, -26, 1, 0, jet); box(14, 17, 1.4, orange, -25, 3, 0, jet);
    [-1, 1].forEach(s => { const e = new THREE.CylinderGeometry(2.6, 2.6, 11, 8); e.rotateZ(Math.PI / 2); track(e); const m = new THREE.Mesh(e, dark); m.position.set(8, -4, s * 17); jet.add(m); });
    const R = 330;
    anim.push(t => { const a = t * 0.28; jet.position.set(Math.cos(a) * R, 120 + Math.sin(t * 0.9) * 10, -40 + Math.sin(a) * R * 0.55);
      jet.rotation.y = -Math.atan2(Math.cos(a) * R * 0.55, -Math.sin(a) * R); jet.rotation.x = 0.2; });
  }, 210, 200);

  /* ============ Buddh Circuit (F1) ============ */
  place(LANDMARKS[4], g => {
    const pts = [[-190, 40], [-120, 120], [-20, 130], [30, 70], [110, 95], [190, 40], [180, -50], [100, -110], [20, -70], [-40, -125], [-140, -105], [-205, -40]].map(([x, z]) => new THREE.Vector3(x, 0.8, z));
    const curve = new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.5); const N = 220, W = 20;
    const pos = [], col = [], idx = [], cA = new THREE.Color("#4a4d56"), kr = new THREE.Color("#e23a2e"), kw = new THREE.Color("#ffffff");
    const pos2 = [], col2 = [], idx2 = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, p = curve.getPointAt(u % 1), tg = curve.getTangentAt(u % 1), nx = -tg.z, nz = tg.x, l = Math.hypot(nx, nz) || 1, ax = nx / l, az = nz / l;
      pos.push(p.x + ax * W / 2, 0.8, p.z + az * W / 2, p.x - ax * W / 2, 0.8, p.z - az * W / 2); col.push(cA.r, cA.g, cA.b, cA.r, cA.g, cA.b);
      const kc = Math.floor(i / 3) % 2 ? kr : kw;
      pos2.push(p.x + ax * (W / 2 + 4), 0.9, p.z + az * (W / 2 + 4), p.x + ax * (W / 2 - 0.5), 0.9, p.z + az * (W / 2 - 0.5), p.x - ax * (W / 2 - 0.5), 0.9, p.z - az * (W / 2 - 0.5), p.x - ax * (W / 2 + 4), 0.9, p.z - az * (W / 2 + 4));
      for (let k = 0; k < 4; k++) col2.push(kc.r, kc.g, kc.b);
      if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); const b = i * 4; idx2.push(b, b + 4, b + 1, b + 1, b + 4, b + 5, b + 2, b + 6, b + 3, b + 3, b + 6, b + 7); }
    }
    const mkStrip = (p, c, ix) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); geo.setIndex(ix); track(geo); const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); track(m); g.add(new THREE.Mesh(geo, m)); };
    mkStrip(pos, col, idx); mkStrip(pos2, col2, idx2);
    box(150, 20, 22, lam("#e8e4dc"), 20, 0, 150, g); box(158, 4, 30, orange, 20, 20, 150, g);
    for (let i = 0; i < 6; i++) box(2, 24, 2, white, -50 + i * 26, 0, 130, g);
    const carMat = [lam("#e23a2e"), lam("#ff8a1a"), lam("#1d6fd1")];
    const cars = carMat.map((m, k) => { const c = new THREE.Group(); box(16, 3, 4.5, m, 0, 1.5, 0, c); box(7, 3, 3, m, 7, 4, 0, c); box(3, 5, 9, m, -8, 3, 0, c); box(2, 1, 11, dark, 10, 2, 0, c);
      [[-5, 3], [-5, -3], [6, 3], [6, -3]].forEach(([x, z]) => { const w = cyl(2.4, 2.4, 2, dark, x, 0, z, 10, c); w.rotation.x = Math.PI / 2; w.position.y = 2.4; });
      c.scale.setScalar(1.7); g.add(c); return c; });
    anim.push(t => cars.forEach((c, k) => { const u = (t * (0.075 - k * 0.006) + k * 0.31) % 1, p = curve.getPointAt(u), tg = curve.getTangentAt(u); c.position.set(p.x, 0.5, p.z); c.rotation.y = -Math.atan2(tg.z, tg.x); }));
  }, 215, 250);

  /* ---- "you are here" beacon (only when zoomed out) ---- */
  const here = label("Shri Ram Enclave", "Rabupura · You are here", 400); here.position.set(0, 150, 0); group.add(here);
  const pinG = new THREE.ConeGeometry(14, 40, 4); pinG.rotateX(Math.PI); pinG.translate(0, 110, 0); track(pinG); const pin = new THREE.Mesh(pinG, bas("#ff5a00")); track(pin.material); group.add(pin);

  let on = true, last = 0;
  function update(t, camDist) {
    if (!on) return; last = t; for (const f of anim) f(t);
    const far = camDist > 1.45; here.visible = far; pin.visible = far; pin.position.y = Math.sin(t * 2.2) * 6; pin.rotation.y = t * 1.5;
  }
  update(0, 9);
  return {
    group, update,
    get on() { return on; },
    setVisible(v) { on = !!v; group.visible = on; },
  };
}
