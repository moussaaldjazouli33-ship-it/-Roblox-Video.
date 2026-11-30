// "Dans cette ville, il est interdit de faire HUSS" — synced to the provided 71.68 s voiceover
// (rendered with --timescale 1.19467 so the final video is exactly 60 s with the matching sped-up voice). No text anywhere.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { npcSpec } from '../character.js';
import { rng, canvasTex, clamp, smooth, easeInOut, easeOut, easeIn, lerp, noise1 } from '../util.js';

const std = (c, r = 0.8, m = 0, e = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...e });
const rb = (p, w, h, d, r, mat, x, y, z) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
const bx = (p, w, h, d, mat, x, y, z, sh = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = sh; m.receiveShadow = true; p.add(m); return m; };
const ramp = (lt, a, b) => smooth((lt - a) / (b - a));
const FWD = Math.PI;
function place(ch, x, y, z, ry = 0) { ch.root.visible = true; ch.root.position.set(x, y, z); ch.root.rotation.set(0, ry, 0); ch.root.scale.setScalar((ch.userData && ch.userData.s) || 1); }
function faceTo(ch, x, z) { const p = ch.root.position; ch.root.rotation.y = Math.atan2(-(x - p.x), -(z - p.z)); }

const T = 16000, G = 17000, B = 18000, A = 19000, W = 20000, S = 21000;
let sets = {}, C = {}, monster, world0;

