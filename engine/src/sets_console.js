import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng, canvasTex, clamp } from './util.js';

export const Q = { living: 12000, bed: 13000 };
const std = (color, rough = 0.8, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
function box(parent, w, h, d, mat, x, y, z, shadow = true) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; }
const rbox = (parent, w, h, d, r, mat, x, y, z) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };

// ------------------------------------------------------------------ props
export function controller(color = '#f2f2f2') {
  const g = new THREE.Group();
  rbox(g, 0.9, 0.22, 0.5, 0.1, std(color, 0.35), 0, 0, 0);
  for (const s of [-1, 1]) { const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.5, 10), std(color, 0.35)); grip.rotation.x = Math.PI / 2 - 0.4; grip.position.set(s * 0.36, -0.08, 0.25); g.add(grip); }
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.25), std('#1b1b22', 0.2)); pad.position.set(0, 0.12, -0.02); g.add(pad);
  const light = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.04), new THREE.MeshBasicMaterial({ color: '#3a86ff', toneMapped: false })); light.position.set(0, 0.11, -0.24); g.add(light);
  g.userData.light = light; return g;
}
export function laptop(old = true) {
  const g = new THREE.Group();
  const body = std(old ? '#7d7f86' : '#c9ccd3', 0.5, 0.4);
  rbox(g, 2.6, 0.18, 1.8, 0.06, body, 0, 0.09, 0);
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.9), std('#2a2b30', 0.6)); keys.rotation.x = -Math.PI / 2; keys.position.set(0, 0.185, -0.2); g.add(keys);
  const hinge = new THREE.Group(); hinge.position.set(0, 0.18, -0.85); g.add(hinge);
  rbox(hinge, 2.6, 1.75, 0.12, 0.05, body, 0, 0.88, 0);
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.45), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); screen.position.set(0, 0.9, 0.065); hinge.add(screen);
  if (old) { const crack = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 1.2), new THREE.MeshBasicMaterial({ color: '#dddddd' })); crack.position.set(0.6, 0.95, 0.07); crack.rotation.z = 0.6; hinge.add(crack); const tape = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.02), std('#c9b98a', 0.9)); tape.position.set(-1.0, 1.6, 0.07); tape.rotation.z = 0.5; hinge.add(tape); }
  const glow = new THREE.PointLight('#7fd1ff', 6, 6, 1.6); glow.position.set(0, 1, 0.8); hinge.add(glow);
  hinge.rotation.x = -0.25;
  const ctx = c.getContext('2d');
  // blocky "game world" drawn without any writing
  g.userData.draw = (t, mode = 'game') => {
    if (mode === 'off') { ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, 256, 160); glow.intensity = 0; tex.needsUpdate = true; return; }
    glow.intensity = 6;
    const sky = ctx.createLinearGradient(0, 0, 0, 110); sky.addColorStop(0, '#5ab0ff'); sky.addColorStop(1, '#bfe6ff'); ctx.fillStyle = sky; ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) { const x = ((i * 100 - t * 20) % 300 + 300) % 300 - 40; ctx.fillRect(x, 20 + i * 12, 46, 12); }
    ctx.fillStyle = '#4caf50'; ctx.fillRect(0, 110, 256, 50); ctx.fillStyle = '#8d5a2b'; ctx.fillRect(0, 140, 256, 20);
    for (let i = 0; i < 5; i++) { const x = ((i * 70 - t * 50) % 350 + 350) % 350 - 40; ctx.fillStyle = ['#ff5252', '#ffd740', '#7c4dff', '#00e5ff', '#ff6e40'][i]; ctx.fillRect(x, 80 - (i % 2) * 20, 30, 30); }
    const jy = 92 - Math.abs(Math.sin(t * 5)) * 22; ctx.fillStyle = '#ffcc80'; ctx.fillRect(120, jy - 12, 12, 12); ctx.fillStyle = '#ff7a1a'; ctx.fillRect(118, jy, 16, 14); ctx.fillStyle = '#2b4a8b'; ctx.fillRect(119, jy + 14, 14, 8);
    tex.needsUpdate = true;
  };
  g.userData.screen = screen; g.userData.glow = glow;
  return g;
}
function tvPainter(ctx, tex, light) {
  return (t, mode) => {
    const W = 512, H = 288;
    if (mode === 'game') { // abstract racing game: road, stripes, cars
      const sky = ctx.createLinearGradient(0, 0, 0, H * 0.45); sky.addColorStop(0, '#ff6ec7'); sky.addColorStop(1, '#ffb86b'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H * 0.45);
      ctx.fillStyle = '#2a1b4a'; ctx.fillRect(0, H * 0.45, W, H); ctx.fillStyle = '#3d3d55';
      ctx.beginPath(); ctx.moveTo(W * 0.45, H * 0.45); ctx.lineTo(W * 0.55, H * 0.45); ctx.lineTo(W * 0.95, H); ctx.lineTo(W * 0.05, H); ctx.fill();
      ctx.fillStyle = '#ffe14d'; for (let i = 0; i < 6; i++) { const k = ((i / 6 + t * 1.5) % 1); const y = H * 0.45 + k * k * H * 0.55; const w = 4 + k * 18; ctx.fillRect(W / 2 - w / 2, y, w, 6 + k * 18); }
      ctx.fillStyle = '#00e5ff'; ctx.fillRect(W / 2 - 40 + Math.sin(t * 2) * 60, H - 70, 80, 40); ctx.fillStyle = '#ff3b6b'; ctx.fillRect(W / 2 + 60 + Math.sin(t * 1.3) * 30, H * 0.62, 40, 20);
      light.color.set('#7a8cff'); light.intensity = 40 + Math.sin(t * 9) * 8;
    } else if (mode === 'static') {
      const r = rng(Math.floor(t * 30)); for (let i = 0; i < 1400; i++) { const v = Math.floor(r() * 255); ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(r() * W, r() * H, 8, 4); } light.color.set('#cccccc'); light.intensity = 30;
    } else if (mode === 'down') { // big red cross symbol on dark blue, blinking
      ctx.fillStyle = '#0b1230'; ctx.fillRect(0, 0, W, H);
      if (Math.sin(t * 7) > -0.4) { ctx.strokeStyle = '#ff2a2a'; ctx.lineWidth = 34; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(W / 2 - 70, H / 2 - 70); ctx.lineTo(W / 2 + 70, H / 2 + 70); ctx.moveTo(W / 2 + 70, H / 2 - 70); ctx.lineTo(W / 2 - 70, H / 2 + 70); ctx.stroke(); }
      light.color.set('#ff3030'); light.intensity = 48;
    } else { ctx.fillStyle = '#020204'; ctx.fillRect(0, 0, W, H); light.intensity = 0; }
    tex.needsUpdate = true;
  };
}
export function cat(color = '#f2a541') {
  const g = new THREE.Group(); const m = std(color, 0.9);
  rbox(g, 1.4, 0.8, 0.8, 0.2, m, 0, 0.7, 0);
  rbox(g, 0.75, 0.7, 0.7, 0.2, m, 0.85, 1.15, 0);
  for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 4), m); ear.position.set(0.85 + 0.05, 1.6, s * 0.2); g.add(ear); const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), std('#1b1b1b', 0.2)); eye.position.set(1.22, 1.2, s * 0.15); g.add(eye); }
  for (const [x, z] of [[-0.45, -0.25], [-0.45, 0.25], [0.45, -0.25], [0.45, 0.25]]) rbox(g, 0.22, 0.4, 0.22, 0.06, m, x, 0.2, z);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1, 6), m); tail.position.set(-0.85, 1.2, 0); tail.rotation.z = 0.6; g.add(tail);
  g.userData.tail = tail; g.traverse((o) => (o.castShadow = true)); return g;
}
export function coins(parent, n, seed) {
  const r = rng(seed), mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 18), new THREE.MeshStandardMaterial({ color: '#ffcc33', metalness: 0.9, roughness: 0.25, emissive: '#7a5200', emissiveIntensity: 0.3 }), n);
  const sd = []; for (let i = 0; i < n; i++) sd.push([r(), r(), r(), r()]); mesh.frustumCulled = false; mesh.castShadow = true; parent.add(mesh);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  return (t, center, spread, rate = 1) => {
    for (let i = 0; i < n; i++) { const [a, b, c, d] = sd[i]; const fall = (b * 12 + t * (4 + d * 3) * rate) % 12; v.set(center[0] + (a - 0.5) * spread, center[1] + 12 - fall, center[2] + (c - 0.5) * spread * 0.6); e.set(t * (4 + a * 5), t * 3 * d, t * 2); q.setFromEuler(e); m4.compose(v, q, one); mesh.setMatrixAt(i, m4); }
    mesh.instanceMatrix.needsUpdate = true;
  };
}

