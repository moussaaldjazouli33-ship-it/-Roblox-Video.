// "Dans cette ville, il est interdit d'applaudir" — synced to the provided 78.76 s voiceover (unchanged). No text on screen.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import base, { C as PC, P as PP, sets as PS } from './postman.js';
import { npcSpec } from '../character.js';
import { Q } from '../sets_console.js';
import { partyHat } from '../sets_party.js';
import { rng, canvasTex, clamp, smooth, easeInOut, easeOut, easeIn, lerp } from '../util.js';

const ENV = await (await fetch('/audio/n4_env.json')).json();
const talkAt = (t) => ((ENV[Math.round(t * 30)] ?? 0) > 0.3 && Math.sin(t * 23) > -0.35 ? 1 : 0);
const std = (c, r = 0.8, m = 0, e = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...e });
const rb = (p, w, h, d, r, mat, x, y, z) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
const bx = (p, w, h, d, mat, x, y, z, sh = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = sh; m.receiveShadow = true; p.add(m); return m; };
const ramp = (lt, a, b) => smooth((lt - a) / (b - a));
const FWD = Math.PI, X = 23000, HX = X + 2.5, L = Q.living;
const K = 24000, CI = 25000, HS = 26000, WD = 27000, PR = 28000;
const V = new THREE.Vector3();
let C = {}, S = {}, P = {};
function place(ch, x, y, z, ry = 0) { ch.root.visible = true; ch.root.position.set(x, y, z); ch.root.rotation.set(0, ry, 0); ch.root.scale.setScalar(ch.userData.s || 1); }
function faceTo(ch, x, z) { const p = ch.root.position; ch.root.rotation.y = Math.atan2(-(x - p.x), -(z - p.z)); }
const head = (ch) => { const p = ch.root.position, s = ch.userData.s || 1; return [p.x, p.y + 4.8 * s, p.z]; };
const armTo = (ch, side, x, z = 0, elbow = 0) => { const a = side === 'L' ? ch.armL : ch.armR; a.pivot.rotation.x = x; a.pivot.rotation.z = z; a.knee.rotation.x = elbow; };
const clapArms = (ch, k, open) => { armTo(ch, 'L', -1.25 * k, (0.25 + open * 0.55) * k, -0.6 * k); armTo(ch, 'R', -1.25 * k, -(0.25 + open * 0.55) * k, -0.6 * k); };
const handsBack = (ch) => { armTo(ch, 'L', 0.45, 0.25, -0.6); armTo(ch, 'R', 0.45, -0.25, -0.6); };
function walkTo(ch, t, a, b, k, face = null, run = false) { const x = lerp(a[0], b[0], k), z = lerp(a[1], b[1], k); place(ch, x, a[2] ?? 0.35, z); faceTo(ch, b[0] + (b[0] - a[0]) * 5, b[1] + (b[1] - a[1]) * 5); if (face) ch.setFace(face); const mv = k > 0.001 && k < 0.999; ch.pose({ t, walk: mv && !run ? 1 : 0, run: mv && run ? 1 : 0, phase: t * (run ? 11 : 7.5) }); }
const curls = (ch, col) => { const r = rng(9); for (let i = 0; i < 16; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26 + r() * 0.08, 0), std(col, 0.9)); const a = r() * Math.PI * 2, el = r() * 1.2; b.position.set(Math.cos(a) * 0.62 * Math.cos(el * 0.6), 1.15 + Math.sin(el) * 0.3, Math.sin(a) * 0.62 * Math.cos(el * 0.6) - 0.05); b.castShadow = true; ch.neck.add(b); } };
const starTex = () => canvasTex(THREE, 128, 128, (c) => { c.fillStyle = '#2b3fa0'; c.fillRect(0, 0, 128, 128); const r = rng(4); for (let i = 0; i < 14; i++) { const x = r() * 128, y = r() * 128; c.fillStyle = i % 3 ? '#ffe066' : '#ffffff'; c.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, rr = k % 2 ? 3 : 7; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.fill(); } }, { repeat: [2, 2] });
// sign: crossed clapping hands (no letters)
const banTex = () => canvasTex(THREE, 256, 256, (c) => { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill(); c.fillStyle = '#f2b27a'; for (const s of [-1, 1]) { c.save(); c.translate(128 + s * 26, 132); c.rotate(s * 0.35); c.beginPath(); c.roundRect(-22, -48, 44, 96, 16); c.fill(); c.restore(); } c.strokeStyle = '#fab005'; c.lineWidth = 6; for (const a of [-0.9, -0.5, -0.1]) { c.beginPath(); c.moveTo(128 + Math.cos(a - 1.6) * 70, 128 + Math.sin(a - 1.6) * 70); c.lineTo(128 + Math.cos(a - 1.6) * 92, 128 + Math.sin(a - 1.6) * 92); c.stroke(); } c.strokeStyle = '#e8233a'; c.lineWidth = 22; c.beginPath(); c.arc(128, 128, 104, 0, 7); c.stroke(); c.beginPath(); c.moveTo(54, 54); c.lineTo(202, 202); c.stroke(); });
// missing poster: portrait only (no letters)
const posterTex = () => canvasTex(THREE, 192, 256, (c) => { c.fillStyle = '#f3e7c9'; c.fillRect(0, 0, 192, 256); c.strokeStyle = '#c92a2a'; c.lineWidth = 10; c.strokeRect(8, 8, 176, 240); c.fillStyle = '#d9c7a0'; c.fillRect(36, 40, 120, 140); c.fillStyle = '#e9b98d'; c.fillRect(66, 70, 60, 56); c.fillStyle = '#5a3a22'; c.fillRect(56, 56, 80, 18); c.fillStyle = '#2a1d17'; c.fillRect(80, 92, 8, 8); c.fillRect(104, 92, 8, 8); c.fillStyle = '#5a3a22'; c.fillRect(82, 110, 28, 6); c.fillStyle = '#3b5998'; c.fillRect(56, 126, 80, 54); c.fillStyle = '#c92a2a'; c.font = 'bold 1px sans-serif'; c.fillRect(40, 196, 112, 10); c.fillRect(56, 214, 80, 8); });

