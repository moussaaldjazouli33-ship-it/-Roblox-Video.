import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng, canvasTex, clamp } from './util.js';

export const P = { yard: 9000, court: 10000, room: 11000 };
const std = (color, rough = 0.8, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
function box(parent, w, h, d, mat, x, y, z, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}
const PARTY = ['#ff4d6d', '#ffd166', '#06d6a0', '#118ab2', '#ef476f', '#8338ec', '#ff9f1c', '#3a86ff'];

// ------------------------------------------------------------------ props
export function partyHat(color = '#ff4d6d', scale = 1) {
  const tex = canvasTex(THREE, 64, 64, (ctx, w, h) => { ctx.fillStyle = color; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) ctx.fillRect(i * 16, 0, 7, h); });
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.ConeGeometry(0.42 * scale, 1.1 * scale, 16), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })); c.position.y = 0.55 * scale; c.castShadow = true; g.add(c);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.14 * scale, 8, 6), std('#ffd166', 0.9)); pom.position.y = 1.12 * scale; g.add(pom);
  return g;
}
export function cake(parent, x, y, z, candles = 3) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const l1 = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.8, 28), std('#ffb3c6', 0.6)); l1.position.y = 0.4; l1.castShadow = true; g.add(l1);
  const l2 = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.6, 28), std('#fff0f3', 0.6)); l2.position.y = 1.1; g.add(l2);
  const drip = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.1, 6, 28), std('#ff4d6d', 0.5)); drip.rotation.x = Math.PI / 2; drip.position.y = 0.78; g.add(drip);
  const flames = [];
  for (let i = 0; i < candles; i++) {
    const a = (i / candles) * Math.PI * 2;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 6), std(PARTY[i % PARTY.length], 0.5)); c.position.set(Math.cos(a) * 0.45, 1.65, Math.sin(a) * 0.45); g.add(c);
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffcf5a', toneMapped: false })); f.scale.y = 1.6; f.position.set(c.position.x, 2.0, c.position.z); g.add(f); flames.push(f);
  }
  const light = new THREE.PointLight('#ffb35a', 8, 6, 1.6); light.position.y = 2.2; g.add(light);
  g.userData.update = (t) => flames.forEach((f, i) => { f.scale.set(1 + Math.sin(t * 20 + i) * 0.15, 1.6 + Math.sin(t * 27 + i * 2) * 0.3, 1); });
  return g;
}
export function pizza(parent, x, y, z) {
  const tex = canvasTex(THREE, 256, 256, (ctx, w, h) => {
    const r = rng(5); ctx.fillStyle = '#d99a4e'; ctx.beginPath(); ctx.arc(128, 128, 126, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8483a'; ctx.beginPath(); ctx.arc(128, 128, 108, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe08a'; for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(30 + r() * 196, 30 + r() * 196, 10 + r() * 14, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#b3261e'; for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = r() * 85; ctx.beginPath(); ctx.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 13, 0, 7); ctx.fill(); }
    ctx.strokeStyle = 'rgba(90,40,10,0.6)'; ctx.lineWidth = 3; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(128 + Math.cos(i * 0.785) * 120, 128 + Math.sin(i * 0.785) * 120); ctx.lineTo(128 - Math.cos(i * 0.785) * 120, 128 - Math.sin(i * 0.785) * 120); ctx.stroke(); }
  });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.15, 32), [std('#c8843e'), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }), std('#c8843e')]);
  m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
}
export function balloons(parent, x, y, z, n, seed) {
  const r = rng(seed), list = [];
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group(); parent.add(g);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), std(PARTY[Math.floor(r() * PARTY.length)], 0.25, 0.1)); b.scale.y = 1.18; b.castShadow = true; g.add(b);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 3, 4), std('#eeeeee')); s.position.y = -2.3; g.add(s);
    const base = [x + (r() - 0.5) * 2.4, y + r() * 1.5, z + (r() - 0.5) * 1.6], ph = r() * 6;
    list.push([g, base, ph]);
  }
  return (t) => { for (const [g, b, ph] of list) { g.position.set(b[0] + Math.sin(t * 0.9 + ph) * 0.2, b[1] + Math.sin(t * 1.3 + ph) * 0.25, b[2]); g.rotation.z = Math.sin(t + ph) * 0.1; } };
}
export function stringLights(parent, a, b, sag, n) { // emissive bulbs along a catenary
  const list = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n; const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: PARTY[i % PARTY.length], toneMapped: false }));
    m.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, a[2] + (b[2] - a[2]) * k); parent.add(m); list.push(m);
  }
  const base = list.map((m) => m.material.color.clone());
  return (t) => list.forEach((m, i) => m.material.color.copy(base[i]).multiplyScalar(0.6 + 0.4 * Math.max(0, Math.sin(t * 4 + i * 0.8))));
}
export function confetti(parent, center, spread, n, seed) {
  const r = rng(seed), mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.18, 0.12), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), n);
  const sd = []; for (let i = 0; i < n; i++) { mesh.setColorAt(i, new THREE.Color(PARTY[i % PARTY.length])); sd.push([r(), r(), r(), r()]); }
  mesh.frustumCulled = false; parent.add(mesh);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  return (t) => {
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = sd[i]; const fall = (b * 14 + t * (1.5 + d)) % 14;
      v.set(center[0] + (a - 0.5) * spread + Math.sin(t * 2 + d * 9) * 0.6, center[1] + 12 - fall, center[2] + (c - 0.5) * spread);
      e.set(t * (3 + a * 4), t * (2 + c * 3), t * d * 5); q.setFromEuler(e); m4.compose(v, q, one); mesh.setMatrixAt(i, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}
export function goldfishBowl(parent, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const water = new THREE.Mesh(new THREE.SphereGeometry(1.0, 24, 16, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.7), new THREE.MeshStandardMaterial({ color: '#7fd8ff', transparent: true, opacity: 0.35, roughness: 0.05 })); water.position.y = 1; g.add(water);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1.08, 24, 16, 0, Math.PI * 2, Math.PI * 0.18, Math.PI * 0.82), new THREE.MeshStandardMaterial({ color: '#e8fbff', transparent: true, opacity: 0.18, roughness: 0.02, metalness: 0.4, depthWrite: false, side: THREE.DoubleSide })); glass.position.y = 1; g.add(glass);
  const pebbles = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.6, 0.15, 20), std('#6a8caf', 1)); pebbles.position.y = 0.15; g.add(pebbles);
  const fish = new THREE.Group(); g.add(fish);
  const fm = std('#ff8c1a', 0.4, 0, { emissive: '#ff5a00', emissiveIntensity: 0.25 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), fm); body.scale.set(1.4, 1, 0.75); fish.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.35, 4), fm); tail.rotation.z = Math.PI / 2; tail.position.x = -0.5; fish.add(tail);
  for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), std('#111', 0.2)); eye.position.set(0.24, 0.07, s * 0.17); fish.add(eye); const w = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), new THREE.MeshBasicMaterial({ color: '#fff' })); w.position.set(0.28, 0.1, s * 0.21); fish.add(w); }
  const hat = partyHat('#3a86ff', 0.38); hat.position.set(0.05, 0.22, 0); hat.rotation.z = -0.3; fish.add(hat);
  g.userData.fish = fish; g.userData.tail = tail;
  g.userData.update = (t, look = 0) => {
    const a = t * 0.9; fish.position.set(Math.cos(a) * 0.35 * (1 - look), 1 + Math.sin(t * 1.7) * 0.12, Math.sin(a) * 0.3 * (1 - look));
    fish.rotation.y = look ? -Math.PI / 2 * look + (-a - Math.PI / 2) * (1 - look) : -a - Math.PI / 2;
    tail.rotation.y = Math.sin(t * 12) * 0.5;
  };
  return g;
}
export function makeBall(scene) {
  const tex = canvasTex(THREE, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#e8661c'; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
    for (const x of [w / 4, (3 * w) / 4]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(w / 2, h / 2, 40, h / 2, 0, 0, 7); ctx.stroke();
  });
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.48, 24, 16), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 })); b.castShadow = true; scene.add(b); return b;
}
export function guitar(color = '#c0392b') {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.3, 24), std(color, 0.4)); body.rotation.x = Math.PI / 2; body.scale.set(1, 1, 1.25); g.add(body);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), std('#1a1a1a')); hole.position.z = 0.16; g.add(hole);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.22, 0.12), std('#5a3a1e', 0.6)); neck.position.set(1.5, 0, 0.05); g.add(neck);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.14), std('#2b1a0e', 0.6)); head.position.set(2.7, 0, 0.05); g.add(head);
  g.traverse((m) => (m.castShadow = true));
  return g;
}