// prohibition symbol: red circle-slash over a shouting mouth (no letters)
const banTex = () => canvasTex(THREE, 256, 256, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd43b'; c.beginPath(); c.ellipse(128, 128, 62, 48, 0, 0, 7); c.fill(); c.fillStyle = '#8a1c1c'; c.beginPath(); c.ellipse(128, 132, 34, 22, 0, 0, 7); c.fill(); c.strokeStyle = '#e8233a'; c.lineWidth = 22; c.beginPath(); c.arc(128, 128, 98, 0, 7); c.stroke(); c.beginPath(); c.moveTo(60, 60); c.lineTo(196, 196); c.stroke(); });

function lightsOf(g) { const L = []; g.traverse((o) => { if (o.isLight) { L.push([o, o.intensity]); } }); return L; }

function buildTown(scene) {
  const g = new THREE.Group(); scene.add(g);
  const road = bx(g, 16, 0.1, 300, std('#4a4f5c', 0.9), T, 0, -100, false);
  for (let z = 20; z > -240; z -= 8) bx(g, 0.35, 0.02, 3.5, std('#ffffff', 0.6), T, 0.07, z, false);
  for (const s of [-1, 1]) { bx(g, 6, 0.4, 300, std('#e8e2dc', 0.8), T + s * 11, 0.2, -100, false); bx(g, 0.4, 0.45, 300, std('#ffffff', 0.6), T + s * 8.2, 0.22, -100, false); }
  // crosswalk on brick red
  bx(g, 16, 0.06, 7, std('#b6473a', 0.9), T, 0.06, 4, false); for (let i = -3; i <= 3; i++) bx(g, 1.4, 0.04, 6.4, std('#fafafa', 0.6), T + i * 2.2, 0.1, 4, false);
  const cols = ['#ffd43b', '#ff8fab', '#74c0fc', '#b197fc', '#ffa94d', '#63e6be', '#f783ac', '#ff6b6b', '#ffe066', '#4dabf7'];
  const winTex = canvasTex(THREE, 128, 128, (c) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#a9d8ff'; c.fillRect(30, 28, 68, 74); c.fillStyle = '#ffffff'; c.fillRect(62, 28, 4, 74); c.fillRect(30, 62, 68, 4); c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(26, 100, 76, 6); });
  const r = rng(3);
  for (const s of [-1, 1]) for (let z = 10; z > -230; z -= 12) {
    const h = 12 + Math.floor(r() * 4) * 4, col = cols[Math.floor(r() * cols.length)];
    const tex = winTex.clone(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, h / 5); tex.needsUpdate = true;
    const face = std('#ffffff', 0.8, 0, { map: tex, color: col }); const side = std(col, 0.85);
    const mats = s < 0 ? [face, side, side, side, side, side] : [side, face, side, side, side, side];
    const b = new THREE.Mesh(new THREE.BoxGeometry(8, h, 11.6), mats); b.position.set(T + s * 18, h / 2, z); b.castShadow = true; b.receiveShadow = true; g.add(b);
    const roofC = new THREE.Mesh(new THREE.ConeGeometry(6, 4, 4), std(['#e8590c', '#c92a2a', '#2b8a3e', '#5f3dc4'][Math.floor(r() * 4)], 0.7)); roofC.rotation.y = Math.PI / 4; roofC.position.set(T + s * 18, h + 2, z); g.add(roofC);
    const aw = bx(g, 2, 0.2, 7, std(['#ff6b6b', '#4dabf7', '#51cf66'][Math.floor(r() * 3)], 0.6), T + s * 13.2, 4.2, z); aw.rotation.z = s * 0.35;
  }
  // round trees + lamp posts
  for (const s of [-1, 1]) for (let z = 14; z > -230; z -= 14) {
    bx(g, 0.5, 4, 0.5, std('#6b4226'), T + s * 9.8, 2.2, z); const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(2.3, 1), std('#51cf66', 0.9)); cr.position.set(T + s * 9.8, 5.6, z); cr.castShadow = true; g.add(cr);
    const pole = bx(g, 0.3, 7.5, 0.3, std('#2b3a67', 0.4, 0.5), T + s * 9.2, 4.0, z - 7); const globe = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff8e0', emissiveIntensity: 0.5 })); globe.position.set(T + s * 9.2, 8.0, z - 7); g.add(globe);
  }
  // banners across the street with the prohibition symbol
  const bt = banTex();
  for (const z of [-6, -70]) { for (const s of [-1, 1]) bx(g, 0.4, 12, 0.4, std('#c2255c', 0.5), T + s * 9, 6, z); bx(g, 18.4, 3.2, 0.3, std('#ffffff', 0.6), T, 11, z); bx(g, 18.4, 0.5, 0.35, std('#e8233a'), T, 12.75, z); bx(g, 18.4, 0.5, 0.35, std('#e8233a'), T, 9.25, z); for (const ox of [-5.5, 0, 5.5]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), new THREE.MeshStandardMaterial({ map: bt })); p.position.set(T + ox, 11, z + 0.17); g.add(p); } }
  // hills
  for (const [hx, sx] of [[-60, 90], [50, 110]]) { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), std('#69db7c', 1)); h.scale.set(sx, 40, 40); h.position.set(T + hx, -8, -290); g.add(h); }
  const lostShoe = rb(g, 0.7, 0.5, 1.3, 0.15, std('#f8f9fa'), T + 1, 0.35, 3); lostShoe.visible = false;
  return { group: g, lights: lightsOf(g), lostShoe };
}
function buildGym(scene) {
  const g = new THREE.Group(); scene.add(g);
  const brick = canvasTex(THREE, 256, 256, (c, w, h) => { c.fillStyle = '#e8e2dc'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < w; x += 32) { c.fillStyle = ['#c0392b', '#b5372a', '#cc4434'][(x + y) % 3]; c.fillRect(x + 2, y + 2, 28, 12); } }, { repeat: [5, 3] });
  const wood = canvasTex(THREE, 256, 256, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = ['#d9a066', '#cf9658', '#e0aa70'][i % 3]; c.fillRect(0, i * 32, w, 32); c.fillStyle = 'rgba(90,50,20,0.35)'; c.fillRect(0, i * 32, w, 2); } }, { repeat: [5, 5] });
  bx(g, 40, 0.4, 30, std('#ffffff', 0.7, 0, { map: wood }), G, -0.2, 0, false);
  bx(g, 40, 16, 1, std('#ffffff', 0.9, 0, { map: brick }), G, 8, -12); bx(g, 1, 16, 30, std('#ffffff', 0.9, 0, { map: brick }), G - 20, 8, 0); bx(g, 1, 16, 30, std('#ffffff', 0.9, 0, { map: brick }), G + 20, 8, 0);
  bx(g, 40, 0.6, 30, std('#3a3d44', 0.8), G, 16.3, 0, false); for (let x = -16; x <= 16; x += 8) bx(g, 0.8, 0.8, 30, std('#2a2c31', 0.6), G + x, 15.6, 0, false);
  // red steel frame + sign with a gold dumbbell icon (no letters)
  const red = std('#e03131', 0.5, 0.3); for (const sx of [-9, 9]) bx(g, 0.8, 12, 0.8, red, G + sx, 6, -11); bx(g, 18.8, 0.8, 0.8, red, G, 12, -11);
  bx(g, 14, 2.4, 0.3, std('#1b1d22', 0.6), G, 10.4, -11.3); const gold = std('#fcc419', 0.3, 0.8); bx(g, 5, 0.35, 0.2, gold, G, 10.4, -11.1); for (const s of [-1, 1]) { bx(g, 0.5, 1.6, 0.2, gold, G + s * 2.3, 10.4, -11.1); bx(g, 0.4, 1.1, 0.2, gold, G + s * 3.0, 10.4, -11.1); }
  // ceiling lamps
  for (const lx of [-8, 8]) { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 2.2, 1.2, 20, 1, true), std('#2a2c31', 0.5, 0.5, { side: THREE.DoubleSide })); sh.position.set(G + lx, 13.6, 0); g.add(sh); const d = new THREE.Mesh(new THREE.CircleGeometry(2.0, 24), new THREE.MeshBasicMaterial({ color: '#fffbe8', toneMapped: false })); d.rotation.x = Math.PI / 2; d.position.set(G + lx, 13.0, 0); g.add(d); const pl = new THREE.PointLight('#fff1d6', 160, 40, 1.3); pl.position.set(G + lx, 12.5, 0); g.add(pl); }
  // racks, bench, platform
  for (let i = 0; i < 6; i++) { const db = new THREE.Group(); db.position.set(G - 16 + i * 1.3, 1.6 + (i % 2) * 1.0, -9.5); g.add(db); bx(db, 0.15, 0.15, 1.0, std('#888', 0.3, 0.8), 0, 0, 0); for (const s of [-1, 1]) rb(db, 0.6, 0.6, 0.3, 0.1, std('#222'), 0, 0, s * 0.5); }
  bx(g, 9, 0.5, 6, std('#a0703c', 0.7), G, 0.25, -3, false);
  const bar = new THREE.Group(); g.add(bar); bx(bar, 9, 0.22, 0.22, std('#cfd4da', 0.2, 0.9), 0, 0, 0); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(1.4 - k * 0.15, 1.4 - k * 0.15, 0.35, 24), std('#1b1d22', 0.5)); pl.rotation.z = Math.PI / 2; pl.position.x = s * (3.6 + k * 0.4); bar.add(pl); }
  bar.traverse((o) => (o.castShadow = true));
  return { group: g, lights: lightsOf(g), bar };
}
function buildBurger(scene) {
  const g = new THREE.Group(); scene.add(g);
  bx(g, 40, 0.4, 30, std('#f1f3f5', 0.6), B, -0.2, 0, false); bx(g, 40, 16, 1, std('#fff9db', 0.9), B, 8, -12); bx(g, 1, 16, 30, std('#fff9db', 0.9), B - 20, 8, 0); bx(g, 1, 16, 30, std('#fff9db', 0.9), B + 20, 8, 0);
  bx(g, 40, 0.5, 30, std('#ffffff', 0.9), B, 16.2, 0, false);
  // yellow banner with a burger icon only
  bx(g, 30, 3.4, 0.3, std('#ffd43b', 0.6), B, 11.5, -11.3); const icon = new THREE.Group(); icon.position.set(B, 11.5, -11.05); g.add(icon); for (const [y, c, w] of [[0.9, '#e8590c', 2.4], [0.3, '#2f9e44', 2.6], [-0.1, '#7a3e1d', 2.5], [-0.6, '#e8590c', 2.4]]) bx(icon, w, 0.45, 0.15, std(c), 0, y, 0);
  // red/white striped counter (front)
  const stripe = canvasTex(THREE, 256, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#e03131'; c.fillRect(i * 32, 0, 32, 64); } }, { repeat: [3, 1] });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(20, 3, 3), [std('#e03131'), std('#e03131'), std('#ffffff', 0.4), std('#e03131'), std('#ffffff', 0.7, 0, { map: stripe }), std('#e03131')]); counter.position.set(B, 1.5, 2); counter.castShadow = true; g.add(counter);
  // giant burger on the counter
  const burger = new THREE.Group(); burger.position.set(B, 3.0, 1.6); g.add(burger);
  const layer = (rT, rB, h, y, c) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rT, rB, h, 32), std(c, 0.7)); m.position.y = y; m.castShadow = true; burger.add(m); return m; };
  layer(2.4, 2.3, 0.7, 0.35, '#d98c3a'); layer(2.6, 2.6, 0.7, 1.05, '#6b3a1e'); layer(2.8, 2.8, 0.18, 1.5, '#ffd43b'); layer(2.9, 2.9, 0.22, 1.7, '#51cf66'); layer(2.5, 2.5, 0.3, 1.95, '#e03131'); layer(2.6, 2.6, 0.7, 2.45, '#6b3a1e');
  const top = new THREE.Mesh(new THREE.SphereGeometry(2.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), std('#e09a4a', 0.6)); top.position.y = 2.8; top.scale.y = 0.7; burger.add(top);
  for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), std('#fff3bf')); const a = i * 2.4, d = 0.4 + (i % 4) * 0.45; s.position.set(Math.cos(a) * d, 2.8 + Math.sqrt(Math.max(0, 6.25 - d * d)) * 0.7, Math.sin(a) * d); burger.add(s); }
  const lamp = new THREE.PointLight('#ffffff', 180, 50, 1.2); lamp.position.set(B, 13, 4); g.add(lamp);
  return { group: g, lights: lightsOf(g), burger };
}
function buildArena(scene) {
  const g = new THREE.Group(); scene.add(g);
  bx(g, 50, 0.4, 40, std('#15121f', 0.5, 0.3), A, -0.2, 0, false); bx(g, 50, 20, 1, std('#1c1830', 0.7), A, 10, -14);
  bx(g, 16, 1.2, 8, std('#2b2540', 0.5, 0.4), A, 0.6, -6); const edge = bx(g, 16.2, 0.15, 0.15, new THREE.MeshBasicMaterial({ color: '#22d3ee', toneMapped: false }), A, 1.25, -2, false);
  const screenTex = canvasTex(THREE, 256, 144, (c) => { const gr = c.createLinearGradient(0, 0, 256, 144); gr.addColorStop(0, '#7c3aed'); gr.addColorStop(1, '#06b6d4'); c.fillStyle = gr; c.fillRect(0, 0, 256, 144); c.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 6; i++) c.fillRect(20 + i * 38, 90 - (i % 3) * 18, 22, 22); });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(22, 12.4), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false })); scr.position.set(A, 11, -13.4); g.add(scr);
  bx(g, 5, 0.3, 2.4, std('#111'), A, 3.4, -6.5); bx(g, 0.3, 2.2, 0.3, std('#333'), A, 2.3, -6.5); const mon = bx(g, 3.6, 2.2, 0.2, std('#111'), A, 4.9, -7.4); const ms = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.9), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false })); ms.position.set(A, 4.9, -7.28); g.add(ms);
  const chair = new THREE.Group(); chair.position.set(A, 1.2, -3.5); g.add(chair); rb(chair, 2.6, 0.5, 2.4, 0.1, std('#e03131', 0.5), 0, 1.0, 0); rb(chair, 2.6, 3.2, 0.5, 0.15, std('#e03131', 0.5), 0, 2.7, 1.1); bx(chair, 0.3, 1.0, 0.3, std('#222'), 0, 0.4, 0);
  for (const [lx, c] of [[-14, '#a855f7'], [14, '#22d3ee'], [0, '#f472b6']]) { const sp = new THREE.SpotLight(c, 600, 60, 0.4, 0.6, 1.2); sp.position.set(A + lx, 18, 6); sp.target.position.set(A, 0, -5); g.add(sp); g.add(sp.target); }
  const fillA = new THREE.PointLight('#8b5cf6', 80, 40, 1.3); fillA.position.set(A, 8, 4); g.add(fillA);
  return { group: g, lights: lightsOf(g), chair, scr };
}
function buildWorkshop(scene) {
  const g = new THREE.Group(); scene.add(g);
  const plank = canvasTex(THREE, 256, 256, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = ['#8a5a36', '#7d5030', '#94643e'][i % 3]; c.fillRect(i * 32, 0, 32, h); c.fillStyle = 'rgba(40,20,10,0.4)'; c.fillRect(i * 32, 0, 2, h); } }, { repeat: [5, 2] });
  const wm = std('#ffffff', 0.9, 0, { map: plank });
  bx(g, 36, 0.4, 28, std('#5a4636', 0.9), W, -0.2, 0, false); bx(g, 36, 16, 1, wm, W, 8, -12); bx(g, 1, 16, 28, wm, W - 18, 8, 0); bx(g, 1, 16, 28, wm, W + 18, 8, 0); bx(g, 36, 0.5, 28, std('#3d2f25', 0.9), W, 16.2, 0, false);
  // blueprint sheets (lines only), workbench, gadgets, window at night
  for (const [px, py] of [[-12, 10], [-6.5, 11], [6, 10.5]]) { const bp = canvasTex(THREE, 128, 96, (c) => { c.fillStyle = '#1c5bb8'; c.fillRect(0, 0, 128, 96); c.strokeStyle = '#d0e6ff'; c.lineWidth = 2; c.strokeRect(10, 10, 108, 76); c.beginPath(); c.arc(64, 48, 22, 0, 7); c.stroke(); c.beginPath(); c.moveTo(20, 80); c.lineTo(108, 20); c.stroke(); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshStandardMaterial({ map: bp })); m.position.set(W + px, py, -11.45); g.add(m); }
  rb(g, 14, 0.5, 4, 0.08, std('#a0703c', 0.6), W - 2, 3.4, -9); for (const lx of [-8.5, 4.5]) bx(g, 0.5, 3.2, 3.6, std('#7a5230'), W + lx, 1.6, -9);
  const gizmo = new THREE.Group(); gizmo.position.set(W - 5, 4.1, -9); g.add(gizmo); rb(gizmo, 1.6, 1.2, 1.2, 0.2, std('#adb5bd', 0.3, 0.8), 0, 0.3, 0); const coil = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.12, 8, 20), std('#e8590c', 0.4, 0.6)); coil.position.set(0, 1.3, 0); gizmo.add(coil);
  const radio = new THREE.Group(); radio.position.set(W + 2, 3.65, -9); g.add(radio); rb(radio, 3.2, 2.0, 1.4, 0.2, std('#8a4b2a', 0.6), 0, 1.0, 0); const grill = new THREE.Mesh(new THREE.CircleGeometry(0.6, 20), std('#3a2a1e', 0.9)); grill.position.set(-0.7, 1.0, 0.71); radio.add(grill);
  const dial = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.5), new THREE.MeshBasicMaterial({ color: '#2a1a08', toneMapped: false })); dial.position.set(0.7, 1.2, 0.71); radio.add(dial); const radioLight = new THREE.PointLight('#ffb347', 0, 14, 1.3); radioLight.position.set(0.7, 1.2, 1.4); radio.add(radioLight);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshBasicMaterial({ color: '#16204a' })); win.position.set(W + 11, 9, -11.45); g.add(win); const moon = new THREE.Mesh(new THREE.CircleGeometry(0.6, 20), new THREE.MeshBasicMaterial({ color: '#fff6cc', toneMapped: false })); moon.position.set(W + 12.5, 10.3, -11.4); g.add(moon);
  const bulb = new THREE.PointLight('#ffcf8a', 110, 34, 1.4); bulb.position.set(W, 12, -2); g.add(bulb); const bm = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff1c0', toneMapped: false })); bm.position.set(W, 12.6, -2); g.add(bm);
  const goggles = new THREE.Group(); for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 8, 16), std('#5a3a1e')); l.position.x = s * 0.35; goggles.add(l); const gl = new THREE.Mesh(new THREE.CircleGeometry(0.25, 16), std('#74c0fc', 0.1, 0.5)); gl.position.set(s * 0.35, 0, 0.01); goggles.add(gl); } goggles.position.set(W + 1, 0.15, -2); goggles.rotation.x = -Math.PI / 2; g.add(goggles);
  return { group: g, lights: lightsOf(g), radio, dial, radioLight, goggles, bulbMesh: bm };
}
function buildBasement(scene) {
  const g = new THREE.Group(); scene.add(g);
  const conc = canvasTex(THREE, 256, 256, (c, w, h) => { const r = rng(5); c.fillStyle = '#6b6764'; c.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { const v = (r() - 0.5) * 0.3; c.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; c.fillRect(r() * w, r() * h, 2, 2); } }, { repeat: [4, 2] });
  const cm = std('#ffffff', 0.95, 0, { map: conc });
  bx(g, 32, 0.4, 26, cm, S, -0.2, 0, false); bx(g, 32, 14, 1, cm, S, 7, -11); bx(g, 1, 14, 26, cm, S - 16, 7, 0); bx(g, 1, 14, 26, cm, S + 16, 7, 0); bx(g, 32, 0.5, 26, std('#3a3836'), S, 14.2, 0, false);
  // stairs coming down from the left
  for (let i = 0; i < 7; i++) bx(g, 4, 0.5, 1.6, std('#8a6a4a', 0.8), S - 12, 0.25 + i * 1.6, 8 - i * 1.6);
  // mysterious glowing barbell on a pedestal
  const pedestal = rb(g, 4, 1.4, 3, 0.15, std('#2a2a33', 0.4, 0.6), S, 0.7, -6);
  const myst = new THREE.Group(); g.add(myst); const glowMat = new THREE.MeshStandardMaterial({ color: '#b197fc', emissive: '#7048e8', emissiveIntensity: 2.2, roughness: 0.3 });
  const mbar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 6, 12), std('#dee2e6', 0.2, 0.9)); mbar.rotation.z = Math.PI / 2; myst.add(mbar);
  for (const s of [-1, 1]) { const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 1), glowMat); orb.position.x = s * 2.6; myst.add(orb); }
  const mlight = new THREE.PointLight('#9775fa', 140, 22, 1.4); myst.add(mlight);
  const bulb = new THREE.PointLight('#ffd8a8', 90, 30, 1.5); bulb.position.set(S, 11.5, -1); g.add(bulb); const bm = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff1c0', toneMapped: false })); bm.position.set(S, 12, -1); g.add(bm); bx(g, 0.05, 2, 0.05, std('#222'), S, 13.1, -1, false);
  for (let i = 0; i < 5; i++) rb(g, 2.2, 2.2, 2.2, 0.1, std(['#a0703c', '#8a5a36'][i % 2], 0.8), S + 9 + (i % 2) * 2.4, 1.1 + Math.floor(i / 2) * 2.2, -8);
  return { group: g, lights: lightsOf(g), myst, bulbMesh: bm, mlight };
}
function buildLair(scene) { // "il les collectionne": glass capsules in a dark lair
  const g = new THREE.Group(); scene.add(g); const L = 22000;
  bx(g, 40, 0.4, 30, std('#14101c', 0.6, 0.3), L, -0.2, 0, false);
  const caps = [];
  for (let i = 0; i < 5; i++) { const x = L - 12 + i * 6; const base = rb(g, 3.4, 0.8, 3.4, 0.15, std('#2b2540', 0.4, 0.6), x, 0.4, -4); const glass = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 7, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#b2f2ff', transparent: true, opacity: 0.2, roughness: 0.05, emissive: '#0b7285', emissiveIntensity: 0.4, side: THREE.DoubleSide, depthWrite: false })); glass.position.set(x, 4.3, -4); g.add(glass); rb(g, 3.4, 0.6, 3.4, 0.15, std('#2b2540', 0.4, 0.6), x, 8.1, -4); const l = new THREE.PointLight('#66d9e8', 50, 10, 1.6); l.position.set(x, 4, -2); g.add(l); caps.push(x); }
  const fog = new THREE.PointLight('#7048e8', 60, 40, 1.3); fog.position.set(L, 10, 6); g.add(fog);
  return { group: g, lights: lightsOf(g), caps, X: L };
}
function buildMonster(scene) {
  const g = new THREE.Group(); scene.add(g);
  const dark = new THREE.MeshStandardMaterial({ color: '#0b0910', roughness: 1, emissive: '#1a0b2e', emissiveIntensity: 0.6, transparent: true, opacity: 1 });
  rb(g, 4.6, 7.5, 3, 0.8, dark, 0, 7, 0); const head = rb(g, 4.2, 3.6, 3.2, 0.8, dark, 0, 12.4, 0.2);
  for (const s of [-1, 1]) { const horn = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.4, 6), dark); horn.position.set(s * 1.6, 14.6, 0); horn.rotation.z = -s * 0.4; g.add(horn); }
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#fff3a0', toneMapped: false });
  const eyes = []; for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), eyeMat); e.scale.set(1.3, 0.8, 0.5); e.position.set(s * 1.0, 12.7, 1.75); g.add(e); eyes.push(e); }
  const eyeLight = new THREE.PointLight('#ffe066', 60, 16, 1.5); eyeLight.position.set(0, 12.6, 3); g.add(eyeLight);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.35, 0.1), new THREE.MeshBasicMaterial({ color: '#ff6b6b', toneMapped: false })); mouth.position.set(0, 11.2, 1.82); g.add(mouth);
  const arms = []; for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * 2.6, 9.8, 0); g.add(piv); rb(piv, 1.2, 7, 1.2, 0.4, dark, 0, -3.5, 0); for (let k = -1; k <= 1; k++) { const cl = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.0, 6), eyeMat); cl.position.set(k * 0.35, -7.4, 0.2); cl.rotation.x = Math.PI; piv.add(cl); } arms.push(piv); }
  // smoky trail
  const puffs = []; for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), new THREE.MeshStandardMaterial({ color: '#120d1c', transparent: true, opacity: 0.5, depthWrite: false })); g.add(p); puffs.push([p, i]); }
  g.userData = { eyes, eyeMat, arms, puffs, dark, eyeLight, mouth };
  g.visible = false; return g;
}

