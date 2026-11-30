// "Giant haystack & the golden needle" — 9.1 s, synced to the provided audio. No text anywhere.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { npcSpec } from '../character.js';
import { rng, canvasTex, clamp, smooth, easeInOut, easeOut, easeIn, lerp } from '../util.js';

const H = 15000; // world origin for this story
const std = (c, r = 0.8, m = 0, e = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...e });
const rbox = (p, w, h, d, r, mat, x, y, z) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
const ramp = (lt, a, b) => smooth((lt - a) / (b - a));
const GRANNY = { skin: '#f3d2b3', shirt: '#9b30d9', shirtAccent: '#9b30d9', pants: '#9b30d9', shoes: '#5a3a2a', hair: '#c9b3e0', hood: false, face: 'smile', seed: 34 };
const BOY = { skin: '#c68b5e', shirt: '#ff7a1a', shirtAccent: '#ff7a1a', pants: '#2b4a8b', shoes: '#f2f2f2', hair: '#151515', hood: false, face: 'neutral', seed: 31 };
const KEVIN = { skin: '#f1c9a5', shirt: '#2ecc71', shirtAccent: '#2ecc71', pants: '#3b3b3b', shoes: '#222', hair: '#e2b84a', hood: false, face: 'neutral', seed: 32 };

export const refs = {};
export { std, rbox, place, faceTo, strawTex, strawField, flyingStraws, house, cloud, shovel, H };
let mound, moundStraws, g, fx = [], folk = [], granny, boy, kevin, needle, needleGlow, sparkles, scale, beam, panA, panB, tunnel, shovels = [];
function place(ch, x, y, z, ry = 0) { ch.root.visible = true; ch.root.position.set(x, y, z); ch.root.rotation.set(0, ry, 0); }
function faceTo(ch, x, z) { const p = ch.root.position; ch.root.rotation.y = Math.atan2(-(x - p.x), -(z - p.z)); }

function strawTex(base = '#e8b53a', n = 2600, seed = 3, rep = [8, 8]) {
  return canvasTex(THREE, 512, 512, (ctx, w, h) => {
    const r = rng(seed); ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, a = r() * Math.PI, l = 10 + r() * 40; ctx.strokeStyle = ['#f7d36a', '#c98d1f', '#fbe39a', '#b07818', '#e9b23c'][i % 5]; ctx.lineWidth = 1 + r() * 2.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); }
  }, { repeat: rep });
}
function strawField(parent, n, place, seed, len = 1.6) { // instanced straws scattered by a placement fn
  const r = rng(seed), geo = new THREE.CylinderGeometry(0.035, 0.05, len, 4); geo.translate(0, len / 2, 0);
  const mesh = new THREE.InstancedMesh(geo, std('#f0c04a', 0.7), n); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  const cols = ['#f4cc5a', '#e0a832', '#fbe08c', '#c98d1f'];
  for (let i = 0; i < n; i++) { const p = place(r); v.set(...p.pos); e.set(...p.rot); q.setFromEuler(e); const k = 0.6 + r() * 0.9; s.set(1, k, 1); m4.compose(v, q, s); mesh.setMatrixAt(i, m4); mesh.setColorAt(i, new THREE.Color(cols[i % 4])); }
  mesh.castShadow = true; parent.add(mesh); return mesh;
}
function flyingStraws(parent, n, seed) {
  const r = rng(seed), geo = new THREE.CylinderGeometry(0.03, 0.03, 1.2, 4), mesh = new THREE.InstancedMesh(geo, std('#f7d36a', 0.6, 0, { emissive: '#7a5200', emissiveIntensity: 0.25 }), n); mesh.frustumCulled = false; parent.add(mesh);
  const sd = []; for (let i = 0; i < n; i++) sd.push([r(), r(), r(), r()]);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  return (t, c, spread, speed = 1) => { for (let i = 0; i < n; i++) { const [a, b, cc, d] = sd[i]; const k = (b + t * (0.15 + d * 0.2) * speed) % 1; v.set(c[0] + (a - 0.5) * spread + Math.sin(t + i) * 0.6, c[1] + (k - 0.5) * spread * 0.8, c[2] + (cc - 0.5) * spread); e.set(t * (1 + a * 3), t * (1 + d * 2), t * cc * 2); q.setFromEuler(e); m4.compose(v, q, one); mesh.setMatrixAt(i, m4); } mesh.instanceMatrix.needsUpdate = true; };
}
function house(parent, x, z, c, roof, s = 1) {
  const hg = new THREE.Group(); hg.position.set(x, 0, z); hg.scale.setScalar(s); parent.add(hg);
  rbox(hg, 5, 4, 5, 0.12, std(c, 0.8), 0, 2, 0);
  const rf = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.8, 4), std(roof, 0.7)); rf.rotation.y = Math.PI / 4; rf.position.y = 5.4; rf.castShadow = true; hg.add(rf);
  const d = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2), std('#6b3d1f')); d.position.set(0, 1, 2.51); hg.add(d);
  for (const wx of [-1.5, 1.5]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#bfe8ff' })); w.position.set(wx, 2.6, 2.51); hg.add(w); }
  return hg;
}
function cloud(parent, x, y, z, s) { const c = new THREE.Group(); c.position.set(x, y, z); c.scale.setScalar(s); parent.add(c); const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#d8e8ff', emissiveIntensity: 0.25 }); for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1 + (i % 3) * 0.4, 14, 10), m); b.position.set(i * 1.3 - 3.2, Math.sin(i * 1.7) * 0.5, (i % 2) * 0.6); c.add(b); } return c; }
function shovel() { const s = new THREE.Group(); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 6), std('#8a5a2b')); h.position.y = -1.0; s.add(h); const b = rbox(s, 0.9, 1.0, 0.12, 0.05, std('#9aa3ad', 0.3, 0.8), 0, -2.9, 0.1); s.traverse((o) => (o.castShadow = true)); return s; }