// ------------------------------------------------------------------ living room (console gaming)
export function buildLiving(scene) {
  const X = Q.living, g = new THREE.Group(); scene.add(g);
  const floor = canvasTex(THREE, 256, 256, (ctx, w, h) => { for (let i = 0; i < 8; i++) { ctx.fillStyle = ['#8a5a3a', '#7d5033', '#946343'][i % 3]; ctx.fillRect(0, i * 32, w, 32); ctx.fillStyle = 'rgba(40,20,10,0.4)'; ctx.fillRect(0, i * 32, w, 2); } }, { repeat: [6, 6] });
  box(g, 40, 0.4, 30, std('#ffffff', 0.6, 0, { map: floor }), X, -0.2, 0, false);
  const wall = std('#3d3a5c', 0.9);
  box(g, 40, 16, 1, wall, X, 8, -14); box(g, 1, 16, 30, wall, X - 20, 8, 0); box(g, 1, 16, 30, wall, X + 20, 8, 0);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(7, 40), std('#6a3d8f', 1)); rug.rotation.x = -Math.PI / 2; rug.position.set(X, 0.02, -1); g.add(rug);
  // big TV on a low cabinet + console box
  box(g, 14, 2, 3, std('#1f1f26', 0.5), X, 1, -12.2);
  rbox(g, 14.6, 8.4, 0.5, 0.1, std('#0b0b0f', 0.3, 0.5), X, 7, -12.9);
  const c = document.createElement('canvas'); c.width = 512; c.height = 288; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(14, 7.9), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); screen.position.set(X, 7, -12.62); g.add(screen);
  const tvLight = new THREE.PointLight('#7a8cff', 40, 40, 1.2); tvLight.position.set(X, 6, -9); g.add(tvLight);
  rbox(g, 2.4, 0.9, 1.8, 0.15, std('#f2f2f2', 0.3), X + 5, 2.45, -12); const strip = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: '#3a86ff', toneMapped: false })); strip.position.set(X + 5, 2.45, -11.1); g.add(strip);
  // couch facing the TV
  const fab = std('#c0392b', 0.95);
  rbox(g, 14, 1.4, 4.5, 0.3, fab, X, 0.9, 4); rbox(g, 14, 3.4, 1.2, 0.3, fab, X, 2.6, 6.0); rbox(g, 1.3, 2.4, 4.6, 0.3, fab, X - 7.3, 1.6, 4); rbox(g, 1.3, 2.4, 4.6, 0.3, fab, X + 7.3, 1.6, 4);
  for (let i = -1; i <= 1; i++) rbox(g, 4.4, 0.6, 3.8, 0.25, std('#d94a3a', 0.95), X + i * 4.5, 1.85, 3.8);
  // lamp, plant, snacks, window with night
  box(g, 0.2, 7, 0.2, std('#222'), X - 16, 3.5, -10); const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.3, 1.4, 16, 1, true), std('#f3e1b5', 0.9, 0, { side: THREE.DoubleSide })); shade.position.set(X - 16, 7.4, -10); g.add(shade);
  const lamp = new THREE.PointLight('#ffcf8a', 30, 22, 1.5); lamp.position.set(X - 16, 7, -10); g.add(lamp);
  rbox(g, 4, 1.6, 2.4, 0.2, std('#5a3a24', 0.6), X, 0.8, -0.5);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std('#ffffff', 0.4)); bowl.position.set(X - 0.8, 2.3, -0.5); bowl.rotation.x = Math.PI; g.add(bowl);
  for (let i = 0; i < 12; i++) { const p = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), std('#ffd87a', 0.9)); p.position.set(X - 0.8 + Math.cos(i) * 0.4, 2.35 + (i % 3) * 0.08, -0.5 + Math.sin(i) * 0.4); g.add(p); }
  const win = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshBasicMaterial({ color: '#141a3a' })); win.position.set(X + 13, 9, -13.45); g.add(win);
  const paint = tvPainter(c.getContext('2d'), tex, tvLight);
  return { group: g, X, update(t, mode = 'game') { paint(t, mode); strip.material.color.set(mode === 'game' ? '#3a86ff' : mode === 'down' ? '#ff2a2a' : '#222'); } };
}

