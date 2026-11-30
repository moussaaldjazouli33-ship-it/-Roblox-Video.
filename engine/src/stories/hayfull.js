// Full "golden needle in the giant haystack" story — synced to the provided 1:52.98 French voiceover (unchanged). No text.
import * as THREE from 'three';
import base, { refs, std, rbox, place, faceTo, house, H } from './hay.js';
import { npcSpec } from '../character.js';
import { partyHat, cake } from '../sets_party.js';
import { coins } from '../sets_console.js';
import { clamp, smooth, easeInOut, easeOut, easeIn, lerp, rng, canvasTex } from '../util.js';

const ramp = (lt, a, b) => smooth((lt - a) / (b - a));
const FWD = Math.PI;
let X = {}; // extra props/characters
const DIG = [H, 0, -42]; // where everybody digs, facing the haystack (-z)

function tool(kind) {
  const g = new THREE.Group();
  if (kind === 'fork') { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.6, 6), std('#8a5a2b')); h.position.y = -1.2; g.add(h); for (const dx of [-0.3, -0.1, 0.1, 0.3]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.02, 1, 5), std('#9aa3ad', 0.3, 0.8)); p.position.set(dx, -3.4, 0); g.add(p); } const cross = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.08), std('#9aa3ad', 0.3, 0.8)); cross.position.y = -2.95; g.add(cross); }
  if (kind === 'tweezers') { for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.1, 0.12), std('#d6dbe0', 0.2, 0.9)); b.position.set(s * 0.06, -0.9, 0.2); b.rotation.z = s * 0.06; g.add(b); } }
  if (kind === 'boot') { rbox(g, 0.6, 1.2, 0.7, 0.15, std('#5a3a22', 0.9), 0, -0.6, 0.25); rbox(g, 0.62, 0.45, 1.3, 0.15, std('#5a3a22', 0.9), 0, -1.1, 0.55); }
  if (kind === 'straw') { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 5), std('#f4cc5a', 0.6, 0, { emissive: '#7a5200', emissiveIntensity: 0.3 })); s.position.set(0, -0.9, 0.3); s.rotation.x = 1.2; g.add(s); }
  if (kind === 'nozzle') { const n = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 2.4, 10), std('#d63031', 0.4)); n.position.set(0, -1.6, 0.4); n.rotation.x = 0.5; g.add(n); }
  g.traverse((o) => (o.castShadow = true)); g.position.set(0, -0.8, 0.2); return g;
}
function cowMesh() {
  const g = new THREE.Group(); const w = std('#f4f4f4', 0.8), b = std('#222', 0.8), pink = std('#f5a3b5', 0.7);
  rbox(g, 4.2, 2.2, 2.2, 0.3, w, 0, 2.8, 0); for (const [x, z] of [[-1.2, 0.6], [0.8, -0.5], [1.5, 0.7]]) rbox(g, 1, 0.9, 0.1, 0.1, b, x, 3.1, z > 0 ? 1.11 : -1.11);
  rbox(g, 1.6, 1.5, 1.5, 0.3, w, 2.6, 3.4, 0); rbox(g, 0.6, 0.7, 1.3, 0.2, pink, 3.5, 3.0, 0);
  for (const s of [-1, 1]) { rbox(g, 0.18, 0.18, 0.18, 0.05, b, 3.36, 3.75, s * 0.4); const horn = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.6, 6), std('#e8dcc0')); horn.position.set(2.3, 4.35, s * 0.55); g.add(horn); }
  for (const [x, z] of [[-1.5, -0.7], [-1.5, 0.7], [1.4, -0.7], [1.4, 0.7]]) rbox(g, 0.6, 1.8, 0.6, 0.12, w, x, 0.9, z);
  const chain = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.11, 8, 24), std('#ffcc33', 0.2, 1, { emissive: '#7a5200', emissiveIntensity: 0.4 })); chain.position.set(2.1, 2.7, 0); chain.rotation.y = Math.PI / 2; chain.rotation.x = 0.4; g.add(chain); g.userData.chain = chain;
  g.traverse((o) => (o.castShadow = true)); return g;
}
function frogMesh() {
  const g = new THREE.Group(); const gr = std('#3fbf3f', 0.5), dk = std('#2a8a2a', 0.6);
  rbox(g, 1.4, 0.8, 1.2, 0.3, gr, 0, 0.55, 0); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), gr); e.position.set(0.35, 1.05, s * 0.35); g.add(e); const p = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), std('#111', 0.2)); p.position.set(0.55, 1.1, s * 0.38); g.add(p); rbox(g, 0.9, 0.3, 0.4, 0.1, dk, -0.3, 0.2, s * 0.65); }
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.7), std('#1b5e1b')); mouth.position.set(0.71, 0.6, 0); g.add(mouth);
  g.traverse((o) => (o.castShadow = true)); g.scale.setScalar(1.3); return g;
}
function bank() {
  const g = new THREE.Group(); const m = std('#f2efe6', 0.6), gold = std('#ffcc33', 0.25, 1);
  rbox(g, 9, 0.8, 6, 0.1, m, 0, 0.4, 0); for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 5, 12), m); c.position.set(-3.6 + i * 1.8, 3.3, 2.4); c.castShadow = true; g.add(c); }
  rbox(g, 8, 5, 4, 0.1, std('#e3dccb', 0.7), 0, 3.3, -0.6); const roof = new THREE.Mesh(new THREE.ConeGeometry(6.2, 2.2, 3), m); roof.rotation.set(Math.PI / 2, 0, Math.PI / 2); roof.scale.set(1, 1.4, 0.55); roof.position.set(0, 6.9, 0.6); g.add(roof);
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.15, 24), gold); coin.rotation.x = Math.PI / 2; coin.position.set(0, 6.9, 2.95); g.add(coin);
  return g;
}
function yacht() {
  const g = new THREE.Group(); const hull = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.4, 1.6, 4, 1), std('#ffffff', 0.4)); hull.rotation.y = Math.PI / 4; hull.scale.set(2.6, 1, 1); hull.position.y = 0.6; g.add(hull);
  rbox(g, 4, 1.4, 2.4, 0.2, std('#1f5fe8', 0.4), -0.6, 2.1, 0); rbox(g, 2.4, 0.8, 2, 0.2, std('#ffffff', 0.4), -0.8, 3.2, 0);
  g.traverse((o) => (o.castShadow = true)); return g;
}
function hairPuff(color = '#111') { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1), std(color, 1)); m.position.set(0, 1.4, -0.05); return m; }