// ------------------------------------------------------------------ backyard (pool, pizza, birthday) at night
export function buildYard(scene) {
  const X = P.yard, g = new THREE.Group(); scene.add(g);
  const grass = canvasTex(THREE, 256, 256, (ctx, w, h) => { const r = rng(4); ctx.fillStyle = '#3f8f3a'; ctx.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { ctx.fillStyle = r() < 0.5 ? 'rgba(20,60,20,0.35)' : 'rgba(140,200,90,0.25)'; ctx.fillRect(r() * w, r() * h, 1.5, 4); } }, { repeat: [30, 30] });
  box(g, 200, 0.2, 200, std('#ffffff', 1, 0, { map: grass }), X, -0.1, 0, false);
  // house backdrop
  const house = std('#f1e3c8', 0.85), roof = std('#8c3b2e', 0.7);
  box(g, 44, 16, 14, house, X, 8, -26); const rf = box(g, 46, 1.2, 16, roof, X, 16.5, -26);
  for (let i = -3; i <= 3; i++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4), new THREE.MeshBasicMaterial({ color: '#ffd38a', toneMapped: false })); w.position.set(X + i * 6, 10, -18.95); g.add(w); }
  const door = new THREE.Mesh(new THREE.PlaneGeometry(4, 7), new THREE.MeshBasicMaterial({ color: '#ffe0a8', toneMapped: false })); door.position.set(X + 3, 3.5, -18.95); g.add(door);
  // pool with tiles + glowing water
  const deck = std('#e8dccb', 0.7);
  box(g, 30, 0.5, 18, deck, X - 6, 0.25, 0, false);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(22, 11, 30, 16), new THREE.MeshStandardMaterial({ color: '#36d1ff', emissive: '#0aa8e0', emissiveIntensity: 0.9, roughness: 0.05, transparent: true, opacity: 0.92 }));
  water.rotation.x = -Math.PI / 2; water.position.set(X - 6, 0.52, 0); g.add(water);
  const poolLight = new THREE.PointLight('#5ce1ff', 90, 30, 1.4); poolLight.position.set(X - 6, 2.5, 0); g.add(poolLight);
  // floaties
  const floaties = [];
  for (const [fx, fz, c] of [[-12, -2, '#ff4d6d'], [-3, 3, '#ffd166'], [1, -3, '#06d6a0']]) { const t = new THREE.Mesh(new THREE.TorusGeometry(1, 0.38, 10, 24), std(c, 0.4)); t.rotation.x = Math.PI / 2; t.position.set(X + fx, 0.7, fz); g.add(t); floaties.push(t); }
  // diving board
  box(g, 1.6, 0.25, 6, std('#ffffff', 0.4), X + 7.5, 1.6, 0); box(g, 1.2, 1.4, 1.2, std('#9aa'), X + 9, 0.7, 0);
  // pizza table (right) and birthday table (left back)
  const tableTop = std('#ffffff', 0.6), legs = std('#777', 0.4, 0.6);
  box(g, 10, 0.3, 4, std('#d63b3b', 0.7), X + 20, 2.6, 4); box(g, 9.6, 2.5, 3.6, legs, X + 20, 1.25, 4);
  pizza(g, X + 17.3, 2.85, 4); pizza(g, X + 20.5, 2.85, 3.6); pizza(g, X + 23, 2.85, 4.4);
  box(g, 8, 0.3, 4, tableTop, X - 26, 2.6, -6); box(g, 7.6, 2.5, 3.6, legs, X - 26, 1.25, -6);
  const bcake = cake(g, X - 26, 2.75, -6, 5);
  const fx = [balloons(g, X - 30, 6.5, -8, 6, 3), balloons(g, X - 22, 6.5, -8, 5, 4), balloons(g, X + 24, 6.5, 1, 5, 5),
    stringLights(g, [X - 34, 9, -14], [X + 30, 9, -14], 2.0, 50), stringLights(g, [X - 34, 9, 10], [X + 30, 9, 10], 2.2, 50),
    stringLights(g, [X - 20, 9.2, -14], [X - 20, 9.2, 10], 1.8, 20), stringLights(g, [X + 10, 9.2, -14], [X + 10, 9.2, 10], 1.8, 20),
    confetti(g, [X - 6, 0, 0], 40, 500, 9)];
  for (const [px, pz] of [[-34, -14], [30, -14], [-34, 10], [30, 10], [-20, -14], [10, -14], [-20, 10], [10, 10]]) box(g, 0.3, 9.5, 0.3, std('#3b2a1e', 0.8), X + px, 4.75, pz);
  // colorful party lights
  const disco = [];
  for (const [lx, lz, c] of [[-20, 6, '#ff4dd2'], [10, 6, '#4d7cff'], [-6, -10, '#ffd24d'], [20, 2, '#ff6a3d']]) { const l = new THREE.PointLight(c, 120, 28, 1.4); l.position.set(X + lx, 8, lz); g.add(l); disco.push(l); }
  // street + curb in front of the party, neighbour houses, hills, moon and stars (suburban night)
  box(g, 200, 0.12, 10, std('#3d3d44', 0.95), X, 0.02, 21, false);
  for (let x = -90; x < 90; x += 8) box(g, 3.5, 0.03, 0.35, std('#e8c547', 0.8), X + x, 0.1, 21, false);
  box(g, 200, 0.4, 3.6, std('#b9b4ad', 0.9), X, 0.2, 14.6, false); box(g, 200, 0.45, 0.35, std('#d9d4cc', 0.8), X, 0.22, 16.4, false);
  for (const [hx, hc] of [[-50, '#e9a0a0'], [48, '#a8c8e8'], [-88, '#f1e0a8'], [86, '#b8e0b0']]) {
    box(g, 22, 12, 14, std(hc, 0.85), X + hx, 6, -24); const rf2 = box(g, 17, 17, 15, std('#4a3a4e', 0.8), X + hx, 12, -24); rf2.rotation.z = Math.PI / 4; rf2.scale.set(0.95, 0.95, 1);
    for (const wx of [-6, 0, 6]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3), new THREE.MeshBasicMaterial({ color: '#ffd38a', toneMapped: false })); w.position.set(X + hx + wx, 6, -16.95); g.add(w); }
  }
  for (const [hx, hz, sx] of [[-120, -170, 140], [60, -190, 170], [-20, -230, 220]]) { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), std('#2f5a34', 1)); h.scale.set(sx, 34, 60); h.position.set(X + hx, -8, hz); g.add(h); }
  const moon = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: '#fffbe8', fog: false, toneMapped: false })); moon.position.set(X - 30, 120, -260); g.add(moon);
  { const r2 = rng(17), pos = []; for (let i = 0; i < 500; i++) { const a = r2() * Math.PI, e = 0.12 + r2() * 1.2; pos.push(X + Math.cos(a) * Math.cos(e) * -300, 30 + Math.sin(e) * 280, -Math.sin(a) * Math.cos(e) * 300); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, fog: false, toneMapped: false }))); }
  // speakers
  for (const sx of [-14, 2]) { box(g, 2, 3.4, 2, std('#1b1b22', 0.5), X + sx, 2.2, -10); const cone = new THREE.Mesh(new THREE.CircleGeometry(0.6, 16), std('#444', 0.3, 0.6)); cone.position.set(X + sx, 2.4, -8.99); g.add(cone); }
  return {
    group: g, X, cake: bcake, confettiOn: true,
    update(t, on = true) {
      for (const f of fx) f(t); bcake.userData.update(t);
      g.children.forEach((m) => { if (m.isInstancedMesh && m.count === 500) m.visible = on; });
      if (!on) g.traverse((m) => { if (m.isMesh && m.geometry.type === 'SphereGeometry' && m.geometry.parameters.radius === 0.16) m.material.color.multiplyScalar(0.12); });
      const p = water.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 0.8 + t * 2.4) * 0.07 + Math.cos(p.getY(i) + t * 2) * 0.06); p.needsUpdate = true; water.geometry.computeVertexNormals();
      floaties.forEach((f, i) => { f.position.y = 0.7 + Math.sin(t * 2 + i) * 0.08; f.rotation.z = t * 0.2 * (i % 2 ? 1 : -1); });
      disco.forEach((l, i) => { l.intensity = on ? 80 + 60 * Math.max(0, Math.sin(t * 4 + i * 1.7)) : 6; }); poolLight.intensity = on ? 90 : 35;
    },
  };
}