const SPECS = {
  boy: { skin: '#e9b98d', shirt: '#f76707', shirtAccent: '#f76707', pants: '#1c2b5a', shoes: '#f8f9fa', hair: '#1b1b1f', hood: false, face: 'neutral', seed: 41 },
  bro: { skin: '#e9b98d', shirt: '#1c7ed6', shirtAccent: '#1c7ed6', pants: '#343a40', shoes: '#f8f9fa', hair: '#1b1b1f', hood: false, face: 'smile', seed: 42 },
  muscle: { skin: '#e0a060', shirt: '#e03131', shirtAccent: '#e03131', pants: '#212529', shoes: '#f1f3f5', hair: null, hood: false, face: 'determined', seed: 43 },
  eater: { skin: '#f3d2b3', shirt: '#fcc419', shirtAccent: '#fcc419', pants: '#495057', shoes: '#222', hair: null, hood: false, face: 'determined', seed: 44 },
  gamer: { skin: '#c68b5e', shirt: '#7048e8', shirtAccent: '#7048e8', pants: '#212529', shoes: '#f8f9fa', hair: '#2b1a10', hood: true, face: 'determined', seed: 45 },
  dad: { skin: '#e9b98d', shirt: '#f8f9fa', shirtAccent: '#dee2e6', pants: '#495057', shoes: '#3b2a1e', hair: '#6b4c3b', hood: false, face: 'smile', seed: 46 },
  shouter: { skin: '#f1c9a5', shirt: '#20c997', shirtAccent: '#20c997', pants: '#1864ab', shoes: '#fff', hair: '#e2b84a', hood: false, face: 'cheer', seed: 47 },
};

