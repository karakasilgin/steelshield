/* TradeShield 3D scene (source). Built into /scene3d.js by scripts/build-3d.sh (esbuild, minified, three.js bundled in).
   A dotted globe with Türkiye highlighted, trade arcs to its main partners and three orbiting sector objects
   (steel coil, shipping container, yarn spool).
   createGlobe(canvas, {theme:"dark"|"light", stars, reduced, pose}) ->
     { goto(pose, ms) -> Promise, setPose(pose), start(), stop(), resize(), destroy() }
   Poses: "hero" (spinning, centred), "dive" (facing Türkiye, close), "app" (pulled back, to the right). */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import LAND from "./globe-land.json";

const D2R = Math.PI / 180, TAU = Math.PI * 2;
const TR = [39, 35];
const PARTNERS = [[50.8, 4.4], [38.9, -77], [39.9, 116.4], [28.6, 77.2], [50.4, 30.5]];
const ll = (lat, lon, r = 1) => { const p = (90 - lat) * D2R, t = (lon + 180) * D2R; return new THREE.Vector3(-r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t)); };
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const POSES = {
  hero: { z: 4.7, px: 0, py: 0, pxn: 0, pyn: 0, face: 0 },
  login: { z: 4.7, px: -1.0, py: 0.2, pxn: 0, pyn: 0.95, face: 0 },
  hub: { z: 3.5, px: 0, py: -0.28, pxn: 0, pyn: -0.2, face: 0 },
  dive: { z: 2.05, px: 0, py: 0, pxn: 0, pyn: 0, face: 1 },
  app: { z: 4.7, px: 0.95, py: 0, pxn: 0, pyn: 0, face: 0 }
};
const PAL = {
  dark: { base: 0x1d3a5c, rim: 0x2dd4bf, land: 0x7fe3d6, eu: 0x7fb0ff, tr: 0xffb020, arc: 0xffb020, halo: 0x2dd4bf, bg: null },
  light: { base: 0xe9f0f6, rim: 0x0f6f6a, land: 0x0f6f6a, eu: 0x3b6fd4, tr: 0xd9780a, arc: 0xd9780a, halo: 0x0f6f6a, bg: null }
};