// ------------------------------------------------------------------ basketball court with bleachers and scoreboard
export function buildCourt(scene) {
  const X = P.court, g = new THREE.Group(); scene.add(g);
  const grass = canvasTex(THREE, 128, 128, (ctx, w, h) => { const r = rng(6); ctx.fillStyle = '#4c9a3f'; ctx.fillRect(0, 0, w, h); for (let i = 0; i < 2000; i++) { ctx.fillStyle = 'rgba(20,70,20,0.3)'; ctx.fillRect(r() * w, r() * h, 1, 3); } }, { repeat: [40, 40] });
  box(g, 300, 0.2, 300, std('#ffffff', 1, 0, { map: grass }), X, -0.12, 0, false);
  // court surface with lines: 28 x 50 studs, hoop at z = -22
  const courtTex = canvasTex(THREE, 512, 896, (ctx, w, h) => {
    ctx.fillStyle = '#2f6db5'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d9583b'; ctx.fillRect(w * 0.32, 0, w * 0.36, h * 0.22); ctx.fillRect(w * 0.32, h * 0.78, w * 0.36, h * 0.22);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7; ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.beginPath(); ctx.moveTo(10, h / 2); ctx.lineTo(w - 10, h / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 70, 0, 7); ctx.stroke();
    ctx.strokeRect(w * 0.32, 10, w * 0.36, h * 0.22 - 10); ctx.strokeRect(w * 0.32, h * 0.78, w * 0.36, h * 0.22 - 10);
    ctx.beginPath(); ctx.arc(w / 2, 70, 200, 0.1, Math.PI - 0.1); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, h - 70, 200, Math.PI + 0.1, -0.1); ctx.stroke();
  });
  const court = new THREE.Mesh(new THREE.PlaneGeometry(30, 52), new THREE.MeshStandardMaterial({ map: courtTex, roughness: 0.75 }));
  court.rotation.x = -Math.PI / 2; court.position.set(X, 0.06, 0); court.receiveShadow = true; g.add(court);
  box(g, 34, 0.1, 56, std('#4a5560', 0.9), X, -0.04, 0, false);
  // hoops at both ends
  const hoops = [];
  const mkHoop = (zSign) => {
    const hg = new THREE.Group(); hg.position.set(X, 0, zSign * 24); hg.rotation.y = zSign < 0 ? 0 : Math.PI; g.add(hg);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 11, 12), std('#2b2b30', 0.4, 0.7)); pole.position.set(0, 5.5, -1.5); pole.castShadow = true; hg.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 2), std('#2b2b30', 0.4, 0.7)); arm.position.set(0, 10.4, -0.6); hg.add(arm);
    const bbTex = canvasTex(THREE, 256, 160, (ctx, w, h) => { ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = '#e8401c'; ctx.lineWidth = 10; ctx.strokeRect(6, 6, w - 12, h - 12); ctx.strokeRect(w * 0.33, h * 0.42, w * 0.34, h * 0.42); });
    const bb = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.4, 0.2), new THREE.MeshStandardMaterial({ map: bbTex, roughness: 0.3 })); bb.position.set(0, 10.6, 0.4); bb.castShadow = true; hg.add(bb);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.07, 8, 28), std('#ff5a1f', 0.4, 0.5)); rim.rotation.x = Math.PI / 2; rim.position.set(0, 9.2, 1.35); hg.add(rim);
    const net = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.5, 1.4, 14, 3, true), new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true })); net.position.set(0, 8.5, 1.35); hg.add(net);
    hoops.push({ hg, net, rimWorld: new THREE.Vector3(X, 9.2, zSign * 24 - zSign * 1.35) });
  };
  mkHoop(-1); mkHoop(1);
  // bleachers along both sides (x = ±19..±27), seats at 3 heights
  const benchMat = std('#c9ccd1', 0.4, 0.6), standMat = std('#5c6470', 0.7);
  const seats = [];
  for (const side of [-1, 1]) for (let row = 0; row < 4; row++) {
    const x = X + side * (19 + row * 2.4), y = 0.8 + row * 1.8;
    box(g, 2.4, y, 44, standMat, x, y / 2, 0); box(g, 2.6, 0.35, 44, benchMat, x, y + 0.15, 0);
    for (let k = 0; k < 9; k++) seats.push([x, y + 0.3, -18 + k * 4.5 + (row % 2) * 2.2, side]);
  }
  // scoreboard at the far end behind hoop (+text digits drawn on canvas)
  const sc = document.createElement('canvas'); sc.width = 512; sc.height = 256; const sctx = sc.getContext('2d'); const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
  box(g, 15, 8, 1, std('#1b1d22', 0.5), X, 17, -34); for (const px of [-5, 5]) box(g, 0.6, 13, 0.6, std('#2b2b30'), X + px, 6.5, -34);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshBasicMaterial({ map: st, toneMapped: false })); board.position.set(X, 17, -33.45); g.add(board);
  const drawScore = (home, away) => { // no lettering or digits: each team is a column of light cells
    sctx.fillStyle = '#0a0b0e'; sctx.fillRect(0, 0, 512, 256);
    const col = (x0, n, c) => { for (let i = 0; i < 10; i++) { sctx.fillStyle = i < n ? c : '#1d2026'; sctx.beginPath(); sctx.roundRect(x0, 220 - i * 21, 160, 16, 4); sctx.fill(); } };
    col(50, Math.round(home / 5), '#ffb020'); col(302, Math.round(away / 5), '#ff3b2a');
    sctx.fillStyle = '#ffb020'; sctx.beginPath(); sctx.arc(130, 22, 9, 0, 7); sctx.fill(); sctx.fillStyle = '#ff3b2a'; sctx.beginPath(); sctx.arc(382, 22, 9, 0, 7); sctx.fill();
    st.needsUpdate = true;
  };
  drawScore(0, 0);
  // light towers
  const towers = [];
  for (const [tx, tz] of [[-16, -28], [16, -28], [-16, 28], [16, 28]]) { box(g, 0.6, 22, 0.6, std('#2b2b30'), X + tx, 11, tz); const head = new THREE.Mesh(new THREE.BoxGeometry(3, 1.5, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })); head.position.set(X + tx, 22, tz); g.add(head); towers.push(head); }
  const nightLamp = new THREE.SpotLight('#fff1d6', 0, 70, 0.55, 0.5, 1.1); nightLamp.position.set(X + 6, 24, -12); nightLamp.target.position.set(X, 0, -16); nightLamp.castShadow = true; nightLamp.shadow.mapSize.set(1024, 1024); g.add(nightLamp); g.add(nightLamp.target);
  // trees + fence around
  const r = rng(12);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, d = 46 + r() * 10; const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 5, 6), std('#5a3d28')); tr.position.set(X + Math.cos(a) * d, 2.5, Math.sin(a) * d * 0.9); g.add(tr); const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(3 + r() * 1.5, 0), std(['#3e8e41', '#57a64a', '#2f7a3a'][i % 3], 1)); cr.position.set(tr.position.x, 7 + r(), tr.position.z); cr.castShadow = true; g.add(cr); }
  // white picket fence behind the hoop + rolling hills (as in the reference)
  for (let x = -17; x <= 17; x += 1.1) box(g, 0.5, 4.2, 0.2, std('#f4f4f4', 0.7), X + x, 2.1, -30.5);
  box(g, 35, 0.35, 0.25, std('#f4f4f4', 0.7), X, 3.4, -30.4); box(g, 35, 0.35, 0.25, std('#f4f4f4', 0.7), X, 1.0, -30.4);
  stringFlags(g, [X - 17, 6.5, -30.2], [X + 17, 6.5, -30.2]);
  for (const [hx, hz, sx] of [[-60, -120, 90], [50, -140, 110], [0, -190, 160]]) { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), std('#6fbf5a', 1)); h.scale.set(sx, 30, 50); h.position.set(X + hx, -6, hz); g.add(h); }
  // pennant flags over the bleachers
  const flags = [stringFlags(g, [X - 30, 14, -22], [X - 30, 14, 22]), stringFlags(g, [X + 30, 14, -22], [X + 30, 14, 22])];
  return {
    group: g, X, hoops, seats, drawScore, nightLamp, towers, score: -1,
    update(t, night = false, home = 0) {
      if (home !== this.score) { drawScore(home, 12); this.score = home; }
      nightLamp.intensity = night ? 2500 : 0; towers.forEach((h, i) => h.material.color.setScalar(night ? (i === 0 ? 1 : 0.08) : 1));
    },
  };
}
function stringFlags(parent, a, b) {
  const n = 22, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0, -1.2, 0], 3)); geo.computeVertexNormals();
  for (let i = 0; i < n; i++) { const k = i / (n - 1); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: PARTY[i % PARTY.length], side: THREE.DoubleSide })); m.position.set(a[0] + (b[0] - a[0]) * k, a[1] - Math.sin(k * Math.PI) * 1.5, a[2] + (b[2] - a[2]) * k); m.rotation.y = Math.PI / 2; parent.add(m); }
}