export default {
  duration: 71.68,
  setup({ scene, makeCharacter, world }) {
    world0 = world; world.group.visible = false;
    sets.town = buildTown(scene); sets.gym = buildGym(scene); sets.burger = buildBurger(scene); sets.arena = buildArena(scene); sets.work = buildWorkshop(scene); sets.base = buildBasement(scene); sets.lair = buildLair(scene);
    monster = buildMonster(scene);
    for (const k in SPECS) { C[k] = makeCharacter(scene, SPECS[k]); C[k].userData = {}; }
    C.bro.userData.s = 0.72;
    // narrator: white tee under an open orange jacket (as in the reference)
    rb(C.boy.torso, 0.9, 1.95, 0.08, 0.04, std('#f8f9fa'), 0, 1.0, 0.52);
    // bodybuilder: huge shoulders, bare arms, headband
    C.muscle.torso.scale.set(1.35, 1.05, 1.25); for (const a of [C.muscle.armL, C.muscle.armR]) { a.pivot.scale.set(1.35, 1.0, 1.35); a.pivot.traverse((o) => { if (o.isMesh) o.material = std(SPECS.muscle.skin, 0.7); }); a.pivot.position.x *= 1.25; }
    rb(C.muscle.neck, 1.32, 0.25, 1.28, 0.08, std('#f8f9fa'), 0, 1.05, 0);
    // eater: red-white V on the yellow shirt; gamer: headset; dad: goggles on forehead
    const v = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.0, 3), std('#ffffff')); v.rotation.set(Math.PI / 2, 0, Math.PI); v.scale.z = 0.05; v.position.set(0, 1.55, 0.53); C.eater.torso.add(v);
    const hs = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.09, 8, 20, Math.PI), std('#111')); hs.position.set(0, 0.7, 0); C.gamer.neck.add(hs); for (const s of [-1, 1]) rb(C.gamer.neck, 0.25, 0.55, 0.55, 0.1, std('#e03131'), s * 0.7, 0.6, 0);
    const dg = sets.work.goggles.clone(true); dg.rotation.set(0, 0, 0); dg.position.set(0, 1.05, 0.62); C.dad.neck.add(dg); C.dad.userData.gog = dg;
    C.folk = []; for (let i = 0; i < 10; i++) C.folk.push(makeCharacter(scene, npcSpec(150 + i)));
    // tape crosses over the mouths (after the ban)
    C.tapes = C.folk.map((f) => { const t = new THREE.Group(); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.04), std('#adb5bd')); b.rotation.z = s * 0.5; t.add(b); } t.position.set(0, 0.25, 0.63); f.neck.add(t); return t; });
    // a handheld flashlight for the narrator
    C.flash = new THREE.SpotLight('#fff4d6', 0, 30, 0.35, 0.5, 1.2); C.boy.armR.knee.add(C.flash); C.flash.position.set(0, -0.9, 0.3); C.boy.armR.knee.add(C.flash.target); C.flash.target.position.set(0, -6, 8);
    Object.assign(world.moods, {
      townDay: { top: '#4dabf7', mid: '#a5d8ff', hor: '#e7f5ff', fog: '#e7f5ff', fogNear: 80, fogFar: 280, sun: '#fff4e0', sunI: 3.0, hemiSky: '#e7f5ff', hemiGround: '#b5a99a', hemiI: 1.5, lamp: 0, exposure: 1.05 },
      townDark: { top: '#1c1530', mid: '#3b2a5c', hor: '#5f3d7a', fog: '#2a1f40', fogNear: 30, fogFar: 160, sun: '#7c6bd6', sunI: 0.6, hemiSky: '#6a5aa8', hemiGround: '#1a1426', hemiI: 0.6, lamp: 0, exposure: 1.0 },
      inside: { top: '#000', mid: '#000', hor: '#000', fog: '#2a2a33', fogNear: 60, fogFar: 160, sun: '#fff', sunI: 0, hemiSky: '#fff4e6', hemiGround: '#7a5a40', hemiI: 1.1, lamp: 0, exposure: 1.05 },
      night: { top: '#000', mid: '#000', hor: '#000', fog: '#120e1a', fogNear: 30, fogFar: 120, sun: '#fff', sunI: 0, hemiSky: '#8a7ad8', hemiGround: '#1a1426', hemiI: 0.45, lamp: 0, exposure: 1.0 },
    });
    world.sunOffset.set(30, 90, 40);
  },
  update(t, ctx, shot) {
    const { world, renderer } = ctx; world.group.visible = false;
    for (const k in sets) sets[k].group.visible = shot.set === k;
    const m = shot.mood || 'inside'; if (typeof m === 'string') world.applyMood(m, m, 0, renderer); else world.applyMood(m[0], m[1], m[2](t - shot.start), renderer);
    for (const k in SPECS) { C[k].root.visible = false; C[k].setFace(SPECS[k].face); }
    C.folk.forEach((f) => { f.root.visible = false; f.setFace(f.spec.face); }); C.tapes.forEach((tp) => (tp.visible = false));
    C.flash.intensity = 0; monster.visible = false; sets.town.lostShoe.visible = false;
    const st = { dark: 0 };
    shot.act && shot.act(t - shot.start, t, st);
    // lights-out: dim every light of the active set + the world lights; glowing eyes stay visible
    const set = sets[shot.set]; const k = clamp(st.dark);
    if (set) for (const [l, i0] of set.lights) l.intensity = i0 * (1 - k * 0.97) * (st.lightMul ?? 1);
    world.hemi.intensity *= 1 - k * 0.93; world.sun.intensity *= 1 - k * 0.97; if (world.fill) world.fill.intensity = 1.1 * (1 - k * 0.9);
    renderer.toneMappingExposure *= 1 - k * 0.35;
  },
  overlay(t) {
    const o = { black: 0, white: 0, red: 0, old: 0 };
    if (t < 0.12) o.white = 1 - t / 0.12;
    const fl = (a, d, amt) => (t >= a && t < a + d ? (1 - (t - a) / d) * amt : 0);
    o.white = Math.max(o.white, ...[5.62, 6.0, 6.56, 7.03, 18.91, 19.47, 19.99, 20.5, 29.6, 30.2, 30.8, 61.34, 61.94, 62.59].map((a) => fl(a, 0.12, 0.35)));
    if (t > 71.45) o.black = clamp((t - 71.45) / 0.23);
    return o;
  },
  shots: shots(),
};