// ------------------------------------------------------------------ the narrator's bedroom (old laptop, time-lapse window)
export function buildBed(scene) {
  const X = Q.bed, g = new THREE.Group(); scene.add(g);
  const floor = canvasTex(THREE, 128, 128, (ctx, w, h) => { ctx.fillStyle = '#4a6fa5'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < w; i += 16) ctx.fillRect(i, 0, 2, h); }, { repeat: [6, 6] });
  box(g, 34, 0.4, 28, std('#ffffff', 0.9, 0, { map: floor }), X, -0.2, 0, false);
  const wallM = std('#f0d9b5', 0.9);
  box(g, 34, 16, 1, wallM, X, 8, -14); box(g, 1, 16, 28, wallM, X - 17, 8, 0); box(g, 1, 16, 28, wallM, X + 17, 8, 0);
  // window with a sky that can go from night to dawn
  const skyMat = new THREE.MeshBasicMaterial({ color: '#141a3a' });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(7, 5.5), skyMat); sky.position.set(X + 8, 9, -13.45); g.add(sky);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(0.6, 20), new THREE.MeshBasicMaterial({ color: '#fff6cc', toneMapped: false })); moon.position.set(X + 10, 10.5, -13.4); g.add(moon);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(0.8, 20), new THREE.MeshBasicMaterial({ color: '#ffd27a', toneMapped: false })); sun.position.set(X + 6, 6.5, -13.4); g.add(sun);
  for (const [w, h, x, y] of [[7.6, 0.4, 8, 6.05], [7.6, 0.4, 8, 11.95], [0.4, 6.2, 4.2, 9], [0.4, 6.2, 11.8, 9], [0.25, 5.5, 8, 9]]) box(g, w, h, 0.4, std('#ffffff'), X + x, y, -13.3);
  const daylight = new THREE.DirectionalLight('#ffe0b0', 0); daylight.position.set(X + 8, 12, -10); daylight.target.position.set(X, 0, 4); g.add(daylight); g.add(daylight.target);
  // desk + chair + old laptop
  rbox(g, 9, 0.4, 4, 0.08, std('#a0703c', 0.6), X - 4, 3.2, -10.5); for (const lx of [-8, 0]) box(g, 0.4, 3.2, 3.6, std('#8a5f33', 0.6), X + lx, 1.6, -10.5);
  const lap = laptop(true); lap.position.set(X - 4, 3.4, -10.6); g.add(lap);
  rbox(g, 2.6, 0.4, 2.6, 0.1, std('#2d2d35', 0.5), X - 4, 2.1, -7.6); box(g, 0.3, 2, 0.3, std('#555'), X - 4, 1, -7.6); rbox(g, 2.6, 2.8, 0.4, 0.1, std('#2d2d35', 0.5), X - 4, 3.7, -6.4);
  const smoke = []; const sm = new THREE.MeshBasicMaterial({ color: '#cfcfcf', transparent: true, opacity: 0.3, depthWrite: false });
  for (let i = 0; i < 10; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), sm.clone()); g.add(p); smoke.push([p, i / 10]); }
  // bed, posters (pure colour blocks), shelf of games
  rbox(g, 6, 1.4, 10, 0.2, std('#3c5a8a', 0.9), X + 12, 1.1, 2); rbox(g, 6.2, 0.9, 9.6, 0.3, std('#ffffff', 0.9), X + 12, 2.1, 2); rbox(g, 5, 0.9, 1.8, 0.3, std('#f7f7f7', 0.9), X + 12, 2.8, -1.8); rbox(g, 6.3, 0.6, 6, 0.2, std('#ff7a1a', 0.9), X + 12, 2.5, 4);
  for (const [px, c1, c2] of [[-12, '#ff4d6d', '#ffd166'], [-7, '#06d6a0', '#118ab2']]) { box(g, 3.4, 4.4, 0.1, std(c1, 0.8), X + px, 9.5, -13.45, false); box(g, 2.2, 2.2, 0.12, std(c2, 0.8), X + px, 9.8, -13.4, false); }
  // door (Kevin knocks)
  box(g, 4, 8, 0.4, std('#8a5f33', 0.6), X - 16.6, 4, 6).rotation.y = Math.PI / 2;
  const lamp = new THREE.PointLight('#ffe0b0', 70, 40, 1.4); lamp.position.set(X, 13, 2); g.add(lamp);
  const coinFx = coins(g, 220, 77);
  const cA = new THREE.Color('#141a3a'), cB = new THREE.Color('#ffb37a'), cC = new THREE.Color('#9fd3ff');
  return {
    group: g, X, laptop: lap,
    update(t, opts = {}) {
      const dawn = opts.dawn ?? 0; // 0 night → 1 morning
      skyMat.color.copy(cA).lerp(dawn < 0.5 ? cB : cC, dawn < 0.5 ? dawn * 2 : 1).lerp(cC, Math.max(0, dawn - 0.5) * 2);
      moon.position.y = 10.5 - dawn * 6; moon.visible = dawn < 0.6; sun.position.y = 6.5 + dawn * 4.5; sun.visible = dawn > 0.25;
      daylight.intensity = dawn * 2.2; lamp.intensity = 70 - dawn * 30;
      lap.userData.draw(t, opts.screen ?? 'game');
      const smk = opts.smoke ?? 0;
      smoke.forEach(([p, ph]) => { const k = (t * 0.8 + ph) % 1; p.visible = smk > 0; p.position.set(X - 4 + Math.sin(ph * 30) * 0.4 * k, 4.2 + k * 3.5, -11.2 + k * 0.4); p.scale.setScalar(0.4 + k * 1.6); p.material.opacity = 0.35 * smk * Math.sin(k * Math.PI); });
      if (opts.coins) coinFx(t, [X - 2, 0, -5], 16, 1); else coinFx(-999, [X, -50, 0], 1, 0);
    },
  };
}