// ------------------------------------------------------------------ the boy's lonely party room
export function buildRoom(scene) {
  const X = P.room, g = new THREE.Group(); scene.add(g);
  const floor = canvasTex(THREE, 256, 256, (ctx, w, h) => { const r = rng(2); for (let i = 0; i < 8; i++) { ctx.fillStyle = ['#b07a4a', '#a56f40', '#ba8656'][i % 3]; ctx.fillRect(0, i * 32, w, 32); ctx.fillStyle = 'rgba(60,30,10,0.4)'; ctx.fillRect(0, i * 32, w, 2); ctx.fillRect(r() * w, i * 32, 2, 32); } }, { repeat: [5, 5] });
  box(g, 34, 0.4, 28, std('#ffffff', 0.6, 0, { map: floor }), X, -0.2, 0, false);
  const wall = canvasTex(THREE, 128, 128, (ctx, w, h) => { ctx.fillStyle = '#7ec8e3'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = 'rgba(255,255,255,0.25)'; for (let x = 0; x < w; x += 32) ctx.fillRect(x, 0, 12, h); }, { repeat: [6, 3] });
  const wm = std('#ffffff', 0.9, 0, { map: wall });
  box(g, 34, 16, 1, wm, X, 8, -14); box(g, 1, 16, 28, wm, X - 17, 8, 0); box(g, 1, 16, 28, wm, X + 17, 8, 0);
  // window with night sky + moon
  const win = new THREE.Mesh(new THREE.PlaneGeometry(7, 5), new THREE.MeshBasicMaterial({ color: '#1b2550' })); win.position.set(X + 9, 9, -13.45); g.add(win);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(0.8, 20), new THREE.MeshBasicMaterial({ color: '#fff6cc', toneMapped: false })); moon.position.set(X + 10.8, 10.4, -13.4); g.add(moon);
  box(g, 7.6, 0.4, 0.5, std('#ffffff'), X + 9, 6.4, -13.3);
  // basketball poster-ish hoop on wall + trophy shelf
  const mini = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.06, 8, 20), std('#ff5a1f')); mini.position.set(X - 9, 9, -13.2); mini.rotation.x = Math.PI / 2; g.add(mini);
  box(g, 2.6, 1.6, 0.15, std('#ffffff'), X - 9, 10.2, -13.45);
  box(g, 6, 0.3, 1.2, std('#6b4226'), X - 9, 6.2, -13.3);
  for (let i = 0; i < 3; i++) { const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 0.9, 10), std('#ffcc33', 0.25, 0.9)); tr.position.set(X - 11 + i * 2, 6.8, -13.2); g.add(tr); }
  // table with cake, bowl, single chair for the boy
  box(g, 8, 0.35, 4, std('#ffffff', 0.5), X, 2.8, -4); box(g, 7.6, 2.7, 3.6, std('#ff4d6d', 0.7), X, 1.35, -4);
  const rcake = cake(g, X - 1.8, 2.97, -4.2, 1);
  const bowl = goldfishBowl(g, X + 1.9, 2.97, -4.3);
  // garland of flags + balloons
  stringFlags(g, [X - 16, 14, -13.4], [X + 16, 14, -13.4]);
  const fx = [balloons(g, X - 13, 6, -10, 6, 21), balloons(g, X + 13, 6, -10, 6, 22)];
  const lamp = new THREE.PointLight('#ffe0b0', 140, 40, 1.3); lamp.position.set(X, 13, 2); g.add(lamp);
  const deflated = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), std('#8338ec', 0.4)); deflated.scale.set(1.3, 0.35, 1); deflated.position.set(X + 4, 0.15, 1); g.add(deflated);
  return { group: g, X, cake: rcake, bowl, update(t) { for (const f of fx) f(t); rcake.userData.update(t); } };
}