function showMonster(x, y, z, ry, k = 1, t = 0, reach = 0) {
  monster.visible = k > 0.01; monster.position.set(x, y, z); monster.rotation.set(0, ry, 0); const u = monster.userData;
  u.dark.opacity = k; monster.scale.setScalar(0.8 + 0.2 * k);
  u.arms.forEach((a, i) => { a.rotation.x = -reach * 1.4 + Math.sin(t * 3 + i) * 0.08; a.rotation.z = (i ? -1 : 1) * (0.25 - reach * 0.15); });
  u.eyeMat.color.setRGB(1, 0.95, 0.6 + 0.2 * Math.sin(t * 9)); u.eyes.forEach((e) => e.scale.set(1.3, 0.8 * (Math.sin(t * 1.3) > 0.96 ? 0.1 : 1), 0.5));
  u.puffs.forEach(([p, i]) => { const a = i * 2.4 + t * 0.8; p.position.set(Math.cos(a) * (2.5 + i % 3), 1 + (i % 5) * 1.6 + Math.sin(t * 2 + i) * 0.4, Math.sin(a) * (2 + i % 2)); p.scale.setScalar(0.8 + (i % 3) * 0.4); p.material.opacity = 0.45 * k; });
}
function shush(ch, t) { ch.pose({ t, shush: 1 }); ch.setFace('worried'); }
function shout(ch, t, ph = 0) { ch.setFace('cheer'); ch.pose({ t }); const s = Math.sin(t * 12 + ph); ch.armL.pivot.rotation.set(-2.8 + s * 0.2, 0, -0.4); ch.armR.pivot.rotation.set(-2.8 - s * 0.2, 0, 0.4); ch.neck.rotation.x = -0.35; ch.torso.rotation.x = -0.15; }
function lift(ch, t, k, strain = 0) { ch.pose({ t, crouch: 0.35 * (1 - k) }); const a = -1.4 - 1.6 * k; ch.armL.pivot.rotation.set(a, 0, 0.35); ch.armR.pivot.rotation.set(a, 0, -0.35); ch.armL.knee.rotation.x = -1.4 * (1 - k); ch.armR.knee.rotation.x = -1.4 * (1 - k); ch.root.position.x += Math.sin(t * 40) * 0.03 * strain; }
function scared(ch, t) { ch.setFace('scared'); ch.pose({ t, cower: 0.7 }); }