export default {
  duration: 112.98,
  setup(ctx) {
    base.setup(ctx);
    const { scene, makeCharacter, world } = ctx; const g = refs.g;
    // golden needle hidden in grandma's bun from the very first shot
    const pin = new THREE.Group(); const gold = std('#ffd34a', 0.15, 1, { emissive: '#ffb000', emissiveIntensity: 0.8 });
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.012, 1.6, 10), gold); pin.add(sh); const eye = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 8, 16), gold); eye.position.y = 0.85; eye.scale.y = 1.7; pin.add(eye);
    pin.position.set(0.15, 1.5, -0.4); pin.rotation.set(0.5, 0, -0.9); refs.granny.neck.add(pin);
    const sparkTex = canvasTex(THREE, 64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(1, 'rgba(255,190,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); c.fillStyle = '#fffbe0'; c.fillRect(30, 0, 4, 64); c.fillRect(0, 30, 64, 4); });
    X.pinSpark = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false })); X.pinSpark.position.set(0.3, 1.75, -0.45); refs.granny.neck.add(X.pinSpark);
    X.pin = pin; X.newPin = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.012, 1.6, 10), std('#c8cdd2', 0.2, 0.9)); X.newPin.position.copy(pin.position); X.newPin.rotation.copy(pin.rotation); refs.granny.neck.add(X.newPin);
    // extra characters
    X.man = makeCharacter(scene, { ...npcSpec(90), shirt: '#b5651d', shirtAccent: '#b5651d', pants: '#3b5998', hair: '#4a3420' });
    const beard = rbox(X.man.neck, 1.2, 0.7, 0.4, 0.15, std('#4a3420', 1), 0, 0.15, 0.45);
    X.kidMan = makeCharacter(scene, { ...npcSpec(90), shirt: '#b5651d', shirtAccent: '#b5651d', pants: '#3b5998', hair: '#4a3420' }); X.kidMan.root.scale.setScalar(0.62);
    X.girl = makeCharacter(scene, { skin: '#f3d2b3', shirt: '#9b30d9', shirtAccent: '#9b30d9', pants: '#9b30d9', shoes: '#5a3a2a', hair: '#6b3d1f', hood: false, face: 'smile', seed: 36 }); X.girl.root.scale.setScalar(0.62);
    X.neighbor = makeCharacter(scene, { ...npcSpec(91), shirt: '#2e86de', shirtAccent: '#2e86de' }); X.afro = hairPuff(); X.neighbor.neck.add(X.afro);
    X.soot = rbox(X.neighbor.neck, 1.28, 1.2, 0.05, 0.05, new THREE.MeshStandardMaterial({ color: '#1c1c1c', transparent: true, opacity: 0.55 }), 0, 0.62, 0.63);
    X.workers = []; for (let i = 0; i < 10; i++) X.workers.push(makeCharacter(scene, npcSpec(100 + i)));
    X.kids = []; for (let i = 0; i < 4; i++) { const k = makeCharacter(scene, npcSpec(120 + i)); k.root.scale.setScalar(0.7); const bp = rbox(k.torso, 1.4, 1.5, 0.6, 0.15, std(['#e74c3c', '#3498db', '#f1c40f', '#2ecc71'][i], 0.7), 0, 1.0, -0.8); X.kids.push(k); }
    X.suits = []; for (let i = 0; i < 4; i++) { const s = makeCharacter(scene, { ...npcSpec(130 + i), shirt: '#2c3e50', shirtAccent: '#2c3e50', pants: '#2c3e50' }); rbox(s.torso, 0.3, 1.4, 0.05, 0.03, std('#c0392b'), 0, 1.2, 0.53); X.suits.push(s); }
    X.hats = []; for (let i = 0; i < 4; i++) { const h = partyHat(['#ff4d6d', '#ffd166', '#06d6a0', '#8338ec'][i]); h.position.set(0.1, 1.3, 0); X.workers[i].neck.add(h); X.hats.push(h); }
    // tools for characters
    X.tools = new Map(); const give = (ch, kind) => { const t = tool(kind); t.visible = false; ch.armR.knee.add(t); X.tools.set(ch.root.uuid + kind, t); };
    for (const ch of [refs.boy, X.man, X.kidMan, refs.granny, X.girl, ...X.workers, ...X.kids, ...X.suits]) { give(ch, 'fork'); give(ch, 'boot'); give(ch, 'straw'); give(ch, 'tweezers'); give(ch, 'nozzle'); }
    X.showTool = (ch, kind) => { const t = X.tools.get(ch.root.uuid + kind); if (t) t.visible = true; };
    // farm: cow, bank, golden pond + yacht; shop; dynamite; house with a hole; frog Kevin
    X.cow = cowMesh(); X.cow.position.set(H + 30, 0, -36); X.cow.rotation.y = Math.PI; g.add(X.cow);
    X.bank = bank(); X.bank.position.set(H + 40, 0, -46); X.bank.rotation.y = -0.4; g.add(X.bank);
    X.pond = new THREE.Mesh(new THREE.CircleGeometry(12, 40), new THREE.MeshStandardMaterial({ color: '#4fc3f7', roughness: 0.05, metalness: 0.3, emissive: '#0a6f9f', emissiveIntensity: 0.4 })); X.pond.rotation.x = -Math.PI / 2; X.pond.position.set(H + 72, 0.06, -40); g.add(X.pond);
    X.yacht = yacht(); X.yacht.position.set(H + 72, 0, -40); X.yacht.rotation.y = 0.5; g.add(X.yacht);
    X.stall = new THREE.Group(); X.stall.position.set(H - 30, 0, -34); g.add(X.stall);
    rbox(X.stall, 9, 2.6, 2.6, 0.1, std('#a0703c'), 0, 1.3, 0); for (const sx of [-4.2, 4.2]) rbox(X.stall, 0.3, 6.5, 0.3, 0.05, std('#7a5230'), sx, 3.2, 1.2);
    const awn = canvasTex(THREE, 128, 32, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#e74c3c' : '#fdf2e9'; c.fillRect(i * 16, 0, 16, 32); } }); const aw = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.2, 3.4), new THREE.MeshStandardMaterial({ map: awn })); aw.position.set(0, 6.5, 0.6); aw.rotation.x = 0.25; X.stall.add(aw);
    for (let i = 0; i < 4; i++) { const f = tool('fork'); f.position.set(-3 + i * 0.6, 6.0, -0.6); X.stall.add(f); } const vac = rbox(X.stall, 1.4, 1.4, 1.2, 0.3, std('#d63031', 0.4), 2.2, 3.3, 0); const tw = tool('tweezers'); tw.position.set(0.6, 3.8, 0.6); X.stall.add(tw);
    X.vacBody = new THREE.Group(); rbox(X.vacBody, 1.3, 1.3, 1.1, 0.3, std('#d63031', 0.4), 0, 0.65, 0); g.add(X.vacBody);
    X.dyn = new THREE.Group(); for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.6, 10), std('#d12b2b', 0.5)); d.position.set(-0.25 + i * 0.25, 0.8, 0); X.dyn.add(d); } const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 4), std('#222')); fuse.position.set(0, 1.9, 0); X.dyn.add(fuse); X.dyn.position.set(H - 22, 0, -46); g.add(X.dyn);
    X.boom = new THREE.Group(); X.boom.position.set(H - 22, 1, -46); g.add(X.boom); X.puffs = []; for (let i = 0; i < 18; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color: i < 6 ? '#ffb03a' : '#7d7d7d', emissive: i < 6 ? '#ff6a00' : '#000', emissiveIntensity: 1, transparent: true, opacity: 0.85 })); X.boom.add(p); X.puffs.push([p, i]); }
    X.holeHouse = house(g, H - 40, -30, '#ffd43b', '#c0392b', 1.1); const hole = new THREE.Mesh(new THREE.CircleGeometry(1.1, 16), new THREE.MeshBasicMaterial({ color: '#1a1208' })); hole.position.set(0, 5.6, 1.1); hole.rotation.x = -0.55; X.holeHouse.add(hole);
    X.frog = frogMesh(); g.add(X.frog);
    X.terrarium = new THREE.Group(); const glassT = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 1.8), new THREE.MeshStandardMaterial({ color: '#dff6ff', transparent: true, opacity: 0.25, roughness: 0.05 })); glassT.position.y = 0.9; X.terrarium.add(glassT); rbox(X.terrarium, 2.6, 0.2, 1.8, 0.05, std('#8a5a2b'), 0, 0.1, 0); const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), std('#2f9e44')); leaf.position.set(0.6, 0.5, 0); X.terrarium.add(leaf); X.terrarium.position.set(H + 6, 2.6, -30); g.add(X.terrarium);
    rbox(g, 4, 2.4, 2.4, 0.1, std('#a0703c'), H + 6, 1.2, -30);
    X.cake = cake(g, H + 8, 0, -44, 4);
    X.coinFx = coins(g, 260, 5);
    Object.assign(world.moods, {
      hayDusk: { top: '#4a3a7a', mid: '#e0805a', hor: '#ffc07a', fog: '#e8a87a', fogNear: 100, fogFar: 480, sun: '#ffb070', sunI: 2.4, hemiSky: '#ffd0a0', hemiGround: '#8a5a1a', hemiI: 1.2, lamp: 0, exposure: 1.02 },
      hayNight: { top: '#0b1030', mid: '#1c2450', hor: '#3a3a6a', fog: '#1c2040', fogNear: 80, fogFar: 400, sun: '#9fb0ff', sunI: 0.8, hemiSky: '#6a7ab8', hemiGround: '#2a2010', hemiI: 0.7, lamp: 0, exposure: 1.0 },
      goldDream: { top: '#ffcf5a', mid: '#ffe08a', hor: '#fff1c0', fog: '#ffe6a0', fogNear: 100, fogFar: 480, sun: '#fff0c0', sunI: 3.2, hemiSky: '#fff2c8', hemiGround: '#d9a536', hemiI: 1.6, lamp: 0, exposure: 1.08 },
    });
  },
  update(t, ctx, shot) {
    const hide = [X.man, X.kidMan, X.girl, X.neighbor, ...X.workers, ...X.kids, ...X.suits];
    hide.forEach((c) => { c.root.visible = false; c.setFace(c.spec.face); });
    for (const tl of X.tools.values()) tl.visible = false;
    X.hats.forEach((h) => (h.visible = false)); X.afro.visible = false; X.soot.visible = false;
    X.frog.visible = false; X.vacBody.visible = false; X.yacht.visible = true; X.boom.visible = false; X.dyn.visible = false; X.cake.visible = false;
    X.pin.visible = !shot.newPin; X.newPin.visible = !!shot.newPin; X.pinSpark.visible = !shot.newPin; X.pinSpark.scale.setScalar((shot.bigSpark ? 1.4 : 0.35) * (0.6 + 0.4 * Math.abs(Math.sin(t * 5))));
    refs.mound.scale.y = 0.95; refs.moundStraws.scale.y = 1; refs.mound.visible = true; refs.moundStraws.visible = true;
    X.pond.material.color.set(shot.goldPond ? '#ffc93a' : '#4fc3f7'); X.pond.material.emissive.set(shot.goldPond ? '#a86a00' : '#0a6f9f'); X.pond.material.metalness = shot.goldPond ? 0.9 : 0.3;
    X.cow.userData.chain.visible = t > 38;
    if (shot.coins) X.coinFx(t, shot.coins, 30, 1.2); else X.coinFx(-999, [0, -80, 0], 1, 0);
    base.update(t, ctx, shot);
    if (shot.moodFn) { const [a, b, k] = shot.moodFn(t - shot.start); ctx.world.applyMood(a, b, k, ctx.renderer); }
    X.cake.userData.update && X.cake.userData.update(t);
  },
  overlay(t, shot) {
    const o = { black: 0, white: 0, red: 0, old: shot.old ? 1 : 0 };
    if (t < 0.1) o.white = 1 - t / 0.1;
    const fl = (a, d, amt) => (t >= a && t < a + d ? (1 - (t - a) / d) * amt : 0);
    o.white = Math.max(o.white, fl(4.7, 0.3, 0.8), fl(50.2, 0.35, 1), fl(96.3, 0.3, 0.8), fl(108.8, 0.2, 0.5));
    if (t > 112.75) o.black = clamp((t - 112.75) / 0.23);
    return o;
  },
  shots: buildShots(),
};