function buildKidRoom(scene) {
  const g = new THREE.Group(); scene.add(g);
  const wall = std('#22346b', 0.9); bx(g, 30, 0.4, 24, std('#8a5a36', 0.8), K, -0.2, 0, false); bx(g, 30, 14, 1, wall, K, 7, -12); bx(g, 1, 14, 24, wall, K - 15, 7, 0); bx(g, 1, 14, 24, wall, K + 15, 7, 0); bx(g, 30, 0.5, 24, std('#1b2a55'), K, 14.2, 0, false); bx(g, 30, 14, 1, wall, K, 7, 12, false);
  for (let i = 0; i < 18; i++) { const s = new THREE.Mesh(new THREE.CircleGeometry(0.12, 5), new THREE.MeshBasicMaterial({ color: '#ffe8a3', toneMapped: false })); s.position.set(K - 13 + (i * 5.3) % 26, 4 + (i * 3.7) % 9, -11.45); g.add(s); }
  // bed (wooden headboard, red blanket, white pillow) like the reference
  rb(g, 6, 1.4, 10, 0.2, std('#b07a4a', 0.7), K, 1.0, -5); bx(g, 6.4, 4.5, 0.6, std('#c08a55', 0.7), K, 2.6, -10.2); rb(g, 6.2, 0.8, 9.4, 0.3, std('#f8f9fa'), K, 2.0, -5);
  const blanket = rb(g, 6.4, 0.6, 6.6, 0.25, std('#e03131', 0.85), K, 2.55, -3.4); rb(g, 4.6, 0.9, 2.0, 0.4, std('#f1f3f5', 0.9), K, 2.7, -8.6);
  rb(g, 2.2, 2.4, 2.2, 0.1, std('#8a5a36'), K + 5, 1.2, -9); const lamp = new THREE.PointLight('#ffd8a8', 0, 14, 1.5); lamp.position.set(K + 5, 4, -9); g.add(lamp); const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 0.9, 16), std('#ffe8cc', 0.8, 0, { emissive: '#ffb347', emissiveIntensity: 0 })); shade.position.set(K + 5, 3.4, -9); g.add(shade);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(5, 4), new THREE.MeshBasicMaterial({ color: '#0d1440' })); win.position.set(K - 8, 8, -11.45); g.add(win); const moon = new THREE.Mesh(new THREE.CircleGeometry(0.8, 24), new THREE.MeshBasicMaterial({ color: '#fff6cc', toneMapped: false })); moon.position.set(K - 7, 8.8, -11.4); g.add(moon);
  const moonL = new THREE.DirectionalLight('#9fb4ff', 1.2); moonL.position.set(K - 8, 12, -10); moonL.target.position.set(K, 0, -4); g.add(moonL); g.add(moonL.target);
  return { group: g, lamp, shade, blanket };
}
function buildCinema(scene) {
  const g = new THREE.Group(); scene.add(g);
  bx(g, 40, 0.4, 40, std('#2a1616', 0.8), CI, -0.2, 0, false); bx(g, 40, 18, 1, std('#3a1a1a', 0.9), CI, 9, -18);
  const scrM = new THREE.MeshBasicMaterial({ color: '#c9d6ff', toneMapped: false }); const scr = new THREE.Mesh(new THREE.PlaneGeometry(26, 12), scrM); scr.position.set(CI, 10, -17.4); g.add(scr);
  const seats = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const x = CI - 10 + i * 4, z = -4 + r * 4.5, y = r * 0.8; rb(g, 3.2, 1.0, 2.6, 0.2, std('#c92a2a', 0.6), x, 1.0 + y, z); rb(g, 3.2, 2.6, 0.6, 0.2, std('#c92a2a', 0.6), x, 2.6 + y, z + 1.3); bx(g, 4, y + 0.2, 4.4, std('#2a1616'), x, y / 2, z, false); seats.push([x, 1.5 + y, z]); }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 7, 40, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#b8c8ff', transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); beam.rotation.x = -Math.PI / 2 + 0.1; beam.position.set(CI, 12, 4); g.add(beam);
  const glow = new THREE.PointLight('#9fb4ff', 120, 50, 1.3); glow.position.set(CI, 8, -10); g.add(glow);
  return { group: g, scrM, seats, glow };
}
function buildWedding(scene) {
  const g = new THREE.Group(); scene.add(g);
  bx(g, 120, 0.2, 120, std('#69c04f', 1), WD, -0.1, 0, false);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.35, 10, 30, Math.PI), std('#ffffff', 0.5)); arch.position.set(WD, 0.5, -6); g.add(arch);
  const r = rng(6); for (let i = 0; i < 40; i++) { const a = r() * Math.PI, f = new THREE.Mesh(new THREE.SphereGeometry(0.35 + r() * 0.2, 8, 6), std(['#ff8fab', '#ffffff', '#fcc2d7', '#ffd8a8'][i % 4], 0.8)); f.position.set(WD + Math.cos(a) * 4.5, 0.5 + Math.sin(a) * 4.5, -6 + (r() - 0.5) * 0.6); g.add(f); }
  bx(g, 2.6, 14, 0.2, std('#ffffff'), WD, 0.06, 2, false).rotation.x = -Math.PI / 2;
  for (const s of [-1, 1]) for (let r2 = 0; r2 < 3; r2++) for (let i = 0; i < 2; i++) rb(g, 2.2, 0.5, 2, 0.1, std('#f8f9fa'), WD + s * (3.5 + i * 2.8), 1.6, 3 + r2 * 3.5);
  for (let i = 0; i < 6; i++) { const tr = new THREE.Mesh(new THREE.IcosahedronGeometry(2.5, 1), std('#2f9e44', 1)); tr.position.set(WD - 15 + i * 6, 5, -16); g.add(tr); bx(g, 0.5, 4, 0.5, std('#6b4226'), WD - 15 + i * 6, 2, -16); }
  return { group: g };
}
function buildHouseInside(scene) {
  const g = new THREE.Group(); scene.add(g);
  const wallM = std('#e9d8b8', 0.9), wood = std('#a0703c', 0.7);
  bx(g, 30, 0.4, 30, std('#8a5a36', 0.8), HS, -0.2, 0, false); bx(g, 30, 30, 1, wallM, HS, 15, -12); bx(g, 1, 30, 30, wallM, HS - 12, 15, 0); bx(g, 1, 30, 30, wallM, HS + 12, 15, 0);
  // staircase going up along -z, landing at y = 10
  for (let i = 0; i < 12; i++) bx(g, 5, 0.85 * (i + 1), 1.4, wood, HS - 6, 0.425 * (i + 1), 8 - i * 1.4);
  bx(g, 16, 0.6, 8, wood, HS - 2, 10.2, -8); bx(g, 0.2, 2, 8, std('#6b4226'), HS + 6, 11.4, -8);
  for (let i = 0; i < 12; i++) bx(g, 0.2, 2.4, 0.2, std('#ffffff'), HS - 3.4, 0.85 * (i + 1) + 1.2, 8 - i * 1.4);
  // parents' door on the landing (hinged) with light leaking underneath
  bx(g, 3.4, 5.6, 0.6, std('#6b4226'), HS + 1.4, 13.3, -11.5, false);
  const hinge = new THREE.Group(); hinge.position.set(HS - 0.1, 10.5, -11.2); g.add(hinge); bx(hinge, 2.8, 5.2, 0.25, std('#c08a55', 0.6), 1.4, 2.6, 0); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), std('#fcc419', 0.3, 0.8)); knob.position.set(2.5, 2.4, 0.2); hinge.add(knob);
  const slit = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.12), new THREE.MeshBasicMaterial({ color: '#ffd27a', toneMapped: false })); slit.position.set(HS + 1.3, 10.56, -11.0); g.add(slit);
  const hallL = new THREE.PointLight('#ffcf8a', 40, 30, 1.4); hallL.position.set(HS, 18, 0); g.add(hallL);
  // kitchen corner: counter with an empty gap where a dishwasher would be
  rb(g, 8, 3, 2.6, 0.08, std('#f1f3f5', 0.5), HS + 7, 1.5, 6); bx(g, 2.2, 2.7, 2.4, std('#111', 0.9), HS + 7, 1.35, 6.2, false); rb(g, 8.2, 0.3, 2.8, 0.05, std('#adb5bd', 0.3, 0.5), HS + 7, 3.1, 6);
  return { group: g, door: hinge, slit, hallL };
}
function buildParentsRoom(scene) {
  const g = new THREE.Group(); scene.add(g);
  bx(g, 30, 0.4, 24, std('#c9a27a', 0.8), PR, -0.2, 0, false); bx(g, 30, 14, 1, std('#f3d9c4', 0.9), PR, 7, -10); rb(g, 9, 1.6, 7, 0.2, std('#e64980', 0.8), PR, 1.0, -5.5); bx(g, 9.4, 4, 0.6, std('#8a5a36'), PR, 2.2, -9.2);
  const lamp = new THREE.PointLight('#ffd8a8', 160, 40, 1.3); lamp.position.set(PR, 11, 2); g.add(lamp);
  const wardrobe = rb(g, 5, 9, 3, 0.1, std('#8a5a36', 0.7), PR + 10, 4.5, -7.5);
  return { group: g };
}