function shots() {
  const sh = []; const add = (start, end, set, mood, from, to, fov, fovTo, act, more = {}) => sh.push({ start, end, set, mood, from: { pos: from[0], look: from[1] }, to: { pos: to[0], look: to[1] }, fov, fovTo: fovTo ?? fov, act, ...more });
  const barAt = (k, ch, h = 0) => { const bar = sets.gym.bar; const p = ch.root.position; bar.position.set(p.x, lerp(1.4, 8.3, k) + h, p.z + 0.6); bar.rotation.set(0, ch.root.rotation.y, Math.sin(Date.now() * 0) * 0); };
  const folkStreet = (t, n = 8, mode = 'idle') => C.folk.slice(0, n).forEach((f, i) => { const s = i % 2 ? 1 : -1; place(f, T + s * (10.5 + (i % 3) * 0.6), 0.4, -4 - Math.floor(i / 2) * 7, s > 0 ? -Math.PI / 2 + 0.4 : Math.PI / 2 - 0.4); if (mode === 'shush') shush(f, t + i); else if (mode === 'scared') scared(f, t + i); else if (mode === 'tape') { C.tapes[i].visible = true; f.setFace('worried'); f.pose({ t: t + i, walk: 1, phase: t * 6 + i }); } else f.pose({ t: t + i }); });

  // 0.00 "Dans cette ville," — glide down the pastel street under the ban banners
  add(0, 1.4, 'town', 'townDay', [[T + 3, 24, 40], [T, 6, -40]], [[T + 1, 9, 22], [T, 7, -30]], 52, 50, (lt, t) => folkStreet(t), { ease: easeOut });
  // 0.9 "…il est strictement interdit de faire HUSS." — the narrator crossing, banner overhead (like the reference)
  add(1.4, 3.0, 'town', 'townDay', [[T + 1.5, 3.4, 16], [T, 6.5, -20]], [[T + 1, 3.6, 13], [T, 7, -20]], 54, 50, (lt, t) => { folkStreet(t); place(C.boy, T - 1.5, 0, 6 - lt * 2.2); C.boy.setFace('worried'); C.boy.pose({ t, walk: 1, phase: t * 6, headPitch: -0.3 }); });
  // 3.05 "C'est simple…" 4.01 "car chaque fois que quelqu'un crie…" — everyone shushing
  add(3.0, 5.55, 'town', 'townDay', [[T - 3, 5, 2], [T - 10.5, 4.5, -8]], [[T - 4.5, 4.8, -2], [T - 10.5, 4.5, -11]], 46, 46, (lt, t) => { folkStreet(t, 10, 'shush'); place(C.shouter, T - 2, 0, -9, Math.PI / 2 + 0.6); C.shouter.setFace(lt > 1.6 ? 'cheer' : 'smirk'); C.shouter.pose({ t }); });
  // 5.62 / 6.00 / 6.56 / 7.03 "HUSS! HUSS! HUSS! HUSS!" — one cut per shout
  const hussCut = (s, e, cam, look) => add(s, e, 'town', 'townDay', [cam, look], [[cam[0], cam[1] + 0.2, cam[2] - 0.5], look], 42, 38, (lt, t) => { folkStreet(t, 6, 'scared'); place(C.shouter, T - 2, 0, -9, Math.PI / 2 + 0.6); shout(C.shouter, t); }, { impact: { at: s + 0.05, dur: 0.2, amt: 0.15 } });
  hussCut(5.55, 5.95, [T + 3, 5.2, -6], [T - 2, 5, -9]); hussCut(5.95, 6.5, [T - 2.5, 2.2, -4], [T - 2, 6, -9]); hussCut(6.5, 7.0, [T - 7, 5.5, -11], [T - 2, 5, -9]); hussCut(7.0, 7.7, [T + 6, 9, -2], [T - 2, 4, -9]);
  // 7.80 "un monstre terrifiant appelé le Husser…"
  add(7.7, 10.15, 'town', ['townDay', 'townDark', (lt) => ramp(lt, 0, 0.8)], [[T + 6, 2.5, 4], [T - 3, 9, -14]], [[T + 5, 2.0, 2], [T - 3, 11, -14]], 50, 54, (lt, t) => { place(C.shouter, T - 2, 0, -9, Math.PI / 2 + 0.6); C.shouter.setFace('shocked'); C.shouter.pose({ t, lookBack: ramp(lt, 1.0, 1.6) }); showMonster(T - 3, -4 + ramp(lt, 0, 1.4) * 4, -15, 0.2, ramp(lt, 0, 1.0), t); folkStreet(t, 6, 'scared'); }, { impact: { at: 8.3, dur: 0.6, amt: 0.25 } });
  // 10.20 "…apparaît et l'emporte."
  add(10.15, 12.0, 'town', 'townDark', [[T + 8, 7, 0], [T - 2, 7, -11]], [[T + 9, 8, 2], [T - 3, 9, -13]], 50, 50, (lt, t) => { const k = ramp(lt, 0.2, 0.8), gone = ramp(lt, 1.1, 1.6); showMonster(T - 3, 0, -14 - gone * 6, 0.2, 1 - gone, t, k); place(C.shouter, T - 2, k * 6, -9 - k * 3, Math.PI / 2 + 0.6); C.shouter.setFace('scared'); C.shouter.pose({ t, swim: k }); C.shouter.root.visible = gone < 0.5; });
  // 12.02 "Personne ne sait où il les emmène."
  add(12.0, 14.0, 'town', ['townDark', 'townDay', (lt) => ramp(lt, 0, 1.2)], [[T + 2, 1.4, 9], [T + 1, 0.5, 3]], [[T + 1.5, 3, 12], [T + 1, 1.5, 0]], 44, 48, (lt, t) => { sets.town.lostShoe.visible = true; folkStreet(t, 8, 'scared'); });
  // 14.13 "Il y a cinq jours," — 15.12 "notre culturiste le plus puissant soulevait une énorme charge. Il a crié…"
  add(14.0, 15.1, 'gym', 'inside', [[G + 7, 9, 12], [G, 8, -11]], [[G + 3, 8, 6], [G, 9, -11]], 50, 46, (lt, t) => { place(C.muscle, G, 0.5, -3, 0); lift(C.muscle, t, 0); barAt(0, C.muscle); C.folk.slice(0, 2).forEach((f, i) => { place(f, G + (i ? 7 : -7), 0, -1, i ? -0.9 : 0.9); f.pose({ t }); }); });
  add(15.1, 18.85, 'gym', 'inside', [[G + 1.5, 2.2, 6.5], [G, 7, -3]], [[G + 0.6, 2.6, 5.0], [G, 7.5, -3]], 50, 46, (lt, t) => { const k = easeInOut(clamp((lt - 0.3) / 2.6)); place(C.muscle, G, 0.5, -3, FWD); lift(C.muscle, t, k, 1); C.muscle.setFace(lt > 2.8 ? 'determined' : 'scared'); barAt(k, C.muscle, 0.5); C.folk.slice(0, 2).forEach((f, i) => { place(f, G + (i ? 6 : -6), 0, -1, i ? -0.9 + FWD : 0.9 + FWD); f.setFace('shocked'); f.pose({ t }); }); });
  // 18.91 / 19.47 / 19.99 / 20.50 HUSS ×4
  const gymCut = (s, e, cam, look) => add(s, e, 'gym', 'inside', [cam, look], [[cam[0], cam[1] + 0.2, cam[2] + 0.3], look], 44, 40, (lt, t) => { place(C.muscle, G, 0.5, -3, FWD); lift(C.muscle, t, 1); C.muscle.setFace('cheer'); C.muscle.neck.rotation.x = -0.3; barAt(1, C.muscle, 0.5); }, { impact: { at: s + 0.03, dur: 0.2, amt: 0.15 } });
  gymCut(18.85, 19.4, [G + 0.8, 7.5, 3.5], [G, 7.4, -3]); gymCut(19.4, 19.95, [G - 4, 3, 4], [G, 7, -3]); gymCut(19.95, 20.45, [G + 5, 9, 6], [G, 6, -3]); gymCut(20.45, 21.3, [G, 4.5, 9], [G, 6.5, -3]);
  // 21.37 "Les lumières se sont éteintes." — the Husser's eyes appear behind him
  add(21.3, 22.9, 'gym', 'inside', [[G, 4.5, 9], [G, 7, -3]], [[G + 1, 4.8, 8], [G, 8, -3]], 48, 48, (lt, t, st) => { st.dark = ramp(lt, 0, 0.3) * (Math.sin(t * 50) > -0.6 || lt > 0.4 ? 1 : 0.3); place(C.muscle, G, 0.5, -3, FWD); lift(C.muscle, t, 1); C.muscle.setFace('shocked'); barAt(1, C.muscle, 0.5); showMonster(G, 0, -8.5, 0, ramp(lt, 0.5, 1.2), t, ramp(lt, 1.0, 1.5)); });
  // 22.97 "Quand elles se sont rallumées," 24.28 "il avait disparu."
  add(22.9, 25.4, 'gym', 'inside', [[G, 5, 9], [G, 3.5, -2]], [[G + 0.5, 4.6, 7.5], [G, 3, -2]], 54, 50, (lt, t, st) => { st.dark = 1 - ramp(lt, 0, 0.3); const bar = sets.gym.bar; bar.position.set(G, 1.4, -2.4); bar.rotation.set(0, 0, 0.05); C.folk.slice(0, 2).forEach((f, i) => { place(f, G + (i ? 2.6 : -2.6), 0, 1.5, FWD + (i ? -0.5 : 0.5)); f.setFace('shocked'); f.pose({ t }); f.armL.pivot.rotation.set(-2.2, 0, 0.6); f.armR.pivot.rotation.set(-2.2, 0, -0.6); f.armL.knee.rotation.x = -2.2; f.armR.knee.rotation.x = -2.2; }); });
  // 25.46 "Ensuite," 26.04 "notre plus grand mangeur a tenté de finir un burger géant."
  add(25.4, 28.75, 'burger', 'inside', [[B + 3, 6.5, 16], [B - 1.5, 4, 0.5]], [[B, 5.2, 11], [B - 2, 4.3, 0.5]], 50, 44, (lt, t) => { place(C.eater, B - 3.8, 0, 1.0, FWD + 0.5); C.eater.setFace('determined'); C.eater.pose({ t }); const bite = Math.max(0, Math.sin(t * 6)); C.eater.armL.pivot.rotation.set(-1.6 - bite * 0.3, 0, 0.4); C.eater.armR.pivot.rotation.set(-1.6 - bite * 0.3, 0, -0.4); C.eater.armL.knee.rotation.x = -1.2; C.eater.armR.knee.rotation.x = -1.2; sets.burger.burger.scale.setScalar(1 - ramp(lt, 1, 3.3) * 0.35); C.folk.slice(2, 4).forEach((f, i) => { place(f, B + (i ? 6 : -6), 0, -3, i ? -0.5 : 0.5); f.setFace('cheer'); f.pose({ t }); }); });
  // 28.86 "Il a crié," 29.56–31.43 HUSS-HUSS-HUSS (mouth full)
  add(28.75, 29.5, 'burger', 'inside', [[B - 3.0, 5.3, 5.2], [B - 3.8, 5.0, 1.0]], [[B - 3.2, 5.2, 4.6], [B - 3.8, 5.0, 1.0]], 38, 34, (lt, t) => { place(C.eater, B - 3.8, 0, 1.0, FWD + 0.5); C.eater.setFace('determined'); C.eater.pose({ t }); C.eater.neck.scale.set(1.12, 1, 1); });
  const burgCut = (s, e, cam, look) => add(s, e, 'burger', 'inside', [cam, look], [[cam[0], cam[1] + 0.2, cam[2] + 0.3], look], 42, 38, (lt, t) => { place(C.eater, B - 3.8, 0, 1.0, FWD + 0.5); shout(C.eater, t); C.eater.neck.scale.set(1.12, 1, 1); }, { impact: { at: s + 0.03, dur: 0.2, amt: 0.15 } });
  burgCut(29.5, 30.1, [B - 2.6, 5.4, 6.2], [B - 3.8, 5.0, 1.0]); burgCut(30.1, 30.7, [B - 6.5, 3.2, 5.5], [B - 3.8, 5.6, 1.0]); burgCut(30.7, 31.55, [B + 1, 8, 10], [B - 2.5, 4.2, 1.0]);
  // 31.65 "la bouche pleine," 32.56 "et lui aussi a disparu."
  add(31.55, 33.95, 'burger', 'inside', [[B + 3, 6, 9], [B, 4, -1]], [[B + 1, 5, 7], [B, 4, -1]], 46, 46, (lt, t, st) => { st.dark = lt < 1.1 ? ramp(lt, 0, 0.2) : 1 - ramp(lt, 1.1, 1.4); C.eater.neck.scale.set(1, 1, 1); if (lt < 0.9) { place(C.eater, B - 3.8, 0, 1.0, FWD + 0.5); C.eater.setFace('scared'); C.eater.pose({ t }); showMonster(B, 0, -7, 0, ramp(lt, 0.1, 0.5), t, ramp(lt, 0.4, 0.8)); } sets.burger.burger.scale.setScalar(0.65); });
  // 34.08 "Même notre meilleur gamer s'est volatilisé pendant un tournoi."
  add(33.95, 37.0, 'arena', 'night', [[A + 6, 6, 10], [A, 4, -4]], [[A + 2, 5, 5], [A, 4.5, -4]], 50, 44, (lt, t, st) => { const ch = sets.arena.chair; ch.rotation.y = lt > 1.8 ? (lt - 1.8) * 6 : 0; if (lt < 1.6) { place(C.gamer, A, 1.6, -3.4, 0); C.gamer.setFace('determined'); C.gamer.pose({ t, sit: 1 }); C.gamer.armL.pivot.rotation.set(-1.1, 0, 0.3); C.gamer.armR.pivot.rotation.set(-1.1 + Math.sin(t * 16) * 0.08, 0, -0.3); } st.dark = lt > 1.2 && lt < 1.8 ? 0.8 : 0; if (lt > 1.2 && lt < 1.8) showMonster(A, 0, -9, 0, 1, t, 1); });
  // 37.13 "Depuis," 37.77 "le HUSS est interdit." — taped mouths in the street
  add(37.0, 39.4, 'town', 'townDay', [[T + 4, 4.5, 6], [T, 4, -10]], [[T + 2, 4.5, 2], [T, 4.2, -14]], 46, 46, (lt, t) => { C.folk.forEach((f, i) => { C.tapes[i].visible = true; place(f, T - 5 + (i % 5) * 2.5, 0, -6 - Math.floor(i / 5) * 4 - lt * 1.5); faceTo(f, T, 20); f.setFace('worried'); f.pose({ t: t + i, walk: 1, phase: t * 6 + i }); }); });
  // 39.51 "Mais il y a trois jours," 40.60 "le monstre a emporté mon père."
  add(39.4, 42.2, 'work', 'night', [[W + 6, 6, 6], [W - 2, 4, -8]], [[W + 3, 5, 3], [W - 2, 4, -8]], 48, 46, (lt, t, st) => { st.dark = lt > 0.9 && lt < 1.9 ? 0.85 : 0; if (lt < 1.4) { place(C.dad, W - 2, 0, -6, 0); C.dad.setFace(lt > 0.9 ? 'scared' : 'smile'); C.dad.pose({ t }); C.dad.armR.pivot.rotation.set(-1.3, 0, -0.2); } if (lt > 0.9 && lt < 1.9) showMonster(W - 2, 0, -9.5, 0, 1, t, 1); sets.work.goggles.visible = lt > 1.9; C.dad.userData.gog.visible = true; });
  // 42.36 "C'était le plus grand inventeur de la ville." — warm flashback
  add(42.2, 44.25, 'work', 'inside', [[W + 1.5, 5.2, 0.5], [W - 2, 5.0, -6]], [[W + 0.8, 5.1, -0.5], [W - 2, 5.0, -6]], 44, 40, (lt, t) => { place(C.dad, W - 2, 0, -6, FWD - 0.5); C.dad.setFace('smile'); C.dad.pose({ t }); C.dad.armR.pivot.rotation.set(-2.4, 0, 0.2); C.dad.armR.knee.rotation.x = -0.3; sets.work.goggles.visible = false; }, { old: true });
  // 44.32 "Hier soir," 45.14 "sa vieille radio s'est allumée."
  add(44.25, 47.0, 'work', 'night', [[W + 6, 6, 4], [W + 2, 4.5, -9]], [[W + 4, 5.2, -3], [W + 2, 4.8, -9]], 46, 40, (lt, t) => { place(C.boy, W + 6, 0, -6.8); faceTo(C.boy, W + 2, -9); C.boy.setFace(lt > 1.0 ? 'shocked' : 'sad'); C.boy.pose({ t, sit: lt < 1.0 ? 0 : 0 }); const on = ramp(lt, 0.9, 1.1); sets.work.dial.material.color.setRGB(0.16 + on * 0.84, 0.1 + on * 0.6, 0.03 + on * 0.1); sets.work.radioLight.intensity = on * (14 + Math.sin(t * 20) * 4); sets.work.goggles.visible = true; });
  // 47.07 "J'ai entendu :" 48.29 "Mon fils…"
  add(47.0, 49.0, 'work', 'night', [[W + 2.4, 5.2, -8.2], [W + 3.8, 4.7, -6.3]], [[W + 2.6, 5.1, -7.9], [W + 3.8, 4.75, -6.3]], 44, 40, (lt, t) => { place(C.boy, W + 3.8, 0, -6.3); faceTo(C.boy, W + 2, -9); C.boy.setFace('shocked'); C.boy.pose({ t, crouch: 0.2 }); sets.work.dial.material.color.set('#ffb347'); sets.work.radioLight.intensity = 55 + Math.sin(t * 20) * 10; sets.work.radio.position.x = W + 2 + Math.sin(t * 60) * 0.02; });
  // 49.03 "…le Husser ne choisit pas ses victimes au hasard. Il les collectionne."
  add(49.0, 52.55, 'lair', 'night', [[22000 + 14, 6, 12], [22000, 4, -4]], [[22000 - 6, 5.5, 9], [22000, 4.5, -4]], 50, 48, (lt, t) => { const L = sets.lair.caps; [C.muscle, C.eater, C.gamer, C.dad].forEach((c, i) => { place(c, L[i], 0.8, -4, FWD); c.setFace(['shocked', 'scared', 'worried', 'sad'][i]); c.pose({ t: t + i }); c.armL.pivot.rotation.set(-2.4, 0, 0.3); c.armR.pivot.rotation.set(-2.4, 0, -0.3); }); C.dad.userData.gog.visible = true; showMonster(22000 + 2, 0, -12, 0, 1, t, 0); });
  // 52.65 "Soudain," 53.27 "le signal a coupé."
  add(52.55, 54.35, 'work', 'night', [[W + 2.4, 5.2, -8.2], [W + 3.8, 4.7, -6.3]], [[W + 2.6, 5.1, -7.9], [W + 3.8, 4.75, -6.3]], 40, 36, (lt, t) => { sets.work.dial.material.color.set(lt > 0.5 ? '#2a1a08' : '#ffb347'); sets.work.radioLight.intensity = lt > 0.5 ? 6 : 55; place(C.boy, W + 3.8, 0, -6.3); faceTo(C.boy, W + 2, -9); C.boy.setFace('shocked'); C.boy.pose({ t }); });
  // 54.40 "Je suis descendu au sous-sol et j'ai découvert mon petit frère en train de soulever la mystérieuse haltère…"
  add(54.35, 56.6, 'base', 'night', [[S - 5, 10, 14], [S - 12, 12, 6]], [[S - 6, 6.5, 8], [S - 12, 4.5, -0.5]], 52, 48, (lt, t) => { const k = clamp(lt / 2.2); place(C.boy, S - 12, 0.5 + 9.6 * (1 - k) * 0.95, 8 - k * 9.6 + 1.6, FWD + Math.PI); C.boy.root.position.y = Math.max(0.3, 11 - k * 10.6); C.boy.setFace('worried'); C.boy.pose({ t, walk: 1, phase: t * 6 }); C.boy.armR.pivot.rotation.set(-1.5, 0, 0); C.flash.intensity = 300; const m = sets.base.myst; m.position.set(S, 1.6, -6); }, { lightMul: 0.6 });
  add(56.6, 59.15, 'base', 'night', [[S + 4, 5, 3], [S, 3.5, -5]], [[S + 2, 4.4, 0], [S, 4, -5]], 46, 42, (lt, t) => { place(C.bro, S, 0, -4.2, FWD); C.bro.setFace('determined'); const k = easeInOut(clamp((lt - 0.2) / 1.6)); lift(C.bro, t, k, 1); const m = sets.base.myst; m.position.set(S, lerp(1.6, 6.4 * 0.72 + 0.4, k), -3.6); m.rotation.z = Math.sin(t * 10) * 0.05 * k; sets.base.mlight.intensity = 140 + k * 200; });
  // 59.20 "Avant que je puisse l'arrêter, il a crié…"
  add(59.15, 61.3, 'base', 'night', [[S - 5, 5.2, 2], [S - 1, 4.4, -3]], [[S - 4, 5.0, 0.8], [S - 1, 4.4, -3]], 44, 40, (lt, t) => { place(C.boy, S - 3, 0, -1, FWD + 0.9); C.boy.setFace('scared'); C.boy.pose({ t, reach: 1, run: ramp(lt, 0, 0.3), phase: t * 10 }); place(C.bro, S, 0, -4.2, FWD); lift(C.bro, t, 1); C.bro.setFace('smirk'); sets.base.myst.position.set(S, 5.0, -3.6); });
  // 61.34 / 61.94 / 62.59 HUSS ×3
  const baseCut = (s, e, cam, look) => add(s, e, 'base', 'night', [cam, look], [[cam[0], cam[1] + 0.2, cam[2] + 0.3], look], 40, 36, (lt, t) => { place(C.bro, S, 0, -4.2, FWD); lift(C.bro, t, 1); C.bro.setFace('cheer'); C.bro.neck.rotation.x = -0.3; sets.base.myst.position.set(S, 5.0, -3.6); sets.base.mlight.intensity = 340 + Math.sin(t * 30) * 80; }, { impact: { at: s + 0.03, dur: 0.2, amt: 0.15 } });
  baseCut(61.3, 61.9, [S + 0.6, 4.6, -1.2], [S, 4.3, -4.2]); baseCut(61.9, 62.55, [S - 3.5, 2.5, 0], [S, 5, -4.2]); baseCut(62.55, 63.55, [S + 4, 7, 3], [S, 3.5, -4.2]);
  // 63.60 "Les lumières se sont éteintes." 65.15 "Deux énormes yeux lumineux sont apparus derrière lui."
  add(63.55, 65.1, 'base', 'night', [[S + 4, 7, 3], [S, 3.5, -4.2]], [[S + 3, 6, 2], [S, 4, -4.2]], 44, 44, (lt, t, st) => { st.dark = ramp(lt, 0, 0.15) * (lt < 0.6 ? (Math.sin(t * 45) > 0 ? 1 : 0.4) : 1); place(C.bro, S, 0, -4.2, FWD); lift(C.bro, t, 1); C.bro.setFace('shocked'); sets.base.myst.position.set(S, 5.0, -3.6); });
  add(65.1, 67.55, 'base', 'night', [[S, 6.5, 6], [S, 8.5, -9]], [[S, 7.5, 2], [S, 10.5, -9]], 46, 40, (lt, t, st) => { st.dark = 1; place(C.bro, S, 0, -4.2, FWD); C.bro.setFace('scared'); C.bro.pose({ t, cower: 0.6 }); sets.base.myst.position.set(S, 1.6, -6); showMonster(S, -1, -9, 0, ramp(lt, 0, 0.5) * 0.25, t); monster.userData.eyes.forEach((e) => e.scale.set(1.3 + ramp(lt, 0, 0.6) * 0.4, 0.8, 0.5)); });
  // 67.60 "Le Husser était de retour." 69.01 "Il s'approchait…"
  add(67.55, 69.8, 'base', 'night', [[S - 4, 2, 3], [S, 9, -8]], [[S - 3, 1.6, 1], [S, 10, -7]], 52, 50, (lt, t, st) => { st.dark = 0.85; place(C.bro, S, 0, -4.2, FWD); scared(C.bro, t); showMonster(S, 0, -9 + ramp(lt, 0.4, 2.2) * 2.5, 0, 1, t, ramp(lt, 0.6, 2.0) * 0.8); }, { impact: { at: 67.7, dur: 0.6, amt: 0.25 } });
  // 69.89 "J'étais prêt à tout pour le sauver."
  add(69.8, 71.68, 'base', 'night', [[S - 2.0, 5.1, 2.6], [S - 3, 4.8, -1]], [[S - 2.4, 5.0, 1.9], [S - 3, 4.85, -1]], 38, 32, (lt, t, st) => { st.dark = 0.6; place(C.boy, S - 3, 0, -1, FWD + 0.4); C.boy.setFace('determined'); C.boy.pose({ t }); C.boy.armR.pivot.rotation.set(-1.4, 0, -0.2); C.boy.armR.knee.rotation.x = -1.5; C.flash.intensity = 250; });
  return sh;
}