function buildShots() {
  const sh = []; const D = DIG;
  const add = (start, end, mood, from, to, fov, fovTo, act, more = {}) => sh.push({ start, end, mood, from: { pos: from[0], look: from[1] }, to: { pos: to[0], look: to[1] }, fov, fovTo: fovTo ?? fov, act, ...more });
  const G = () => refs.granny, B = () => refs.boy;
  const dig = (ch, t, ph = 0, kind = 'shovel') => { ch.pose({ t, crouch: 0.3 }); const s = Math.sin(t * 7 + ph); ch.armR.pivot.rotation.set(-1.0 + s * 0.8, 0, -0.2); ch.armL.pivot.rotation.set(-1.2 + s * 0.7, 0, 0.3); ch.armR.knee.rotation.x = -0.4; ch.torso.rotation.x = 0.35 + s * 0.15; if (kind === 'shovel') refs.shovels.forEach(([c, sv]) => { if (c === ch) sv.visible = true; }); else X.showTool(ch, kind); };
  const crowd = (t, list, face = 'determined', kind = 'shovel', spacing = 2.8) => list.forEach((ch, i) => { place(ch, D[0] - (list.length - 1) * spacing / 2 + i * spacing, -0.4 * (i % 2), D[2] - (i % 3) * 2.2); faceTo(ch, D[0] + (i - list.length / 2) * 1.5, -70); ch.setFace(face); dig(ch, t, i * 1.3, kind); });
  const sad = (ch, t) => { ch.setFace('sad'); ch.pose({ t, sit: 1, headPitch: 0.4 }); ch.armL.pivot.rotation.set(-0.6, 0, 0.3); ch.armR.pivot.rotation.set(-0.6, 0, -0.3); };
  const talk = (ch, t, face = 'smile') => { ch.setFace(face); ch.pose({ t, headYaw: Math.sin(t * 2) * 0.12 }); ch.armR.pivot.rotation.set(-0.9 + Math.sin(t * 5) * 0.25, 0, -0.3); ch.armR.knee.rotation.x = -0.9; };
  const grannyAt = (t, face = 'smile') => { place(G(), D[0] + 2, 0, D[2] + 12, FWD - 0.3); G().setFace(face); G().pose({ t }); };
  const W = () => X.workers;

  // 0.00 "Dans cette ville…" — grandma in the village (the needle already shines in her bun)
  add(0, 1.05, 'hayDay', [[H + 3.5, 5.2, -21], [H + 2, 5.6, -30]], [[H + 4.5, 7, -16], [H, 12, -60]], 50, 52, (lt, t) => { grannyAt(t); W().slice(0, 4).forEach((f, i) => { place(f, H - 6 + i * 4.5, 0, -40 - i * 2); faceTo(f, H, -120); f.pose({ t: t + i, headPitch: -0.4 }); }); }, { ease: easeOut });
  // 1.00 "Tout le monde cherche la même chose :"
  add(1.05, 2.95, 'hayDay', [[H + 12, 9, -22], [H, 3, -46]], [[H - 10, 8, -24], [H, 3, -46]], 52, 52, (lt, t) => crowd(t, [B(), ...W().slice(0, 7)]));
  // 3.10 "une aiguille en or cachée…" — dive into the haystack, 4.7 reveal "…au milieu de 5 millions de brins de paille"
  add(2.95, 4.7, 'hayIn', [[H + 400, 20, 70], [H + 400, 20, -40]], [[H + 400, 20, -12], [H + 400, 20, -60]], 60, 54, null, { ease: easeIn, shake: 0.12 });
  add(4.7, 7.0, 'hayIn', [[H + 400, 20.5, -47], [H + 400, 20, -60]], [[H + 401.8, 20.6, -51], [H + 400, 20, -60]], 50, 44, (lt, t) => { refs.needle.rotation.set(0, t * 0.8, 0.5); refs.fx[0](t, [H + 400, 20, -55], 12, 0.5); });
  // 7.20 "sa valeur est tellement énorme…" (scale tips) / 9.0 "…rendre toute la ville millionnaire" (coin rain)
  add(7.0, 9.0, 'hayWarm', [[H + 824, 10, 12], [H + 800, 8.5, 0]], [[H + 819, 11, 15], [H + 800, 8.5, 0]], 50, 50, (lt) => { const k = easeOut(clamp((lt - 0.2) / 0.7)); refs.beam.rotation.z = -k * 0.32; refs.panA.rotation.z = k * 0.32; refs.panB.rotation.z = k * 0.32; }, { impact: { at: 7.9, dur: 0.35, amt: 0.2 } });
  add(9.0, 11.45, 'goldDream', [[H, 14, 34], [H, 6, 0]], [[H + 6, 9, 22], [H, 5, -4]], 52, 50, (lt, t) => { [B(), G(), ...W().slice(0, 8)].forEach((c, i) => { place(c, H - 12 + i * 2.7, 0, 2 + (i % 3) * 2.5); faceTo(c, H + 6, 22); c.setFace('cheer'); c.pose({ t }); const s = Math.sin(t * 10 + i); c.armL.pivot.rotation.set(-2.9 + s * 0.2, 0, -0.3); c.armR.pivot.rotation.set(-2.9 - s * 0.2, 0, 0.3); c.root.position.y += Math.max(0, s) * 0.5; }); }, { coins: [H, 0, 4] });
  // 11.75 "Pourtant…" 12.66 "personne ne l'a encore retrouvée."
  add(11.45, 14.6, 'hayDusk', [[H + 6, 4, -24], [H, 2.5, -40]], [[H + 3, 3.4, -28], [H, 2.5, -40]], 46, 42, (lt, t) => { [B(), ...W().slice(0, 5)].forEach((c, i) => { place(c, H - 7 + i * 2.8, 0, -40 + (i % 2) * 1.5, FWD + (i - 2) * 0.15); sad(c, t + i); }); });
  // 14.94 "Regarde cet homme."
  add(14.6, 16.05, 'hayDay', [[H + 5, 5.5, -48.5], [H - 1, 4.2, -42]], [[H + 2, 5.0, -47.5], [H - 1, 4.4, -42]], 44, 38, (lt, t) => { place(X.man, H - 1, 0, -42); faceTo(X.man, H + 1, -48); dig(X.man, t, 0); X.man.setFace('determined'); });
  // 16.22 "Il a commencé ses recherches à 9 ans."  (old-film flashback)
  add(16.05, 18.05, 'hayDay', [[H + 3, 3.6, -34], [H - 1, 2.6, -42]], [[H + 1.5, 3.2, -36.5], [H - 1, 2.6, -42]], 44, 40, (lt, t) => { place(X.kidMan, H - 1, 0, -42); faceTo(X.kidMan, H + 2, -34); X.kidMan.setFace('smile'); dig(X.kidMan, t, 0); }, { old: true });
  // 18.25 "Aujourd'hui, il en a 41."
  add(18.05, 20.35, 'hayDay', [[H + 1.5, 5.2, -36.5], [H - 1, 4.8, -42]], [[H + 1, 5.0, -38], [H - 1, 4.85, -42]], 38, 34, (lt, t) => { place(X.man, H - 1, 0, -42); faceTo(X.man, H + 1.5, -36.5); X.man.setFace('sad'); X.man.pose({ t, headPitch: 0.2 }); X.man.torso.rotation.x = 0.2; });
  // 20.50 "…et son plus grand exploit reste d'avoir retrouvé une vieille botte."
  add(20.35, 23.65, 'hayDay', [[H + 4, 4, -33], [H - 1, 5, -42]], [[H + 2.5, 3.6, -35], [H - 1, 5.4, -42]], 46, 42, (lt, t) => { place(X.man, H - 1, 0, -42); faceTo(X.man, H + 3, -34); X.man.setFace(lt > 1.2 ? 'smile' : 'neutral'); X.man.pose({ t }); const up = ramp(lt, 0.8, 1.3); X.man.armR.pivot.rotation.set(-1.2 - 1.6 * up, 0, -0.1); X.man.armR.knee.rotation.x = -0.4 * (1 - up); X.showTool(X.man, 'boot'); });
  // 23.91 "Je m'appelle …" — the narrator
  add(23.65, 25.75, 'hayDay', [[H + 1.6, 5.2, -33], [H + 1, 4.7, -38]], [[H + 1.3, 5.0, -34.5], [H + 1, 4.75, -38]], 38, 34, (lt, t) => { place(B(), H + 1, 0, -38); faceTo(B(), H + 1.6, -33); B().setFace('smile'); B().pose({ t }); B().armR.pivot.rotation.set(-2.8, 0, 0.3 + Math.sin(t * 9) * 0.3); B().armR.knee.rotation.x = -0.3; });
  // 25.88 "Chercher dans le foin est devenu un véritable métier."
  add(25.75, 28.4, 'hayDay', [[H - 26, 20, -10], [H, 2, -44]], [[H + 22, 16, -14], [H, 2, -44]], 52, 52, (lt, t) => crowd(t, W(), 'determined', 'fork', 2.6));
  // 28.63 "Les habitants travaillent avant l'école," / 30.45 "après le travail" / 31.44 "et même pendant les fêtes."
  add(28.4, 30.4, 'hayDay', [[H + 3, 3.2, -32], [H, 2.4, -42]], [[H - 2, 3.0, -33], [H, 2.4, -42]], 46, 46, (lt, t) => crowd(t, X.kids, 'determined', 'shovel', 2.2));
  add(30.4, 31.4, 'hayDusk', [[H - 3, 4.4, -33], [H, 3.8, -42]], [[H - 1.5, 4.2, -34], [H, 3.8, -42]], 46, 46, (lt, t) => crowd(t, X.suits, 'sad', 'fork', 2.6));
  add(31.4, 32.85, 'hayDay', [[H + 4, 4.4, -33], [H + 1, 3.6, -42]], [[H + 2, 4.0, -34], [H + 1, 3.6, -42]], 46, 46, (lt, t) => { crowd(t, W().slice(0, 4), 'cheer', 'shovel', 2.6); X.hats.forEach((h) => (h.visible = true)); X.cake.visible = true; });
  // 33.03 "Le principe est simple."
  add(32.85, 34.2, 'hayDay', [[H + 1.4, 5.0, -33.4], [H + 1, 4.9, -38]], [[H + 1.2, 4.9, -34.4], [H + 1, 4.95, -38]], 36, 32, (lt, t) => { place(B(), H + 1, 0, -38); faceTo(B(), H + 1.4, -33.4); B().setFace('smirk'); B().pose({ t }); B().armR.pivot.rotation.set(-1.9, 0, -0.2); B().armR.knee.rotation.x = -0.6; X.showTool(B(), 'straw'); });
  // 34.33 "Chaque brin de paille retiré rapporte une pièce lorsqu'on le donne à notre vache."
  add(34.2, 38.2, 'hayDay', [[H + 24, 5.5, -22], [H + 28, 3.5, -36]], [[H + 25, 5, -26], [H + 28, 3.4, -36]], 46, 42, (lt, t) => {
    place(B(), H + 25.5, 0, -32.5); faceTo(B(), H + 30, -36); B().setFace('smile'); B().pose({ t }); const f = ramp(lt, 0.4, 1.0); B().armR.pivot.rotation.set(-1.4 - f * 0.2, 0, -0.2); X.showTool(B(), 'straw');
    X.cow.rotation.y = Math.PI - 0.5; X.cow.position.y = Math.abs(Math.sin(t * 6)) * 0.08 * (lt > 1.1 ? 1 : 0);
    const c = X.coinFx; if (lt > 1.6) c(t * 0.4, [H + 27, -8, -34], 2, 0.6);
  });
  // 38.44 "Elle en a déjà mangé deux millions et possède désormais sa propre banque…" / 40.3 "…et même un yacht."
  add(38.2, 40.3, 'hayDay', [[H + 30, 6, -24], [H + 34, 4, -42]], [[H + 26, 7, -22], [H + 36, 5, -44]], 50, 50, (lt, t) => { X.cow.rotation.y = Math.PI - 0.3; }, { coins: [H + 36, -2, -40] });
  add(40.3, 42.6, 'hayDay', [[H + 60, 6, -18], [H + 72, 2.5, -40]], [[H + 64, 5, -22], [H + 72, 3, -40]], 48, 44, (lt, t) => { X.yacht.position.set(H + 72 + Math.sin(t * 0.6) * 2, Math.sin(t * 2) * 0.12, -40); X.cow.userData.saved = X.cow.userData.saved || X.cow.position.clone(); X.cow.position.set(X.yacht.position.x - 0.5, 2.2 + X.yacht.position.y, -40); X.cow.rotation.y = 0.5 + Math.PI; }, { after: true });
  // 42.87 "Avec cet argent, on peut acheter du matériel."
  add(42.6, 45.4, 'hayDay', [[H - 35, 5.5, -25], [H - 29, 3.8, -33]], [[H - 34, 5.2, -27], [H - 29, 3.8, -33]], 46, 42, (lt, t) => { X.cow.position.set(H + 30, 0, -36); place(B(), H - 28, 0, -30.5); faceTo(B(), H - 30, -34); B().setFace('cheer'); B().pose({ t }); B().armR.pivot.rotation.set(-1.5, 0, -0.3); place(W()[5], H - 31, 0, -36.5, 0); W()[5].setFace('smile'); talk(W()[5], t); });
  // 45.59 "Certains utilisent des fourches," / 47.20 "d'autres des aspirateurs."
  add(45.4, 47.1, 'hayDay', [[H + 5, 4, -34], [H, 3, -44]], [[H + 3, 4.4, -36], [H, 3, -44]], 46, 46, (lt, t) => { place(W()[1], H, 0, -42); faceTo(W()[1], H, -70); W()[1].setFace('determined'); dig(W()[1], t, 0, 'fork'); refs.fx[0](t, [H, 4, -46], 10, 2.5); });
  add(47.1, 48.6, 'hayDay', [[H - 3, 3.6, -34], [H, 3, -44]], [[H - 2, 3.4, -35.5], [H, 3, -44]], 46, 46, (lt, t) => { const w = W()[2]; place(w, H, 0, -42); faceTo(w, H, -70); w.setFace('determined'); w.pose({ t, crouch: 0.2 }); w.armR.pivot.rotation.set(-1.0 + Math.sin(t * 4) * 0.2, 0, -0.1); X.showTool(w, 'nozzle'); X.vacBody.visible = true; X.vacBody.position.set(H + 1.6, 0, -40.5); refs.fx[0](t * 3, [H + 0.5, 1.5, -45], 4, 4); });
  // 48.84 "Mon voisin a même tenté la dynamite." (boom at 50.2)
  add(48.6, 50.75, 'hayDay', [[H - 14, 4, -34], [H - 21, 2.5, -45]], [[H - 13, 4.5, -32], [H - 21, 3, -45]], 48, 50, (lt, t) => {
    const n = X.neighbor; X.dyn.visible = lt < 1.6; const run = ramp(lt, 0.5, 1.5); place(n, lerp(H - 21, H - 15, run), 0, lerp(-44, -37, run)); faceTo(n, lt < 0.5 ? H - 22 : H - 10, lt < 0.5 ? -46 : -30); n.setFace(lt > 0.5 ? 'scared' : 'smirk'); n.pose({ t, run: lt > 0.5 ? 1 : 0, phase: t * 12, crouch: lt < 0.5 ? 0.6 : 0 });
    if (lt > 1.6) { X.boom.visible = true; const k = clamp((lt - 1.6) / 0.6); X.puffs.forEach(([p, i]) => { const a = i * 2.39, el = (i % 4) * 0.35; p.position.set(Math.cos(a) * k * (4 + i % 3), Math.sin(el) * k * 6 + k * 2, Math.sin(a) * k * (4 + i % 3)); p.scale.setScalar(1 + k * (2 + (i % 3))); p.material.opacity = 0.85 * (1 - k * 0.5); }); refs.fx[0](t * 4, [H - 22, 5, -46], 14 * k + 2, 5); }
  }, { impact: { at: 50.2, dur: 0.6, amt: 0.5 } });
  // 50.99 "Disons simplement qu'il a maintenant un nouveau look…" / 53.43 "…et un trou dans le toit."
  add(50.75, 53.2, 'hayDay', [[H - 18, 5.2, -36.5], [H - 19, 4.8, -41]], [[H - 18.3, 5.0, -37.5], [H - 19, 4.85, -41]], 38, 34, (lt, t) => { const n = X.neighbor; place(n, H - 19, 0, -41); faceTo(n, H - 18, -36.5); n.setFace('shocked'); n.pose({ t }); X.afro.visible = true; X.soot.visible = true; refs.fx[0](t, [H - 19, 7, -41], 3, 0.3); });
  add(53.2, 54.5, 'hayDay', [[H - 34, 9, -20], [H - 40, 5.5, -30]], [[H - 36, 8, -22], [H - 40, 5.5, -30]], 46, 44, (lt, t) => { refs.fx[0](t, [H - 40, 6, -29], 4, 1); });
  // 54.76 "Mais mon problème est ailleurs." / 56.27 "Je ne possède qu'une pince à épiler"
  add(54.5, 56.05, 'hayDay', [[H + 1.4, 5.0, -33.4], [H + 1, 4.9, -38]], [[H + 1.2, 4.95, -34.2], [H + 1, 4.9, -38]], 36, 32, (lt, t) => { place(B(), H + 1, 0, -38); faceTo(B(), H + 1.4, -33.4); B().setFace('worried'); B().pose({ t, headPitch: 0.15 }); });
  add(56.05, 57.8, 'hayDay', [[H + 2.8, 4.4, -33.2], [H + 1.0, 3.4, -37.6]], [[H + 2.4, 4.2, -34.0], [H + 1.0, 3.4, -37.6]], 46, 42, (lt, t) => { place(B(), H + 1, 0, -38); faceTo(B(), H + 1.6, -35); B().setFace('sad'); B().pose({ t }); B().armR.pivot.rotation.set(-1.6, 0, -0.1); B().armR.knee.rotation.x = -0.8; X.showTool(B(), 'tweezers'); });
  // 57.94 "…et je n'arrive à déplacer que 9 brins par jour."
  add(57.8, 60.1, 'hayDay', [[H + 4.5, 4.6, -35.5], [H + 1, 3.0, -41]], [[H + 3.5, 4.3, -36.8], [H + 1, 3.0, -41]], 44, 40, (lt, t) => { place(B(), H + 1, 0, -41); faceTo(B(), H + 1, -70); B().setFace('worried'); B().pose({ t, crouch: 0.6 }); B().armR.pivot.rotation.set(-0.9 + Math.sin(t * 1.5) * 0.15, 0, -0.1); X.showTool(B(), 'tweezers'); }, { moodFn: (lt) => ['hayDay', 'hayDusk', ramp(lt, 0, 2.2)] });
  // 60.24 "Et pour compliquer les choses," / 61.55 "ma grenouille Kevin a disparu."
  add(60.1, 61.45, 'hayDay', [[H + 1.2, 5.0, -33.6], [H + 1, 4.9, -38]], [[H + 1.1, 4.95, -34.6], [H + 1, 4.9, -38]], 36, 32, (lt, t) => { place(B(), H + 1, 0, -38); faceTo(B(), H + 1.2, -33.6); B().setFace('worried'); B().pose({ t }); B().armL.pivot.rotation.set(-1.2, 0, 0.6); B().armL.knee.rotation.x = -1.8; });
  add(61.45, 63.75, 'hayDay', [[H + 7, 5.5, -20], [H + 7, 3.8, -29.5]], [[H + 7, 5.2, -22], [H + 7, 3.8, -29.5]], 48, 44, (lt, t) => { place(B(), H + 8.4, 0, -28, FWD - 0.6); B().setFace('shocked'); B().pose({ t }); B().armL.pivot.rotation.set(-2.2, 0, 0.6); B().armR.pivot.rotation.set(-2.2, 0, -0.6); B().armL.knee.rotation.x = -2.2; B().armR.knee.rotation.x = -2.2; }, { impact: { at: 62.6, dur: 0.3, amt: 0.1 } });
  // 63.86 "Maintenant je dois chercher deux trésors : une aiguille en or…" / 66.92 "…et une grenouille qui saute partout."
  add(63.75, 66.8, 'hayDay', [[H - 6, 6, -30], [H + 1, 2.5, -44]], [[H + 6, 6, -31], [H + 1, 2.5, -44]], 48, 48, (lt, t) => { place(B(), H + 1, 0, -42); faceTo(B(), H + 1, -70); dig(B(), t, 0); B().setFace('determined'); });
  add(66.8, 68.65, 'hayDay', [[H + 10, 4, -32], [H + 2, 2, -42]], [[H + 4, 4, -30], [H - 4, 2, -42]], 48, 48, (lt, t) => {
    const k = lt * 2.2; const a = Math.floor(k), f = k - a; X.frog.visible = true; X.frog.position.set(H + 6 - k * 3.5, Math.sin(f * Math.PI) * 2.5, -42 + Math.sin(a * 2) * 2); X.frog.rotation.y = Math.PI;
    place(B(), X.frog.position.x + 5, 0, -40.5); faceTo(B(), X.frog.position.x, X.frog.position.z); B().setFace('worried'); B().pose({ t, run: 1, phase: t * 12 }); B().armL.pivot.rotation.set(-1.5, 0, 0); B().armR.pivot.rotation.set(-1.5, 0, 0);
  });
  // 68.91 "Après des années sans résultat, toute la ville a décidé de faire une dernière tentative collective."
  add(68.65, 73.55, 'hayDay', [[H + 40, 40, 30], [H, 4, -40]], [[H + 18, 22, 6], [H, 4, -44]], 54, 52, (lt, t) => { const all = [B(), G(), X.man, X.neighbor, ...W(), ...X.suits]; all.forEach((c, i) => { const z = lerp(10, -36, clamp(lt / 4.5)) - (i % 4) * 2.5; place(c, H - 14 + (i % 8) * 4, 0, z - Math.floor(i / 8) * 4); faceTo(c, H, -120); c.setFace('determined'); c.pose({ t: t + i, walk: lt < 4.5 ? 1 : 0, phase: t * 7 + i }); refs.shovels.forEach(([ch, sv]) => { if (ch === c) sv.visible = true; }); X.showTool(c, 'fork'); }); });
  // 73.76 "Pendant trois jours," 74.82 "nous avons retourné chaque brin de paille." — time-lapse: day/night, the haystack shrinks
  add(73.55, 76.6, 'hayDay', [[H + 60, 50, 50], [H, 10, -100]], [[H + 50, 44, 40], [H, 6, -100]], 56, 56, (lt, t) => { const k = clamp(lt / 3.0); refs.mound.scale.y = 0.95 * (1 - k * 0.97); refs.moundStraws.scale.y = 1 - k * 0.97; const all = [B(), G(), X.man, X.neighbor, ...W(), ...X.suits]; all.forEach((c, i) => { place(c, H - 30 + (i % 10) * 6, 0, -50 - Math.floor(i / 10) * 5 - k * 30); faceTo(c, H, -120); dig(c, t * 3, i); }); refs.fx[0](t * 3, [H, 10, -80], 60, 4); },
    { moodFn: (lt) => { const c = (lt * 1.0) % 1; return c < 0.5 ? ['hayDay', 'hayNight', smooth(c * 2)] : ['hayNight', 'hayDay', smooth((c - 0.5) * 2)]; } });
  // 76.82 "Finalement…" 77.58 "il n'y avait plus de paille." 79.3–83.5 nothing… only Kevin
  add(76.6, 79.15, 'hayDay', [[H, 30, 10], [H, 0, -100]], [[H, 22, -20], [H, 0, -110]], 54, 54, (lt, t) => { refs.mound.visible = false; refs.moundStraws.visible = false; const all = [B(), G(), X.man, X.neighbor, ...W()]; all.forEach((c, i) => { place(c, H - 25 + i * 3.6, 0, -95 + (i % 3) * 4); faceTo(c, H, -120); c.setFace('shocked'); c.pose({ t: t + i, headPitch: 0.3 }); }); });
  add(79.15, 81.8, 'hayDay', [[H + 4, 4, -88], [H, 2.5, -98]], [[H + 2, 3.6, -91], [H, 2, -98]], 46, 42, (lt, t) => { refs.mound.visible = false; refs.moundStraws.visible = false; [X.man, W()[0], W()[1]].forEach((c, i) => { place(c, H - 3 + i * 3, 0, -98); faceTo(c, H, -110); c.setFace('worried'); c.pose({ t, crouch: 0.5 }); c.armR.pivot.rotation.set(-0.8, 0, 0); }); });
  add(81.8, 83.75, 'hayDay', [[H + 2.5, 2.2, -94], [H, 1, -98.5]], [[H + 1.8, 1.8, -95.5], [H, 1, -98.5]], 44, 40, (lt, t) => { refs.mound.visible = false; refs.moundStraws.visible = false; X.frog.visible = true; const j = Math.max(0, Math.sin(clamp(lt / 0.6) * Math.PI)); X.frog.position.set(H, j * 1.5, -98.5); X.frog.rotation.y = -Math.PI / 2 - 0.3; });
  // 83.96 "Tout le monde était déçu."
  add(83.75, 85.15, 'hayDusk', [[H + 6, 5, -84], [H, 3, -96]], [[H + 4, 4.5, -87], [H, 3, -96]], 48, 48, (lt, t) => { refs.mound.visible = false; refs.moundStraws.visible = false; [B(), X.man, X.neighbor, ...W().slice(0, 5)].forEach((c, i) => { place(c, H - 9 + i * 2.6, 0, -96 + (i % 2) * 2, FWD); sad(c, t + i); }); });
  // 85.31 "C'est alors que ma grand-mère m'a fait un câlin," 87.41 "…et j'ai remarqué un objet brillant dans ses cheveux."
  add(85.15, 87.35, 'hayDusk', [[H + 4, 5.5, -88], [H, 4.2, -95]], [[H + 3, 5.2, -90], [H, 4.4, -95]], 44, 40, (lt, t) => { refs.mound.visible = false; refs.moundStraws.visible = false; place(B(), H - 0.8, 0, -95, Math.PI / 2 + 0.6); B().setFace('sad'); B().pose({ t }); place(G(), H + 0.9, 0, -95.4, -Math.PI / 2 + 0.3); G().setFace('smile'); G().pose({ t }); for (const c of [B(), G()]) { c.armL.pivot.rotation.set(-1.4, 0, 0.6); c.armR.pivot.rotation.set(-1.4, 0, -0.6); c.armL.knee.rotation.x = -0.9; c.armR.knee.rotation.x = -0.9; } });
  add(87.35, 89.75, 'hayDusk', [[H + 1.6, 7.2, -92.4], [H + 0.9, 6.6, -95.0]], [[H + 1.3, 6.95, -93.2], [H + 0.9, 6.6, -95.0]], 36, 30, (lt, t) => { refs.mound.visible = false; refs.moundStraws.visible = false; place(G(), H + 0.9, 0, -95.4, 0); G().setFace('smile'); G().pose({ t }); }, { bigSpark: true });
  // 89.97 "Je lui ai demandé ce que c'était." / 91.65 "Elle m'a répondu :" 92.74 "Oh, cette vieille épingle !"
  add(89.75, 91.5, 'hayDusk', [[H - 4, 5.2, -92], [H, 4.6, -95.4]], [[H - 3.2, 5.1, -92.6], [H, 4.6, -95.4]], 42, 40, (lt, t) => { refs.mound.visible = false; refs.moundStraws.visible = false; place(B(), H - 1.6, 0, -94.6); faceTo(B(), H + 0.9, -95.4); B().setFace('shocked'); B().pose({ t, point: 1 }); place(G(), H + 0.9, 0, -95.4); faceTo(G(), H - 1.6, -94.6); G().pose({ t }); });
  add(91.5, 94.15, 'hayDusk', [[H + 0.4, 5.2, -91.6], [H + 0.9, 4.8, -95.4]], [[H + 0.6, 5.1, -92.5], [H + 0.9, 4.85, -95.4]], 38, 34, (lt, t) => { refs.mound.visible = false; refs.moundStraws.visible = false; place(G(), H + 0.9, 0, -95.4, FWD - 0.2); G().setFace(lt > 1.2 ? 'laugh' : 'smile'); G().pose({ t }); G().armR.pivot.rotation.set(-2.6, 0, 0.5); G().armR.knee.rotation.x = -1.4; if (lt > 1.2) G().torso.rotation.x = -0.15 + Math.sin(t * 14) * 0.05; });
  // 94.23 "Je l'ai trouvée dans le foin quand j'étais petite." (flashback)
  add(94.15, 96.3, 'hayDay', [[H + 3, 3, -34], [H, 2, -42]], [[H + 1.6, 2.6, -36.5], [H, 1.8, -42]], 44, 40, (lt, t) => { place(X.girl, H, 0, -42); faceTo(X.girl, H + 3, -34); X.girl.setFace('smile'); X.girl.pose({ t, crouch: lt < 0.8 ? 0.5 : 0 }); const up = ramp(lt, 0.8, 1.2); X.girl.armR.pivot.rotation.set(-0.8 - 1.6 * up, 0, -0.2); }, { old: true });
  // 96.65 "C'était l'aiguille en or !"
  add(96.3, 98.2, 'hayIn', [[H + 400, 20.5, -48], [H + 400, 20, -60]], [[H + 401.6, 20.8, -51.5], [H + 400, 20, -60]], 48, 40, (lt, t) => { refs.needle.rotation.set(0, t * 1.4, 0.5); }, { impact: { at: 96.4, dur: 0.4, amt: 0.15 } });
  // 98.34 "Après toutes ces années…" 99.5 "ma grand-mère l'avait trouvée depuis le début sans même savoir ce que c'était."
  add(98.2, 102.8, 'hayDusk', [[H + 12, 6, -82], [H, 4, -96]], [[H + 3, 5, -89], [H + 0.9, 4.6, -95.4]], 50, 40, (lt, t) => { refs.mound.visible = false; refs.moundStraws.visible = false; place(G(), H + 0.9, 0, -95.4, FWD - 0.3); G().setFace('smirk'); G().pose({ t }); const s = ramp(lt, 1.5, 2); G().armL.pivot.rotation.set(-0.9 * s, 0, 0.9 * s); G().armR.pivot.rotation.set(-0.9 * s, 0, -0.9 * s); [B(), X.man, X.neighbor, ...W().slice(0, 5)].forEach((c, i) => { place(c, H - 9 + i * 2.4, 0, -101 - (i % 2) * 1.5); faceTo(c, H + 0.9, -95.4); c.setFace('shocked'); c.pose({ t }); }); }, { bigSpark: true });
  // 103.01 "Aujourd'hui, nous sommes riches."
  add(102.8, 104.35, 'goldDream', [[H + 3, 5, -30], [H + 1, 4.4, -40]], [[H + 2, 5.4, -33], [H + 1, 4.6, -40]], 46, 44, (lt, t) => { [B(), G()].forEach((c, i) => { place(c, H + i * 2.4, 0, -40); faceTo(c, H + 2, -30); c.setFace('cheer'); c.pose({ t }); const s = Math.sin(t * 10 + i); c.armL.pivot.rotation.set(-2.9 + s * 0.2, 0, -0.3); c.armR.pivot.rotation.set(-2.9 - s * 0.2, 0, 0.3); c.root.position.y += Math.max(0, s) * 0.5; }); }, { coins: [H + 1, -4, -40], newPin: true });
  // 104.47 "Kevin possède un étang en or…" / 106.5 "…et ma grand-mère a enfin remplacé son épingle."
  add(104.35, 106.55, 'goldDream', [[H + 64, 6, -26], [H + 72, 1, -40]], [[H + 68, 4, -32], [H + 72, 1, -40]], 46, 40, (lt, t) => { X.frog.visible = true; X.frog.position.set(H + 72, 0.2 + Math.abs(Math.sin(t * 3)) * 0.4, -40); X.frog.rotation.y = Math.PI * 0.6; X.yacht.visible = false; }, { goldPond: true, newPin: true });
  add(106.55, 108.8, 'hayDay', [[H + 1.6, 7.2, -37.0], [H + 0.9, 6.6, -39.6]], [[H + 1.3, 6.95, -37.8], [H + 0.9, 6.6, -39.6]], 36, 30, (lt, t) => { place(G(), H + 0.9, 0, -40, 0); G().setFace('smile'); G().pose({ t }); }, { newPin: true });
  // 109.05 "Et dites-moi…" 110.32 "avez-vous remarqué l'aiguille dès le début de la vidéo ?" — replay of the opening, zoom onto her bun
  add(108.8, 112.98, 'hayDay', [[H + 3.5, 5.2, -21], [H + 2, 5.6, -30]], [[H + 2.3, 6.4, -27.4], [H + 2, 6.3, -30]], 50, 34, (lt, t) => { grannyAt(t, lt > 2.4 ? 'smirk' : 'smile'); G().root.rotation.y = FWD - 0.3 - ramp(lt, 1.6, 2.6) * 1.8; W().slice(0, 4).forEach((f, i) => { place(f, H - 6 + i * 4.5, 0, -40 - i * 2); faceTo(f, H, -120); f.pose({ t: t + i, headPitch: -0.4 }); }); }, { ease: easeInOut, bigSpark: true });
  return sh;
}