export function createGlobe(canvas, opt = {}) {
  const theme = PAL[opt.theme === "light" ? "light" : "dark"], reduced = !!opt.reduced;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);
  const mobile = Math.min(canvas.clientWidth || 800, window.innerWidth) < 700;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;

  const root = new THREE.Group(), tilt = new THREE.Group(), globe = new THREE.Group();
  scene.add(root); root.add(tilt); tilt.add(globe);
  const U = { uTime: { value: 0 }, uK: { value: 1 }, uH: { value: 1 }, uPx: { value: renderer.getPixelRatio() } };

  // base sphere with a rim glow
  const base = new THREE.Mesh(new THREE.SphereGeometry(0.985, 64, 48), new THREE.ShaderMaterial({
    transparent: true, uniforms: { c: { value: new THREE.Color(theme.base) }, r: { value: new THREE.Color(theme.rim) } },
    vertexShader: "varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "uniform vec3 c;uniform vec3 r;varying vec3 vN;void main(){float f=pow(1.-max(vN.z,0.),2.6);gl_FragColor=vec4(mix(c,r,f*.55),.94);}"
  }));
  globe.add(base);
  const grat = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.SphereGeometry(0.99, 24, 16)), new THREE.LineBasicMaterial({ color: theme.rim, transparent: true, opacity: opt.theme === "light" ? 0.12 : 0.1, depthWrite: false }));
  globe.add(grat);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.14, 48, 32), new THREE.ShaderMaterial({
    transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(theme.halo) } },
    vertexShader: "varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "uniform vec3 c;varying vec3 vN;void main(){float f=pow(max(-vN.z,0.),3.2);gl_FragColor=vec4(c,f*.42);}"
  }));
  tilt.add(halo); // the halo does not spin with the globe

  // land dots (0 other land, 1 Türkiye, 2 EU)
  const n = LAND.length / 3, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), sz = new Float32Array(n);
  const cL = new THREE.Color(theme.land), cE = new THREE.Color(theme.eu), cT = new THREE.Color(theme.tr);
  for (let i = 0; i < n; i++) {
    const v = ll(LAND[i * 3] / 10, LAND[i * 3 + 1] / 10, 1.003), f = LAND[i * 3 + 2], c = f === 1 ? cT : f === 2 ? cE : cL;
    pos.set([v.x, v.y, v.z], i * 3); col.set([c.r, c.g, c.b], i * 3); sz[i] = f === 1 ? 0.05 : f === 2 ? 0.046 : 0.038;
  }
  const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); dg.setAttribute("color", new THREE.BufferAttribute(col, 3)); dg.setAttribute("size", new THREE.BufferAttribute(sz, 1));
  const dots = new THREE.Points(dg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: U,
    vertexShader: "attribute float size;attribute vec3 color;varying vec3 vC;varying float vA;uniform float uPx;uniform float uK;uniform float uH;void main(){vC=color;vec3 n=normalize(normalMatrix*position);vA=mix(.16,1.,smoothstep(-.15,.5,n.z));vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*uPx*420.*uK*uH/-mv.z;gl_Position=projectionMatrix*mv;}",
    fragmentShader: "varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vC,vA*smoothstep(.5,.28,d));}"
  }));
  globe.add(dots);

  // Türkiye marker: a pulsing ring on the surface
  const mp = ll(TR[0], TR[1], 1.006), ring = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.036, 48), new THREE.MeshBasicMaterial({ color: theme.tr, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
  ring.position.copy(mp); ring.lookAt(mp.clone().multiplyScalar(2)); globe.add(ring);
  const ring2 = ring.clone(); ring2.material = ring.material.clone(); globe.add(ring2);

  // trade arcs from Türkiye
  const arcs = [], A = ll(TR[0], TR[1], 1);
  PARTNERS.forEach(([la, lo], k) => {
    const B = ll(la, lo, 1), ang = A.angleTo(B), N = 72, pts = [], ts = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) { const t = i / N, v = A.clone().lerp(B, t).normalize().multiplyScalar(1.004 + Math.sin(Math.PI * t) * (0.1 + ang * 0.16)); pts.push(v); ts[i] = t; }
    const g = new THREE.BufferGeometry().setFromPoints(pts); g.setAttribute("t", new THREE.BufferAttribute(ts, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, c: { value: new THREE.Color(theme.arc) }, off: { value: k * 0.37 } },
      vertexShader: "attribute float t;varying float vT;void main(){vT=t;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "uniform float uTime;uniform float off;uniform vec3 c;varying float vT;void main(){float h=fract(uTime*.22+off);float d=abs(vT-h);d=min(d,1.-d);float a=.38+smoothstep(.16,0.,d)*.9;gl_FragColor=vec4(c,a);}"
    });
    globe.add(new THREE.Line(g, m)); arcs.push({ pts, off: k * 0.37 });
  });
  const headG = new THREE.BufferGeometry(); headG.setAttribute("position", new THREE.BufferAttribute(new Float32Array(PARTNERS.length * 3), 3));
  const heads = new THREE.Points(headG, new THREE.PointsMaterial({ color: theme.arc, size: 0.035, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  globe.add(heads);
  // partner markers
  PARTNERS.forEach(([la, lo]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshBasicMaterial({ color: theme.arc })); m.position.copy(ll(la, lo, 1.006)); globe.add(m); });

  // sector objects on a tilted orbit
  const orbit = new THREE.Group(); orbit.rotation.z = -0.38; orbit.rotation.x = 0.28; tilt.add(orbit);
  const steel = new THREE.MeshStandardMaterial({ color: 0xaab8c6, metalness: 0.95, roughness: 0.28, envMap: env, envMapIntensity: 1.2 });
  const shp = new THREE.Shape(); shp.absarc(0, 0, 0.115, 0, TAU); const hole = new THREE.Path(); hole.absarc(0, 0, 0.05, 0, TAU, true); shp.holes.push(hole);
  const coil = new THREE.Mesh(new THREE.ExtrudeGeometry(shp, { depth: 0.17, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 40 }), steel);
  coil.geometry.translate(0, 0, -0.085);
  const cont = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.12, 0.12), new THREE.MeshStandardMaterial({ color: 0xe8743b, metalness: 0.45, roughness: 0.5, envMap: env, envMapIntensity: 0.9 }));
  cont.add(new THREE.LineSegments(new THREE.EdgesGeometry(cont.geometry), new THREE.LineBasicMaterial({ color: 0x5a2a12, transparent: true, opacity: 0.55 })));
  const spool = new THREE.Group();
  const yarn = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.17, 28), new THREE.MeshStandardMaterial({ color: 0xf5e9d0, metalness: 0.0, roughness: 0.8, envMap: env, envMapIntensity: 1.1 }));
  const flange = new THREE.MeshStandardMaterial({ color: 0x6b7c8e, metalness: 0.7, roughness: 0.4, envMap: env });
  const f1 = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.014, 32), flange), f2 = f1.clone(); f1.position.y = 0.092; f2.position.y = -0.092; spool.add(yarn, f1, f2);
  const objs = [coil, cont, spool]; objs.forEach((o) => orbit.add(o));
  if (opt.orbiters === false) orbit.visible = false; // login: keep the globe clean
  scene.add(new THREE.AmbientLight(0xffffff, 0.9)); const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(3, 2.5, 4); scene.add(key);
  const rimL = new THREE.PointLight(theme.halo, 8, 8); rimL.position.set(-3, -1, -2); scene.add(rimL);

  // stars (dark theme)
  let stars = null;
  if (opt.stars !== false && opt.theme !== "light") {
    const sp = new Float32Array(420 * 3); for (let i = 0; i < 420; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(14 + Math.random() * 8); sp.set([v.x, v.y, v.z], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xbfd6ee, size: 0.05, transparent: true, opacity: 0.55, depthWrite: false })); scene.add(stars);
  }

  // pose state
  const cur = { ...POSES[opt.pose || "hero"], rx: 0, ry: 0, fade: 1 };
  let from = null, to = null, t0 = 0, dur = 0, resolve = null, name = opt.pose || "hero";
  let spin = name !== "dive", angY = 0, angX = 0.5, par = { x: 0, y: 0, tx: 0, ty: 0 };
  const faceY = () => -Math.atan2(ll(TR[0], TR[1]).x, ll(TR[0], TR[1]).z), faceX = TR[0] * D2R;
  const nearest = (a, b) => { while (b - a > Math.PI) b -= TAU; while (b - a < -Math.PI) b += TAU; return b; };
  if (name === "dive") { angY = faceY(); angX = faceX; } else angY = faceY() + 0.55;

  function setPose(p) { const P = POSES[p]; Object.assign(cur, P); name = p; spin = p !== "dive"; if (p === "dive") { angY = faceY(); angX = faceX; } draw(true); }
  function goto(p, ms = 1200) {
    const P = POSES[p]; if (!P) return Promise.resolve();
    if (reduced || ms <= 0) { setPose(p); return Promise.resolve(); }
    from = { z: cur.z, px: cur.px, py: cur.py, pxn: cur.pxn, pyn: cur.pyn, ay: angY, ax: angX }; to = { ...P, ay: P.face ? nearest(angY, faceY()) : angY + 0.5, ax: P.face ? faceX : 0.25 };
    t0 = performance.now(); dur = ms; name = p; spin = false; start();
    return new Promise((r) => { resolve = r; });
  }
  let sc = null;
  // scroll-linked camera: lerp between two pose objects, k in 0..1 (no tween, the page's scroll is the clock)
  function scrub(A, B, k) {
    const L = (a, b) => a + (b - a) * k;
    sc = { z: L(A.z, B.z), px: L(A.px, B.px), py: L(A.py, B.py), pxn: L(A.pxn, B.pxn), pyn: L(A.pyn, B.pyn), face: L(A.face || 0, B.face || 0) };
    Object.assign(cur, { z: sc.z, px: sc.px, py: sc.py, pxn: sc.pxn, pyn: sc.pyn }); to = null; name = "scrub";
    if (reduced) { angY = faceY() + 0.55 + (sc.face > 0.5 ? 0 : 0); draw(true); } else start();
  }
  let asp = 1;
  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w < 2 || h < 2) return asp;
    U.uH.value = Math.max(0.58, Math.min(1.15, h / 760)); const a = w / h; renderer.setSize(w, h, false); camera.aspect = a; camera.updateProjectionMatrix();
    return a;
  }
  asp = layout();
  function draw(force) {
    if (canvas.clientWidth < 2 || canvas.clientHeight < 2) return;
    const t = performance.now() / 1000; U.uTime.value = t; U.uK.value = Math.pow(cur.z / 4.7, 0.8);
    const narrow = asp < 1 ? Math.min(1.9, 1 / asp * 0.82) : 1;
    camera.position.set(0, 0, cur.z * narrow); camera.lookAt(0, 0, 0);
    root.position.set(asp < 1 ? cur.pxn : cur.px, asp < 1 ? cur.pyn : cur.py, 0);
    par.x += (par.tx - par.x) * 0.06; par.y += (par.ty - par.y) * 0.06;
    globe.rotation.y = angY; tilt.rotation.x = angX + par.y * 0.18; tilt.rotation.y = par.x * 0.22;
    ring.scale.setScalar(1 + (t % 2) * 0.5); ring.material.opacity = 0.9 * (1 - (t % 2) / 2); ring2.scale.setScalar(1 + ((t + 1) % 2) * 0.5); ring2.material.opacity = 0.9 * (1 - ((t + 1) % 2) / 2);
    const hp = headG.attributes.position; arcs.forEach((a, i) => { const k = ((t * 0.22 + a.off) % 1) * (a.pts.length - 1), p = a.pts[Math.floor(k)]; hp.setXYZ(i, p.x, p.y, p.z); }); hp.needsUpdate = true;
    objs.forEach((o, i) => { const a = t * 0.32 + i * (TAU / 3), r = 1.36; o.position.set(Math.cos(a) * r, Math.sin(a * 0.5) * 0.08, Math.sin(a) * r); o.rotation.y = t * 0.6 + i; o.rotation.x = Math.sin(t * 0.5 + i) * 0.4; });
    if (stars) stars.rotation.y = t * 0.01;
    renderer.render(scene, camera);
  }
  let raf = 0, last = 0, running = false, visible = true;
  function tick(now) {
    raf = 0; if (!running || document.hidden || !visible) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    if (to) {
      const k = Math.min(1, (now - t0) / dur), e = ease(k);
      cur.z = from.z + (to.z - from.z) * e; cur.px = from.px + (to.px - from.px) * e; cur.py = from.py + (to.py - from.py) * e; cur.pxn = from.pxn + (to.pxn - from.pxn) * e; cur.pyn = from.pyn + (to.pyn - from.pyn) * e; angY = from.ay + (to.ay - from.ay) * e; angX = from.ax + (to.ax - from.ax) * e;
      if (k >= 1) { const r = resolve; to = null; resolve = null; spin = name !== "dive"; if (r) r(); }
    } else if (sc) {
      angY += dt * 0.14 * (1 - sc.face);
      if (sc.face > 0.01) { angY += (nearest(angY, faceY()) - angY) * 0.07 * sc.face; angX += (faceX - angX) * 0.07 * sc.face; } else angX += (0.5 - angX) * 0.05;
    } else if (spin) angY += dt * 0.14;
    draw();
    if (reduced && !to) { running = false; return; }
    raf = requestAnimationFrame(tick);
  }
  function start() { if (running && raf) return; running = true; last = 0; if (!raf) raf = requestAnimationFrame(tick); }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible && running && !raf) raf = requestAnimationFrame(tick); }) : null; if (io) io.observe(canvas);
  const ro = "ResizeObserver" in window ? new ResizeObserver(() => { asp = layout(); if (!running) draw(true); }) : null; if (ro) ro.observe(canvas);
  const onVis = () => { if (!document.hidden && running && !raf) raf = requestAnimationFrame(tick); }; document.addEventListener("visibilitychange", onVis);
  const onMove = (e) => { const r = canvas.getBoundingClientRect(); par.tx = ((e.clientX - r.left) / r.width - 0.5) * 2; par.ty = ((e.clientY - r.top) / r.height - 0.5) * 2; };
  if (!reduced) window.addEventListener("pointermove", onMove, { passive: true });
  draw(true);
  return {
    goto, setPose, scrub, start, stop, resize() { asp = layout(); draw(true); }, draw: () => draw(true),
    pose: () => name,
    destroy() { stop(); if (io) io.disconnect(); if (ro) ro.disconnect(); document.removeEventListener("visibilitychange", onVis); window.removeEventListener("pointermove", onMove); scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose()); }); env.dispose(); pm.dispose(); renderer.dispose(); }
  };
}

export function webglOk() { try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; } }