export default {
  duration: 78.76,
  setup(ctx) {
    base.setup(ctx);
    const { scene, makeCharacter, world } = ctx;
    S.kid = buildKidRoom(scene); S.cin = buildCinema(scene); S.wed = buildWedding(scene); S.hs = buildHouseInside(scene); S.pr = buildParentsRoom(scene);
    // narrator: red curly hair + starry blue pyjamas (as in the reference)
    C.kid = makeCharacter(scene, { skin: '#f3c9a0', shirt: '#ffffff', shirtAccent: '#2b3fa0', pants: '#ffffff', shoes: '#f3c9a0', hair: null, hood: false, face: 'neutral', seed: 81 }); C.kid.userData = { s: 0.72 };
    const st = starTex(); for (const part of [C.kid.torso.children[0], C.kid.legL.pivot, C.kid.legR.pivot]) part.traverse?.((o) => { if (o.isMesh && o.material.color.getHexString() === 'ffffff') { o.material = std('#ffffff', 0.85, 0, { map: st }); } });
    C.kid.torso.children[0].material = std('#ffffff', 0.85, 0, { map: st }); C.kid.armL.pivot.children[0].children[0].material = C.kid.torso.children[0].material; C.kid.armR.pivot.children[0].children[0].material = C.kid.torso.children[0].material;
    curls(C.kid, '#e8590c');
    C.mom = PC.mom; C.dad = PC.dad;
    C.missing = makeCharacter(scene, { skin: '#e9b98d', shirt: '#3b5998', shirtAccent: '#3b5998', pants: '#495057', shoes: '#3b2a1e', hair: '#5a3a22', hood: false, face: 'smile', seed: 82 }); C.missing.userData = {};
    rb(C.missing.neck, 0.6, 0.15, 0.1, 0.05, std('#5a3a22'), 0, 0.43, 0.64);
    const hat = new THREE.Group(); hat.add(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 24), std('#3b2a1e'))); const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.7, 0.7, 24), std('#3b2a1e')); cr.position.y = 0.35; hat.add(cr); hat.position.y = 1.32; C.missing.neck.add(hat);
    P.hatDrop = hat.clone(true); scene.add(P.hatDrop);
    C.folk = []; for (let i = 0; i < 14; i++) { const f = makeCharacter(scene, npcSpec(200 + i)); f.userData = {}; C.folk.push(f); }
    C.bday = C.folk[0]; C.bday.userData.s = 0.7; P.bhat = partyHat('#ff4d6d'); P.bhat.position.set(0.1, 1.3, 0); C.bday.neck.add(P.bhat);
    C.bride = makeCharacter(scene, { skin: '#f1c9a5', shirt: '#ffffff', shirtAccent: '#ffffff', pants: '#ffffff', shoes: '#fff', hair: '#e2b84a', hood: false, face: 'smile', seed: 83 }); C.bride.userData = {}; const veil = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.6, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, side: THREE.DoubleSide })); veil.position.set(0, 0.4, -0.3); C.bride.neck.add(veil); const sk = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.0, 2.4, 24), std('#ffffff', 0.6)); sk.position.y = -0.9; C.bride.hips.add(sk);
    C.groom = makeCharacter(scene, { skin: '#c68b5e', shirt: '#212529', shirtAccent: '#212529', pants: '#212529', shoes: '#111', hair: '#111', hood: false, face: 'smile', seed: 84 }); C.groom.userData = {};
    // town additions: the ban sign, street lamps with applause detectors, a missing poster
    const g = PS.sub.group; const bt = banTex();
    P.sign = new THREE.Group(); P.sign.position.set(X - 9, 0, 3); g.add(P.sign); bx(P.sign, 0.3, 7, 0.3, std('#868e96', 0.4, 0.6), 0, 3.5, 0); const disc = new THREE.Mesh(new THREE.CircleGeometry(1.8, 40), new THREE.MeshStandardMaterial({ map: bt })); disc.position.set(0, 7.6, 0.2); P.sign.add(disc); const back = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.85, 0.15, 40), std('#adb5bd', 0.4, 0.6)); back.rotation.x = Math.PI / 2; back.position.set(0, 7.6, 0.05); P.sign.add(back);
    P.det = []; for (const lx of [-24, -8, 10, 26]) { const lp = new THREE.Group(); lp.position.set(X + lx, 0, 3.6); g.add(lp); bx(lp, 0.3, 9, 0.3, std('#2b3a67', 0.4, 0.5), 0, 4.5, 0); const globe = new THREE.Mesh(new THREE.SphereGeometry(0.6, 14, 10), new THREE.MeshStandardMaterial({ color: '#fff8e0', emissive: '#ffe8a3', emissiveIntensity: 0.4 })); globe.position.set(0, 9.3, 0); lp.add(globe); rb(lp, 1.0, 1.0, 0.8, 0.12, std('#495057', 0.4, 0.6), 0, 6.4, 0.4); const grill = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16), std('#111', 0.6)); grill.position.set(0, 6.4, 0.81); lp.add(grill); const led = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: '#40c057', toneMapped: false })); led.position.set(0.32, 6.7, 0.82); lp.add(led); const pl = new THREE.PointLight('#ffe8a3', 0, 16, 1.6); pl.position.set(0, 8.8, 0.5); lp.add(pl); P.det.push({ lp, led, pl, globe }); }
    P.poster = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2), new THREE.MeshStandardMaterial({ map: posterTex() })); P.poster.position.set(X - 8, 3.8, 3.82); g.add(P.poster);
    P.torch = new THREE.SpotLight('#fff4d6', 0, 40, 0.32, 0.4, 1.2); C.kid.armR.knee.add(P.torch); P.torch.position.set(0, -0.9, 0.3); C.kid.armR.knee.add(P.torch.target); P.torch.target.position.set(0, -4, 10);
    const tm = rb(C.kid.armR.knee, 0.3, 0.3, 0.9, 0.08, std('#fab005', 0.4, 0.5), 0, -0.95, 0.3); P.torchMesh = tm;
    Object.assign(world.moods, {
      dayC: { top: '#4dabf7', mid: '#a5d8ff', hor: '#e7f5ff', fog: '#e7f5ff', fogNear: 120, fogFar: 420, sun: '#fff4e0', sunI: 3.0, hemiSky: '#e7f5ff', hemiGround: '#6a8a50', hemiI: 1.5, lamp: 0, exposure: 1.05 },
      nightC: { top: '#070b24', mid: '#121a44', hor: '#232c5e', fog: '#0f1533', fogNear: 60, fogFar: 260, sun: '#8ea0ff', sunI: 0.5, hemiSky: '#5a6ab8', hemiGround: '#141420', hemiI: 0.55, lamp: 0, exposure: 1.05 },
      roomN: { top: '#000', mid: '#000', hor: '#000', fog: '#0f1533', fogNear: 60, fogFar: 160, sun: '#fff', sunI: 0, hemiSky: '#6a7ad8', hemiGround: '#1a1430', hemiI: 0.6, lamp: 0, exposure: 1.05 },
      inW: { top: '#000', mid: '#000', hor: '#000', fog: '#f0c8a0', fogNear: 60, fogFar: 160, sun: '#fff', sunI: 0, hemiSky: '#fff1e0', hemiGround: '#c0804e', hemiI: 1.5, lamp: 0, exposure: 1.05 },
      cine: { top: '#000', mid: '#000', hor: '#000', fog: '#120a0a', fogNear: 60, fogFar: 160, sun: '#fff', sunI: 0, hemiSky: '#6a5a8a', hemiGround: '#1a1010', hemiI: 0.5, lamp: 0, exposure: 1.05 },
      hallN: { top: '#000', mid: '#000', hor: '#000', fog: '#140f1a', fogNear: 60, fogFar: 160, sun: '#fff', sunI: 0, hemiSky: '#5a5a8a', hemiGround: '#1a1410', hemiI: 0.4, lamp: 0, exposure: 1.05 },
    });
  },
  update(t, ctx, shot) {
    const { world, renderer } = ctx; world.group.visible = false;
    for (const k in PS) PS[k].group.visible = shot.set === k;
    for (const k in S) S[k].group.visible = shot.set === k;
    world.applyMood(shot.mood, shot.mood, 0, renderer);
    for (const k in PC) if (PC[k]?.root) PC[k].root.visible = false;
    for (const ch of [C.kid, C.missing, C.bride, C.groom, ...C.folk]) { ch.root.visible = false; ch.root.rotation.x = 0; ch.setFace(ch.spec.face); }
    for (const k of ['socks', 'bike', 'soup', 'binoc', 'brief', 'hat', 'cake']) if (PP[k]) PP[k].visible = false; PP.dumb?.forEach((d) => (d.visible = false)); PC.headbands?.forEach((h) => (h.visible = false));
    PS.sub.truck.visible = false; PS.sub.car.visible = false; PS.sub.stroller.visible = false;
    P.hatDrop.visible = false; P.torch.intensity = 0; P.torchMesh.visible = false; S.hs.door.rotation.y = 0; S.kid.lamp.intensity = 0; S.kid.shade.material.emissiveIntensity = 0;
    const night = shot.mood === 'nightC'; P.det.forEach((d, i) => { d.pl.intensity = night ? 40 : 0; d.globe.material.emissiveIntensity = night ? 2 : 0.4; d.led.material.color.set('#40c057'); });
    shot.act && shot.act(t - shot.start, t);
    if (shot.set === 'living') PS.living.update(t, 'off');
  },
  overlay(t, shot) {
    const o = { black: 0, white: 0, red: 0, old: shot.old ? 1 : 0 };
    if (t < 0.15) o.black = 1 - t / 0.15;
    const fl = (a, d, amt) => (t >= a && t < a + d ? (1 - (t - a) / d) * amt : 0);
    o.white = Math.max(...[9.1, 9.7, 10.34, 10.93, 42.29, 42.89, 58.18, 58.77].map((a) => fl(a, 0.1, 0.2)), fl(23.0, 0.25, 0.9));
    if (t > 78.55) o.black = clamp((t - 78.55) / 0.21);
    return o;
  },
  shots: shots(),
};