export default {
  duration: 9.1,
  setup({ scene, makeCharacter, world }) {
    g = new THREE.Group(); scene.add(g);
    // ground + village + giant haystack mountain
    const grass = canvasTex(THREE, 256, 256, (ctx, w, h) => { const r = rng(2); ctx.fillStyle = '#6cc34a'; ctx.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { ctx.fillStyle = r() < 0.5 ? 'rgba(40,110,30,0.35)' : 'rgba(170,230,110,0.3)'; ctx.fillRect(r() * w, r() * h, 1.5, 4); } }, { repeat: [60, 60] });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), std('#ffffff', 1, 0, { map: grass })); ground.rotation.x = -Math.PI / 2; ground.position.set(H, 0, 0); ground.receiveShadow = true; g.add(ground);
    const hayFloor = new THREE.Mesh(new THREE.CircleGeometry(95, 64), std('#ffffff', 1, 0, { map: strawTex('#e5b13c', 2600, 7, [14, 14]) })); hayFloor.rotation.x = -Math.PI / 2; hayFloor.position.set(H, 0.05, -120); hayFloor.receiveShadow = true; g.add(hayFloor);
    mound = new THREE.Mesh(new THREE.SphereGeometry(70, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), std('#ffffff', 0.95, 0, { map: strawTex('#e2ad38', 3200, 5, [10, 5]) }));
    mound.scale.set(1, 0.95, 1); mound.position.set(H, 0, -120); mound.castShadow = true; mound.receiveShadow = true; g.add(mound);
    moundStraws = strawField(g, 2500, (r) => { const a = r() * Math.PI * 2, el = r() * 1.45; const R = 70; const p = [H + Math.cos(a) * Math.cos(el) * R, Math.sin(el) * R * 0.95, -120 + Math.sin(a) * Math.cos(el) * R]; return { pos: p, rot: [Math.cos(a) * (0.6 + r()), r() * 3, Math.sin(a) * (0.6 + r())] }; }, 11, 3.2);
    strawField(g, 900, (r) => ({ pos: [H + (r() - 0.5) * 70, 0.05, -40 + (r() - 0.5) * 30], rot: [Math.PI / 2 + (r() - 0.5) * 0.3, r() * 6, 0] }), 12, 1.4);
    const cols = ['#ff6b6b', '#4dabf7', '#ffd43b', '#69db7c', '#b197fc', '#ffa94d', '#f783ac'], roofs = ['#c0392b', '#1f5fe8', '#8a3ad6', '#e8231f', '#2f9e44'];
    const r = rng(8); for (let i = 0; i < 34; i++) { const row = Math.floor(i / 9); house(g, H - 48 + (i % 9) * 12 + (row % 2) * 5 + (r() - 0.5) * 3, -20 + row * 13 + (r() - 0.5) * 3, cols[i % 7], roofs[i % 5], 0.9 + r() * 0.3); }
    for (let i = 0; i < 9; i++) cloud(g, H - 120 + i * 30, 70 + (i % 3) * 14, -220 - (i % 2) * 40, 5 + (i % 3) * 2);
    // inside-the-haystack tunnel (camera dives in)
    tunnel = new THREE.Group(); tunnel.position.set(H + 400, 20, 0); g.add(tunnel);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 160, 40, 1, true), std('#ffffff', 1, 0, { map: strawTex('#b98422', 3600, 9, [6, 14]), side: THREE.BackSide })); tube.rotation.x = Math.PI / 2; tunnel.add(tube);
    strawField(tunnel, 2200, (r) => { const a = r() * Math.PI * 2, d = 3 + r() * 5.8; return { pos: [Math.cos(a) * d, Math.sin(a) * d, -80 + r() * 160], rot: [r() * 6, r() * 6, r() * 6] }; }, 13, 2.4);
    const tl = new THREE.PointLight('#ffcf6a', 300, 60, 1.4); tl.position.set(0, 0, -30); tunnel.add(tl); tunnel.userData.light = tl;
    // the golden needle (inside the tunnel's far end)
    needle = new THREE.Group(); needle.position.set(H + 400, 20, -60); g.add(needle);
    const gold = std('#ffd34a', 0.18, 1, { emissive: '#ffb000', emissiveIntensity: 0.9 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.02, 7, 16), gold); needle.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.8, 16), gold); tip.position.y = -3.9; tip.rotation.z = Math.PI; needle.add(tip);
    const eye = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 10, 24), gold); eye.position.y = 3.6; eye.scale.y = 1.8; needle.add(eye);
    needle.rotation.z = 0.5;
    needleGlow = new THREE.PointLight('#ffd060', 400, 30, 1.3); needle.add(needleGlow);
    const starTex = canvasTex(THREE, 128, 128, (ctx, w, h) => { const gr = ctx.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(0.2, 'rgba(255,220,120,0.8)'); gr.addColorStop(1, 'rgba(255,180,0,0)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h); ctx.fillStyle = 'rgba(255,255,240,0.9)'; ctx.fillRect(62, 0, 4, 128); ctx.fillRect(0, 62, 128, 4); });
    sparkles = []; for (let i = 0; i < 14; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); needle.add(sp); sparkles.push([sp, i]); }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, opacity: 0.35 })); halo.scale.set(6, 6, 1); needle.add(halo);
    // a giant balance scale on the hay floor: tiny village vs. the golden needle
    scale = new THREE.Group(); scale.position.set(H + 800, 0, 0); g.add(scale);
    const brass = std('#c9962a', 0.3, 0.9);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3, 4, 1.2, 24), brass); base.position.y = 0.6; scale.add(base);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 14, 12), brass); post.position.y = 7.6; scale.add(post);
    beam = new THREE.Group(); beam.position.y = 14.6; scale.add(beam);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(18, 0.5, 0.5), brass); beam.add(bar);
    const mkPan = (sx) => { const pg = new THREE.Group(); pg.position.x = sx * 8.5; beam.add(pg); for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 6, 4), brass); ch.position.set(dx * 1.2, -3, dz * 1.2); ch.rotation.set(dz * 0.35, 0, -dx * 0.35); pg.add(ch); } const dish = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.4, 0.5, 28), brass); dish.position.y = -6; pg.add(dish); return pg; };
    panA = mkPan(-1); panB = mkPan(1);
    for (let i = 0; i < 9; i++) { const hh = house(panA, (i % 3 - 1) * 1.6, ((Math.floor(i / 3)) - 1) * 1.6, cols[i % 7], roofs[i % 5], 0.22); hh.position.y = -5.75; }
    const mini = needle.clone(true); mini.children.forEach((c) => { if (c.isLight || c.isSprite) c.visible = false; }); mini.position.set(0, -4.6, 0); mini.rotation.set(0, 0, Math.PI / 2); mini.scale.setScalar(0.45); panB.add(mini);
    const scaleGlow = new THREE.PointLight('#ffd060', 160, 20, 1.4); scaleGlow.position.set(0, -4, 0); panB.add(scaleGlow);
    const scaleFloor = new THREE.Mesh(new THREE.CircleGeometry(60, 48), std('#ffffff', 1, 0, { map: strawTex('#d9a536', 2600, 15, [8, 8]) })); scaleFloor.rotation.x = -Math.PI / 2; scaleFloor.position.set(H + 800, 0.02, 0); scaleFloor.receiveShadow = true; g.add(scaleFloor);
    const scaleWall = new THREE.Mesh(new THREE.CylinderGeometry(60, 60, 80, 48, 1, true), std('#ffffff', 1, 0, { map: strawTex('#c99528', 3000, 16, [10, 4]), side: THREE.BackSide })); scaleWall.position.set(H + 800, 40, 0); g.add(scaleWall);
    // characters
    granny = makeCharacter(scene, GRANNY); boy = makeCharacter(scene, BOY); kevin = makeCharacter(scene, KEVIN);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.7, 1.9, 24), std('#8a26c9')); skirt.position.y = -0.7; granny.hips.add(skirt);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), std(GRANNY.hair, 0.95)); bun.position.set(0, 1.45, -0.35); granny.neck.add(bun);
    for (const s of [-0.26, 0.26]) { const gl = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.05, 8, 18), std('#222')); gl.position.set(s, 0.72, 0.62); granny.neck.add(gl); }
    for (let i = 0; i < 8; i++) folk.push(makeCharacter(scene, npcSpec(70 + i)));
    for (const ch of [boy, kevin, granny, ...folk]) { const s = shovel(); s.position.set(0, -0.8, 0.2); s.visible = false; ch.armR.knee.add(s); shovels.push([ch, s]); }
    fx.push(flyingStraws(g, 380, 21));
    Object.assign(world.moods, {
      hayDay: { top: '#2f7fe8', mid: '#6fb5f7', hor: '#cfe9ff', fog: '#d8ecff', fogNear: 120, fogFar: 520, sun: '#fff1d6', sunI: 3.2, hemiSky: '#e4f2ff', hemiGround: '#d9a536', hemiI: 1.45, lamp: 0, exposure: 1.04 },
      hayWarm: { top: '#000', mid: '#000', hor: '#000', fog: '#8a5a1a', fogNear: 40, fogFar: 160, sun: '#ffe0a0', sunI: 2.6, hemiSky: '#ffe6b0', hemiGround: '#8a5a1a', hemiI: 1.5, lamp: 0, exposure: 1.05 },
      hayIn: { top: '#000', mid: '#000', hor: '#000', fog: '#5a3a10', fogNear: 20, fogFar: 110, sun: '#ffcf6a', sunI: 0, hemiSky: '#ffd27a', hemiGround: '#5a3a10', hemiI: 0.7, lamp: 0, exposure: 1.05 },
    });
    world.sunOffset.set(40, 90, 60);
    Object.assign(refs, { g, mound, moundStraws, granny, boy, kevin, folk, shovels, needle, tunnel, beam, panA, panB, fx, sparkles, needleGlow });
  },
  update(t, ctx, shot) {
    const { world, renderer } = ctx;
    world.group.visible = false;
    const m = shot.mood; if (typeof m === 'string') world.applyMood(m, m, 0, renderer); else world.applyMood(m[0], m[1], m[2](t - shot.start), renderer);
    for (const c of [granny, boy, kevin, ...folk]) { c.root.visible = false; c.setFace(c.spec.face); }
    shovels.forEach(([, s]) => (s.visible = false));
    // needle sparkle animation
    sparkles.forEach(([sp, i]) => { const a = i * 2.4 + t * (0.6 + (i % 3) * 0.3); const d = 1.2 + (i % 4) * 0.9; sp.position.set(Math.cos(a) * d, Math.sin(a * 1.3) * 3.5, Math.sin(a) * d * 0.5); const s = (0.3 + 0.5 * Math.abs(Math.sin(t * 5 + i))) * (i % 2 ? 1.3 : 0.8); sp.scale.set(s, s, 1); });
    needleGlow.intensity = 200 + Math.sin(t * 6) * 50;
    shot.act && shot.act(t - shot.start, t);
  },
  overlay(t) {
    const o = { black: 0, white: 0, red: 0, old: 0 };
    if (t < 0.12) o.white = 1 - t / 0.12;
    const fl = (a, d, amt) => (t >= a && t < a + d ? (1 - (t - a) / d) * amt : 0);
    o.white = Math.max(o.white, fl(4.85, 0.35, 0.85), fl(3.6, 0.15, 0.3));
    if (t > 8.9) o.black = clamp((t - 8.9) / 0.2);
    return o;
  },
  shots: (() => {
    const sh = []; const add = (start, end, mood, from, to, fov, fovTo, act, more = {}) => sh.push({ start, end, mood, from: { pos: from[0], look: from[1] }, to: { pos: to[0], look: to[1] }, fov, fovTo, act, ...more });
    const dig = (ch, t, ph) => { ch.pose({ t, crouch: 0.3 }); const s = Math.sin(t * 7 + ph); ch.armR.pivot.rotation.set(-1.0 + s * 0.8, 0, -0.2); ch.armL.pivot.rotation.set(-1.2 + s * 0.7, 0, 0.3); ch.armR.knee.rotation.x = -0.4; ch.torso.rotation.x = 0.35 + s * 0.15; };
    // 0.0 "In this town," — granny in the village, the giant haystack looming behind
    add(0, 1.0, 'hayDay', [[H + 2.5, 4.6, -6.5], [H + 1, 5, -40]], [[H + 2, 5.4, -8.5], [H, 12, -60]], 50, 48, (lt, t) => {
      place(granny, H + 1.5, 0, -14, Math.PI - 0.3); granny.setFace('smile'); granny.pose({ t }); granny.armR.pivot.rotation.set(-1.4, 0, -0.3); granny.armR.knee.rotation.x = -0.6;
      folk.slice(0, 4).forEach((f, i) => { place(f, H - 6 + i * 4.5, 0, -24 - i * 2); faceTo(f, H, -120); f.pose({ t: t + i, headPitch: -0.4 }); });
    });
    // 1.0 "…there's a giant haystack" — rising drone shot over the rooftops
    add(1.0, 2.05, 'hayDay', [[H + 10, 6, 30], [H, 20, -80]], [[H + 6, 34, 50], [H, 34, -120]], 52, 56, (lt, t) => {
      folk.forEach((f, i) => { place(f, H - 30 + i * 8, 0, 8 - (i % 3) * 4); faceTo(f, H, -120); f.setFace('shocked'); f.pose({ t: t + i, headPitch: -0.45 }); });
    }, { ease: easeOut });
    // 2.05 "…a million straws" — push into the straw surface, straws swirling
    add(2.05, 3.65, 'hayDay', [[H + 8, 18, -36], [H, 26, -110]], [[H + 3, 26, -52], [H, 30, -120]], 50, 42, (lt, t) => { fx[0](t, [H + 4, 26, -56], 22, 1.5); }, { shake: 0.06 });
    // 3.65 "Somewhere inside," — diving through the inside of the haystack
    add(3.65, 4.85, 'hayIn', [[H + 400, 20, 70], [H + 400, 20, -40]], [[H + 400, 20, -10], [H + 400, 20, -60]], 60, 54, (lt, t) => { tunnel.userData.light.position.z = -30; }, { ease: easeIn, shake: 0.12 });
    // 4.85 "…one golden needle" — the reveal
    add(4.85, 6.0, 'hayIn', [[H + 400, 20.5, -47], [H + 400, 20, -60]], [[H + 401.5, 20.6, -50.5], [H + 400, 20, -60]], 50, 44, (lt, t) => { needle.rotation.set(0, t * 0.8, 0.5 + Math.sin(t) * 0.05); });
    // 6.0 "It's worth more than the whole town" — the scale tips toward the needle
    add(6.0, 7.5, 'hayWarm', [[H + 800 + 24, 10, 12], [H + 800, 8.5, 0]], [[H + 800 + 19, 11, 15], [H + 800, 8.5, 0]], 50, 50, (lt, t) => {
      const tip = easeOut(clamp((lt - 0.15) / 0.6)); beam.rotation.z = -tip * 0.32 + Math.sin(t * 6) * 0.01 * (1 - tip);
      panA.rotation.z = -beam.rotation.z; panB.rotation.z = -beam.rotation.z;
    }, { impact: { at: 6.6, dur: 0.35, amt: 0.2 } });
    // 7.5 "…and nobody has ever (found it)" — everybody digging, frustrated
    add(7.5, 9.1, 'hayDay', [[H + 2, 4.5, -26], [H, 3.5, -40]], [[H + 4, 6.5, -24], [H, 3.5, -40]], 50, 50, (lt, t) => {
      [boy, kevin, granny, ...folk.slice(0, 5)].forEach((ch, i) => { place(ch, H - 9 + i * 2.6, -0.6 * (i % 2), -38 - (i % 3) * 2.4); faceTo(ch, H + (i - 3), -60); ch.setFace(['worried', 'determined', 'sad'][i % 3]); dig(ch, t, i); shovels.forEach(([c, s]) => { if (c === ch) s.visible = true; }); });
      fx[0](t, [H, 4, -40], 18, 2.2);
    }, { shake: 0.05 });
    return sh;
  })(),
};