function shots() {
  const sh = []; const add = (start, end, set, mood, from, to, fov, fovTo, act, more = {}) => sh.push({ start, end, set, mood, from: { pos: from[0], look: from[1] }, to: { pos: to[0], look: to[1] }, fov, fovTo: fovTo ?? fov, act, ...more });
  const inBed = (t, face = 'neutral', sit = 0, extra = {}) => { const k = C.kid; place(k, K, 2.0, -8.0, FWD); k.setFace(face); k.pose({ t, sit: 1, ...extra }); k.torso.rotation.x += -0.35 * (1 - sit); k.neck.rotation.x += 0.15 * (1 - sit); armTo(k, 'L', -0.9, 0.1, -0.4); armTo(k, 'R', -0.9, -0.1, -0.4); };
  const folkRow = (t, n, x0, z, mode = 'idle', look) => C.folk.slice(1, 1 + n).forEach((f, i) => { place(f, x0 + i * 2.6, 0.35, z + (i % 2) * 1.2, FWD); f.setFace(mode === 'awk' ? 'worried' : 'neutral'); f.pose({ t: t + i, lookAt: look }); if (mode === 'awk') handsBack(f); });

  // 0.00 "Dans cette ville," — aerial over the town
  add(0, 0.85, 'sub', 'dayC', [[X + 40, 50, 70], [X, 4, -10]], [[X + 30, 40, 58], [X - 4, 4, -10]], 56, 54, null);
  // 0.91 "il est strictement interdit d'applaudir." — the sign; passers-by keep their hands behind their backs
  add(0.85, 3.4, 'sub', 'dayC', [[X - 6, 6, 12], [X - 9, 7.4, 3]], [[X - 8, 7.6, 7.5], [X - 9, 7.6, 3]], 46, 40, (lt, t) => { [0, 1, 2].forEach((i) => { const f = C.folk[1 + i]; const k = clamp((lt + i * 0.8) / 3.5); walkTo(f, t + i, [X - 18 + i * 2, 1.0 + i * 0.9], [X + 2 + i * 2, 1.0 + i * 0.9], k, 'neutral'); handsBack(f); }); });
  // 3.75 "Pourtant," 4.58 "chaque nuit," — the house at night, the bedroom window goes dark
  add(3.4, 5.45, 'sub', 'nightC', [[X + 6, 9, 22], [X, 6, -4]], [[X + 3, 7, 16], [X - 3, 6, -4]], 48, 44, null);
  // 5.57 "juste avant de m'endormir," — tucked in, eyes heavy
  add(5.45, 7.15, 'kid', 'roomN', [[K + 3, 6, 1.5], [K, 4.6, -7.6]], [[K + 1.4, 5.4, -2.0], [K, 4.6, -7.6]], 44, 38, (lt, t) => { inBed(t, lt > 0.9 ? 'sad' : 'neutral', 0, { noBlink: true }); if (lt > 1.1) C.kid.setFace('baby'); });
  // 7.23 "j'entends toujours le même bruit :" — eyes snap open
  add(7.15, 9.05, 'kid', 'roomN', [[K + 0.8, 5.2, -3.2], [K, 4.7, -7.6]], [[K + 0.4, 5.0, -4.4], [K, 4.7, -7.6]], 40, 34, (lt, t) => { inBed(t, lt > 0.6 ? 'shocked' : 'baby', 0, { noBlink: true, headYaw: lt > 0.9 ? Math.sin(lt * 4) * 0.4 : 0 }); });
  // 9.10 / 9.70 / 10.34 / 10.93 — CLAP ×4: one cut per clap, blanket pulled higher each time
  [[9.05, 9.65, [K + 2.5, 5.2, -3.0]], [9.65, 10.3, [K - 2.5, 5.8, -3.4]], [10.3, 10.9, [K + 0.5, 8.5, -4.0]], [10.9, 11.85, [K + 0.4, 5.0, -4.2]]].forEach(([s, e, cp], i) => add(s, e, 'kid', 'roomN', [cp, [K, 4.6, -7.8]], [[cp[0], cp[1], cp[2] - 0.4], [K, 4.6, -7.8]], 40, 36, (lt, t) => { inBed(t, 'scared', 0, { noBlink: true }); S.kid.blanket.position.set(K, 2.55 + i * 0.12, -3.4 - i * 0.6); }, { impact: { at: s + 0.05, dur: 0.18, amt: 0.08 } }));
  // 11.92 "Mais comment est-ce possible ?" — sits up, lamp on, scratches his head
  add(11.85, 13.65, 'kid', 'roomN', [[K + 3, 6, 1], [K, 4.6, -7.6]], [[K + 1.8, 5.4, -2.0], [K, 4.7, -7.6]], 44, 40, (lt, t) => { S.kid.lamp.intensity = 30; S.kid.shade.material.emissiveIntensity = 1.2; S.kid.blanket.position.set(K, 2.55, -3.4); inBed(t, 'worried', 1, { talk: talkAt(t), lookAt: [K + 3, 5, 2] }); armTo(C.kid, 'R', -2.6, 0.5, -1.8); C.kid.armR.pivot.rotation.z += Math.sin(t * 14) * 0.1; });
  // 13.71 "Personne n'a le droit d'applaudir." — hands start to clap… and freeze in fear
  add(13.65, 15.7, 'sub', 'dayC', [[X - 2, 5, 12], [X - 2, 4, 2]], [[X - 2, 4.8, 10], [X - 2, 4.2, 2]], 50, 46, (lt, t) => { [0, 1, 2, 3].forEach((i) => { const f = C.folk[5 + i]; place(f, X - 6 + i * 2.7, 0.35, 2 + (i % 2) * 1.0, FWD); const up = ramp(lt, 0.2, 0.5) * (1 - ramp(lt, 1.0, 1.3)); f.setFace(lt > 1.0 ? 'scared' : 'cheer'); f.pose({ t: t + i, lookAt: lt > 1.0 ? head(C.folk[5]) : [X - 2, 5, 12] }); if (lt < 1.1) clapArms(f, up, 1); else handsBack(f); }); });
  // 15.81 "Ni aux anniversaires," — candles blown, everyone silent, hands behind backs
  add(15.7, 17.0, 'living', 'inW', [[L + 3.5, 5.5, -5.5], [L - 1.6, 3.8, 1]], [[L + 2, 5, -4.5], [L - 1.6, 3.8, 1]], 46, 42, (lt, t) => { PP.cake.visible = true; place(C.bday, L - 2.6, 0, 2.2); faceTo(C.bday, L - 1.5, -0.6); const blow = Math.sin(clamp(lt / 0.7) * Math.PI); C.bday.setFace(blow > 0.3 ? 'shocked' : 'smile'); C.bday.pose({ t }); C.bday.torso.rotation.x += 0.3 * blow; C.folk.slice(1, 4).forEach((f, i) => { place(f, L + 0.5 + i * 2.4, 0, 3.2); faceTo(f, L - 1.5, -0.6); f.setFace('worried'); f.pose({ t: t + i, lookAt: head(C.bday) }); handsBack(f); }); });
  // 17.09 "ni aux mariages," — the kiss under the arch; guests' hands twitch, then hide
  add(17.0, 18.3, 'wed', 'dayC', [[WD + 3, 5, 16], [WD, 4, -4]], [[WD + 1.5, 5, 12], [WD, 4, -4]], 48, 44, (lt, t) => { place(C.bride, WD - 1.2, 0, -5, FWD); place(C.groom, WD + 1.2, 0, -5, FWD); faceTo(C.bride, WD + 1.2, -5); faceTo(C.groom, WD - 1.2, -5); C.bride.pose({ t, lookAt: head(C.groom) }); C.groom.pose({ t, lookAt: head(C.bride) }); C.folk.slice(5, 11).forEach((f, i) => { const s = i % 2 ? 1 : -1; place(f, WD + s * (3.5 + (i >> 2) * 2.8), 1.3, 3 + (i % 3) * 3.5, 0); f.setFace('worried'); f.pose({ t: t + i, sit: 1, lookAt: [WD, 5, -5] }); const tw = ramp(lt, 0.2, 0.5) * (1 - ramp(lt, 0.7, 1.0)); clapArms(f, tw, 1); }); });
  // 18.3 "ni même à la fin des films." — the screen fades out, the audience sits in awkward silence
  add(18.3, 19.75, 'cin', 'cine', [[CI, 9, -14], [CI, 3, 4]], [[CI, 8, -12], [CI, 3, 4]], 50, 48, (lt, t) => { S.cin.scrM.color.setScalar(1 - ramp(lt, 0, 0.6) * 0.9); S.cin.glow.intensity = 120 * (1 - ramp(lt, 0, 0.6) * 0.8); C.folk.slice(1, 13).forEach((f, i) => { const s = S.cin.seats[i * 2 % S.cin.seats.length]; place(f, s[0], s[1] - 0.3, s[2], 0); f.setFace(lt > 0.6 ? 'worried' : 'neutral'); f.pose({ t: t + i, sit: 1, lookAt: lt > 0.8 ? head(C.folk[1 + ((i + 1) % 12)]) : [CI, 10, -17] }); handsBack(f); }); });
  // 19.80 "La dernière personne qui a osé le faire" — sepia flashback: a man claps proudly in the street
  add(19.75, 21.7, 'sub', 'dayC', [[X + 4, 4.5, 11], [X + 1, 4.5, 2.5]], [[X + 2.8, 4.6, 8.5], [X + 1, 4.6, 2.5]], 44, 40, (lt, t) => { place(C.missing, X + 1, 0.35, 2.5, FWD); C.missing.setFace('cheer'); C.missing.pose({ t, lookAt: [X + 4, 5, 11] }); const o = Math.abs(Math.sin(t * 8)); clapArms(C.missing, 1, o); C.folk.slice(1, 4).forEach((f, i) => { place(f, X - 4 + i * 2.2, 0.35, 0.8, FWD - 0.6); f.setFace('shocked'); f.pose({ t, lookAt: head(C.missing) }); }); }, { old: true });
  // 21.83 "a mystérieusement disparu il y a 7 ans." — flash… only his hat remains
  add(21.7, 24.3, 'sub', 'dayC', [[X + 2.8, 4.6, 8.5], [X + 1, 3.5, 2.5]], [[X + 2.2, 3.4, 7], [X + 1, 1.2, 2.5]], 44, 40, (lt, t) => { if (lt < 1.3) { place(C.missing, X + 1, 0.35, 2.5, FWD); C.missing.setFace(lt > 0.9 ? 'scared' : 'cheer'); C.missing.pose({ t }); clapArms(C.missing, 1, Math.abs(Math.sin(t * 8))); } else { P.hatDrop.visible = true; const k = clamp((lt - 1.3) / 0.5); P.hatDrop.position.set(X + 1, lerp(5.2, 0.45, easeIn(k)), 2.5); P.hatDrop.rotation.set(k * 0.4, k * 3, 0); } C.folk.slice(1, 4).forEach((f, i) => { place(f, X - 4 + i * 2.2, 0.35, 0.8, FWD - 0.6); f.setFace(lt > 1.3 ? 'scared' : 'shocked'); f.pose({ t, cower: lt > 1.3 ? 0.6 : 0, lookAt: [X + 1, 3, 2.5] }); }); }, { old: true });
  // 24.37 "Personne ne l'a jamais revu." — the missing poster flutters on a lamp post
  add(24.3, 26.3, 'sub', 'dayC', [[X - 7.0, 4.2, 7.5], [X - 8, 3.8, 3.8]], [[X - 7.6, 4.0, 6.0], [X - 8, 3.8, 3.8]], 40, 34, (lt, t) => { P.poster.rotation.x = Math.sin(t * 5) * 0.08; });
  // 26.38 "Alors," 27.25 "j'ai décidé de découvrir d'où venait ce bruit." — torch on, determined
  add(26.3, 29.6, 'kid', 'roomN', [[K + 1.4, 4.6, 2.5], [K + 0.5, 3.6, -1]], [[K + 1.0, 4.2, 1.3], [K + 0.5, 3.6, -1]], 42, 36, (lt, t) => { S.kid.lamp.intensity = 30; S.kid.shade.material.emissiveIntensity = 1.2; place(C.kid, K + 0.5, 0, -1, FWD); C.kid.setFace('determined'); C.kid.pose({ t, talk: talkAt(t), lookAt: [K + 1.4, 4.6, 2.5] }); const up = ramp(lt, 1.6, 2.0); armTo(C.kid, 'R', -1.6 * up - 0.1, -0.2, -0.4); P.torchMesh.visible = up > 0.1; P.torch.intensity = up * 300; });
  // 29.71 "À minuit," — the moon over the silent town
  add(29.6, 30.6, 'sub', 'nightC', [[X - 30, 26, 30], [X, 8, -20]], [[X - 22, 22, 26], [X, 8, -20]], 54, 52, null);
  // 30.64 "j'ai pris ma lampe torche et j'ai inspecté toutes les rues, toutes les maisons…"
  add(30.6, 32.7, 'sub', 'nightC', [[X - 14, 4.8, 12], [X - 8, 3.5, 6]], [[X - 4, 4.8, 12], [X + 2, 3.5, 6]], 50, 50, (lt, t) => { walkTo(C.kid, t, [X - 14, 6.5], [X + 2, 6.5], clamp(lt / 2.1), 'determined'); P.torchMesh.visible = true; P.torch.intensity = 320; armTo(C.kid, 'R', -1.4 + Math.sin(t * 2) * 0.2, -0.2, -0.3); C.kid.pose; });
  add(32.7, 34.85, 'sub', 'nightC', [[X - 3, 4.8, 6], [X - 3, 3.8, -1]], [[X - 3, 4.6, 5], [X - 3, 3.8, -1]], 44, 40, (lt, t) => { place(C.kid, X - 2.2, 0.35, 1.8, 0); faceTo(C.kid, X - 3, -1); C.kid.setFace('worried'); C.kid.pose({ t, lookAt: [X - 3 + Math.sin(lt * 3) * 2, 4, -1] }); P.torchMesh.visible = true; P.torch.intensity = 320; armTo(C.kid, 'R', -1.6, Math.sin(lt * 3) * 0.3, -0.3); });
  // 34.86 "Tout était silencieux." — wide empty street, detectors glowing green
  add(34.85, 36.25, 'sub', 'nightC', [[X + 30, 14, 26], [X, 3, 4]], [[X + 26, 12, 24], [X - 4, 3, 4]], 52, 50, (lt, t) => { place(C.kid, X - 6, 0.35, 6.5, FWD); C.kid.setFace('worried'); C.kid.pose({ t }); P.torchMesh.visible = true; P.torch.intensity = 260; armTo(C.kid, 'R', -1.4, 0, -0.3); });
  // 36.29 "Même le détecteur d'applaudissements installé sur les lampadaires…" — close on the device, green light steady
  add(36.25, 40.0, 'sub', 'nightC', [[X - 7.0, 7.2, 7.5], [X - 8, 6.4, 4]], [[X - 7.6, 6.8, 6.2], [X - 8, 6.5, 4]], 40, 32, null);
  // 40.09 "Puis," 40.85 "je l'ai entendu." — freezes, slowly turns his head
  add(40.0, 42.25, 'sub', 'nightC', [[X - 5.3, 3.9, 9.5], [X - 6, 3.6, 6.5]], [[X - 5.6, 3.8, 8.6], [X - 6, 3.6, 6.5]], 40, 34, (lt, t) => { place(C.kid, X - 6, 0.35, 6.5, FWD); C.kid.setFace(lt > 0.8 ? 'shocked' : 'worried'); C.kid.pose({ t, lookBack: ramp(lt, 0.8, 1.6) * 0.8 }); P.torchMesh.visible = true; P.torch.intensity = 260; armTo(C.kid, 'R', -1.2, 0, -0.3); });
  // 42.29 / 42.89 CLAP CLAP — the detector flashes red
  [[42.25, 42.85, [X - 7.2, 6.9, 6.8], [X - 8, 6.5, 4]], [42.85, 43.65, [X - 4, 4.2, 10.5], [X - 6, 3.6, 6.5]]].forEach(([s, e, cp, cl], i) => add(s, e, 'sub', 'nightC', [cp, cl], [[cp[0], cp[1], cp[2] - 0.4], cl], 40, 36, (lt, t) => { P.det[1].led.material.color.set(Math.sin(t * 30) > 0 ? '#ff2a2a' : '#5a0000'); place(C.kid, X - 6, 0.35, 6.5, FWD); C.kid.setFace('scared'); C.kid.pose({ t, cower: 0.5 }); P.torchMesh.visible = true; P.torch.intensity = 260; }, { impact: { at: s + 0.05, dur: 0.2, amt: 0.12 } }));
  // 43.72 "J'ai suivi le bruit" 45.10 "et j'ai découvert qu'il venait de ma maison."
  add(43.65, 45.0, 'sub', 'nightC', [[X - 16, 4, 12], [X - 8, 3, 6]], [[X - 10, 4, 12], [X - 2, 3, 5]], 50, 50, (lt, t) => { walkTo(C.kid, t, [X - 12, 6.5], [X - 1, 5.0], clamp(lt / 1.35), 'determined', true); P.torchMesh.visible = true; P.torch.intensity = 300; });
  add(45.0, 47.2, 'sub', 'nightC', [[X + 1, 3.2, 12], [X + 1, 7, -6]], [[X + 1, 2.6, 10.5], [X + 1, 8, -6]], 52, 50, (lt, t) => { place(C.kid, X + 1.5, 0.35, 5.0, 0); C.kid.setFace('shocked'); C.kid.pose({ t, lookAt: [X, 7, -6] }); P.torchMesh.visible = true; P.torch.intensity = 300; armTo(C.kid, 'R', -1.8, 0, -0.2); });
  // 47.29 "Je suis entré et j'ai compris qu'il venait de l'étage." — tiptoes in, looks up the stairs
  add(47.2, 50.15, 'hs', 'hallN', [[HS + 7, 6, 17], [HS - 2, 4, 8]], [[HS + 5, 6, 16], [HS - 5, 8, 0]], 52, 48, (lt, t) => { const k = clamp(lt / 1.6); walkTo(C.kid, t, [HS + 2, 11], [HS - 3.5, 9.5], k, 'worried'); C.kid.pose({ t, walk: k < 1 ? 0.6 : 0, crouch: 0.15, phase: t * 6, lookAt: lt > 1.6 ? [HS - 6, 11, -6] : undefined }); P.torchMesh.visible = true; P.torch.intensity = 260; });
  // 50.20 "Plus je montais les escaliers, plus les applaudissements devenaient forts."
  add(50.15, 54.0, 'hs', 'hallN', [[HS - 1, 14, -7], [HS - 6, 3, 7]], [[HS - 1, 13, -6], [HS - 6, 8, 0]], 50, 46, (lt, t) => { const k = clamp(lt / 3.6); const step = k * 11; place(C.kid, HS - 6, 0.35 + 0.85 * Math.min(12, step), 8 - step * 1.4, FWD + Math.PI); C.kid.setFace('scared'); C.kid.pose({ t, walk: 0.6, crouch: 0.2, phase: t * 6 }); P.torchMesh.visible = true; P.torch.intensity = 260; }, { impact: { at: 52.5, dur: 1.4, amt: 0.04 } });
  // 54.06 "Il venait de la chambre de mes parents." — light under the door
  add(54.0, 56.0, 'hs', 'hallN', [[HS + 5, 13.5, -2], [HS + 1.3, 12, -11]], [[HS + 3.5, 13, -4.5], [HS + 1.3, 12, -11]], 46, 42, (lt, t) => { S.hs.slit.material.color.setScalar(0.7 + 0.3 * Math.sin(t * 9)); place(C.kid, HS - 1, 10.5, -6, 0); faceTo(C.kid, HS + 1.3, -11); C.kid.setFace('scared'); C.kid.pose({ t, lookAt: [HS + 1.3, 12, -11] }); P.torchMesh.visible = true; P.torch.intensity = 200; });
  // 56.08 "J'ai collé mon oreille contre la porte." / 58.18 / 58.77 CLAP CLAP
  const atDoor = (t, face = 'worried', ear = true) => { place(C.kid, HS + 1.3, 10.5, -9.8, 0); C.kid.setFace(face); C.kid.pose({ t, headYaw: ear ? -1.1 : 0, noBlink: face === 'shocked' }); armTo(C.kid, 'L', -1.6, 0.2, -1.2); };
  add(56.0, 58.1, 'hs', 'hallN', [[HS - 1.6, 14.2, -8.2], [HS + 1.3, 14, -10]], [[HS - 1.0, 14.1, -8.8], [HS + 1.3, 14, -10]], 40, 34, (lt, t) => atDoor(t, 'worried'));
  [[58.1, 58.7, [HS + 1.3, 14.0, -7.0]], [58.7, 59.75, [HS - 2, 13.5, -8]]].forEach(([s, e, cp]) => add(s, e, 'hs', 'hallN', [cp, [HS + 1.3, 14, -10]], [[cp[0], cp[1], cp[2] + 0.4], [HS + 1.3, 14, -10]], 40, 36, (lt, t) => { atDoor(t, 'shocked'); S.hs.door.rotation.y = Math.sin(lt * 60) * 0.01 * (1 - clamp(lt / 0.3)); }, { impact: { at: s + 0.05, dur: 0.2, amt: 0.12 } }));
  // 59.79 "J'ai frappé." 60.87 "Le silence est revenu."
  add(59.75, 60.8, 'hs', 'hallN', [[HS + 4, 14, -6.5], [HS + 1.3, 13.5, -11]], [[HS + 3.6, 14, -6.9], [HS + 1.3, 13.5, -11]], 40, 38, (lt, t) => { atDoor(t, 'determined', false); const k = Math.abs(Math.sin(lt * 9)) * (lt < 0.8 ? 1 : 0); armTo(C.kid, 'R', -1.7 + k * 0.3, -0.1, -1.4 + k * 0.6); });
  add(60.8, 62.35, 'hs', 'hallN', [[HS + 1.3, 14.0, -6.0], [HS + 1.3, 14, -10]], [[HS + 1.3, 14.0, -6.8], [HS + 1.3, 14, -10]], 36, 30, (lt, t) => { atDoor(t, 'worried', false); S.hs.slit.material.color.setScalar(0.5); });
  // 62.41 "Puis j'ai demandé :" 63.89 "Maman, papa," 65.17 "vous entendez ces applaudissements ?" — lip-synced close-up
  add(62.35, 66.95, 'hs', 'hallN', [[HS + 2.6, 14.2, -5.4], [HS + 1.3, 13.9, -9.6]], [[HS + 2.1, 14.1, -6.4], [HS + 1.3, 13.9, -9.6]], 42, 36, (lt, t) => { place(C.kid, HS + 1.3, 10.5, -9.6, FWD); C.kid.setFace('worried'); C.kid.pose({ t, talk: talkAt(t), headYaw: Math.sin(lt * 1.5) * 0.25 }); P.torchMesh.visible = true; P.torch.intensity = 120; });
  // 67.08 "Ma mère a répondu :" 68.35 "Non mon chéri," 69.52 "ça doit être le lave-vaisselle." 70.92 "Ne rentre surtout pas !"
  add(66.95, 71.95, 'hs', 'hallN', [[HS + 4.5, 12, -6], [HS + 1.3, 11, -11.2]], [[HS + 3.0, 11.2, -8], [HS + 1.3, 10.8, -11.2]], 46, 40, (lt, t) => { S.hs.slit.material.color.setScalar(0.8 + 0.2 * Math.sin(t * 7)); place(C.kid, HS + 0.2, 10.5, -8.8, 0); faceTo(C.kid, HS + 1.3, -11.2); C.kid.setFace(lt > 3.9 ? 'shocked' : 'worried'); C.kid.pose({ t, lookAt: [HS + 1.3, 13, -11.2] }); });
  // 72.41 "Mais…" 73.20 "nous n'avions même pas de lave-vaisselle." — the empty gap under the kitchen counter
  add(71.95, 73.2, 'hs', 'hallN', [[HS + 1.8, 14.0, -7.6], [HS + 1.3, 14.0, -9.8]], [[HS + 1.6, 14.0, -8.1], [HS + 1.3, 14.0, -9.8]], 38, 34, (lt, t) => { place(C.kid, HS + 1.3, 10.5, -9.6, FWD); C.kid.setFace('smirk'); C.kid.pose({ t, talk: talkAt(t) }); });
  add(73.2, 75.25, 'hs', 'hallN', [[HS + 7, 4, 13], [HS + 7, 1.6, 6.2]], [[HS + 7, 3.4, 11], [HS + 7, 1.4, 6.2]], 40, 34, (lt, t) => { S.hs.hallL.intensity = 70; });
  // 75.29 "Terrifié," 76.28 "j'ai attrapé la poignée" 77.61 "et j'ai ouvert…"
  add(75.25, 76.25, 'hs', 'hallN', [[HS + 1.5, 14.0, -7.2], [HS + 1.3, 13.9, -9.6]], [[HS + 1.4, 13.95, -7.6], [HS + 1.3, 13.9, -9.6]], 36, 32, (lt, t) => { S.hs.hallL.intensity = 40; place(C.kid, HS + 1.3, 10.5, -9.6, FWD); C.kid.setFace('scared'); C.kid.pose({ t, noBlink: true }); C.kid.root.position.x += Math.sin(t * 40) * 0.02; });
  add(76.25, 77.55, 'hs', 'hallN', [[HS + 3.6, 12.8, -9.6], [HS + 2.4, 12.9, -11]], [[HS + 3.4, 12.8, -9.9], [HS + 2.4, 12.9, -11]], 36, 32, (lt, t) => { place(C.kid, HS + 1.3, 10.5, -9.8, 0); C.kid.setFace('scared'); C.kid.pose({ t }); armTo(C.kid, 'R', -1.5 * ramp(lt, 0, 0.5), -0.25, -0.3); });
  add(77.55, 78.76, 'pr', 'inW', [[PR, 6, 9], [PR, 4.5, -3]], [[PR, 5.4, 6.5], [PR, 4.6, -3]], 50, 44, (lt, t) => { [[C.mom, -3], [C.missing, 0], [C.dad, 3]].forEach(([c, dx], i) => { place(c, PR + dx, 0, -3, FWD); const frz = ramp(lt, 0.25, 0.4); c.setFace(frz > 0.5 ? 'shocked' : 'cheer'); c.pose({ t, lookAt: frz > 0.5 ? [PR, 5, 9] : undefined, noBlink: true }); clapArms(c, 1, frz > 0.5 ? 0.6 : Math.abs(Math.sin(t * 9 + i))); }); }, { impact: { at: 77.85, dur: 0.3, amt: 0.1 } });
  return sh;
}
