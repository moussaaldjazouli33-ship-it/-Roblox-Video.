// "Everyone has a PS5 except me" — synced to the provided 59.19 s voiceover (no text anywhere).
import * as THREE from 'three';
import { npcSpec } from '../character.js';
import { P, buildYard, partyHat } from '../sets_party.js';
import { Q, buildLiving, buildBed, buildObby, controller, laptop, cat } from '../sets_console.js';
import { clamp, smooth, easeInOut, easeOut, easeIn, lerp, noise1 } from '../util.js';

const BOY = { skin: '#c68b5e', shirt: '#ff7a1a', shirtAccent: '#ff7a1a', pants: '#2b4a8b', shoes: '#f2f2f2', hair: '#151515', hood: false, face: 'neutral', seed: 31 };
const KEVIN = { skin: '#f1c9a5', shirt: '#2ecc71', shirtAccent: '#2ecc71', pants: '#3b3b3b', shoes: '#222', hair: '#e2b84a', hood: false, face: 'neutral', seed: 32 };
const LINDA = { skin: '#e0ac7e', shirt: '#9b59b6', shirtAccent: '#9b59b6', pants: '#222', shoes: '#f2f2f2', hair: '#4a2a1a', hood: false, face: 'smile', seed: 33 };
const GRANNY = { skin: '#f3d2b3', shirt: '#9b30d9', shirtAccent: '#9b30d9', pants: '#9b30d9', shoes: '#5a3a2a', hair: '#c9b3e0', hood: false, face: 'smile', seed: 34 };

let boy, kevin, linda, granny, guests = [], sets = {}, yardWins = [], ctrl = new Map(), flyPad, grannyLap, cats = [], catEars;
const FWD = Math.PI;
const ramp = (lt, a, b) => smooth((lt - a) / (b - a));
function place(ch, x, y, z, rotY = 0) { ch.root.visible = true; ch.root.position.set(x, y, z); ch.root.rotation.set(0, rotY, 0); }
function faceTo(ch, x, z) { const p = ch.root.position; ch.root.rotation.y = Math.atan2(-(x - p.x), -(z - p.z)); }
// controllers held in the hands (attached to the forearms)
function pads(ch, l = false, r = true) { let c = ctrl.get(ch); if (!c) { c = [controller(), controller('#1b1b22')]; c[0].position.set(0, -0.85, 0.25); c[1].position.set(0, -0.85, 0.25); ch.armR.knee.add(c[0]); ch.armL.knee.add(c[1]); ctrl.set(ch, c); } c[0].visible = r; c[1].visible = l; }
function gaming(ch, t, intensity = 1, ph = 0) {
  ch.armL.pivot.rotation.set(-1.05 + Math.sin(t * 13 + ph) * 0.05 * intensity, 0, 0.42); ch.armR.pivot.rotation.set(-1.05 + Math.cos(t * 11 + ph) * 0.05 * intensity, 0, -0.42);
  ch.armL.knee.rotation.x = -1.1; ch.armR.knee.rotation.x = -1.1; ch.torso.rotation.x = 0.12 + Math.sin(t * 6 + ph) * 0.03 * intensity; ch.neck.rotation.x = 0.15;
}
function typing(ch, t) { ch.armL.pivot.rotation.set(-1.2 + Math.abs(Math.sin(t * 15)) * 0.06, 0, 0.2); ch.armR.pivot.rotation.set(-1.2 + Math.abs(Math.cos(t * 17)) * 0.06, 0, -0.2); ch.armL.knee.rotation.x = -0.6; ch.armR.knee.rotation.x = -0.6; }
function laugh(ch, t, ph = 0) { ch.setFace('laugh'); ch.pose({ t, point: 1 }); ch.torso.rotation.x = -0.22 + Math.sin(t * 16 + ph) * 0.07; ch.neck.rotation.x = -0.25; ch.armL.pivot.rotation.set(-0.7, 0, 0.3); ch.armL.knee.rotation.x = -1.7; }
function cheer(ch, t, ph = 0) { ch.setFace('cheer'); ch.pose({ t }); const s = Math.sin(t * 10 + ph); ch.armL.pivot.rotation.set(-2.9 + s * 0.2, 0, -0.3); ch.armR.pivot.rotation.set(-2.9 - s * 0.2, 0, 0.3); ch.root.position.y += Math.max(0, s) * 0.5; }
function tantrum(ch, t, ph = 0) { ch.setFace('scared'); ch.pose({ t }); const s = Math.sin(t * 18 + ph); ch.armL.pivot.rotation.set(-2.6 + s * 0.6, 0, -0.5); ch.armR.pivot.rotation.set(-2.6 - s * 0.6, 0, 0.5); ch.armL.knee.rotation.x = -0.4; ch.armR.knee.rotation.x = -0.4; ch.neck.rotation.x = -0.35; ch.root.position.y += Math.abs(s) * 0.25; }
const who = (n) => ({ kevin, linda, granny, boy, g0: guests[0] })[n];
function sitCouch(ch, x, z = 4.1) { place(ch, x, 1.12, z, 0); }

export default {
  duration: 59.2,
  setup({ scene, makeCharacter, world }) {
    boy = makeCharacter(scene, BOY); kevin = makeCharacter(scene, KEVIN); linda = makeCharacter(scene, LINDA); granny = makeCharacter(scene, GRANNY);
    const hm = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 });
    const lh = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.9, 0.4), hm(LINDA.hair)); lh.position.set(0, 0.25, -0.62); linda.neck.add(lh);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), hm(GRANNY.hair)); bun.position.set(0, 1.45, -0.35); granny.neck.add(bun);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.7, 1.9, 24), new THREE.MeshStandardMaterial({ color: '#8a26c9', roughness: 0.8 })); skirt.position.y = -0.7; skirt.castShadow = true; granny.hips.add(skirt);
    const gl = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.05, 8, 18), new THREE.MeshStandardMaterial({ color: '#222' })); gl.position.set(-0.26, 0.72, 0.62); granny.neck.add(gl); const g2 = gl.clone(); g2.position.x = 0.26; granny.neck.add(g2);
    catEars = new THREE.Group(); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 4), hm('#ff9ec7')); e.position.set(s * 0.42, 1.55, 0); catEars.add(e); } granny.neck.add(catEars);
    for (let i = 0; i < 12; i++) guests.push(makeCharacter(scene, npcSpec(i)));
    sets.yard = buildYard(scene); sets.living = buildLiving(scene); sets.bed = buildBed(scene); sets.obby = buildObby(scene);
    flyPad = controller(); scene.add(flyPad);
    grannyLap = laptop(false); grannyLap.scale.setScalar(0.8); scene.add(grannyLap);
    for (const c of ['#f2a541', '#2b2b2b', '#f2f2f2', '#b0b0b0']) { const k = cat(c); scene.add(k); cats.push(k); }
    sets.yard.group.traverse((m) => { if (m.isMesh && m.material.isMeshBasicMaterial && m.geometry.type === 'PlaneGeometry' && m.material.color.getHexString() === 'ffd38a') yardWins.push(m); });
    Object.assign(world.moods, {
      night: world.moods.night,
      suburb: { top: '#0e0b26', mid: '#241a4a', hor: '#4a2f6a', fog: '#1a1436', fogNear: 40, fogFar: 220, sun: '#8a90ff', sunI: 0.5, hemiSky: '#8f88d8', hemiGround: '#1a1426', hemiI: 0.85, lamp: 2, exposure: 1.08 },
      storm: { top: '#05050a', mid: '#12142a', hor: '#262a44', fog: '#10121e', fogNear: 25, fogFar: 160, sun: '#aab4ff', sunI: 0.3, hemiSky: '#4a4f7a', hemiGround: '#08080c', hemiI: 0.45, lamp: 1, exposure: 0.95 },
      indoor: { top: '#000', mid: '#000', hor: '#000', fog: '#f0c8a0', fogNear: 60, fogFar: 160, sun: '#fff', sunI: 0, hemiSky: '#fff1e0', hemiGround: '#c0804e', hemiI: 1.55, lamp: 0, exposure: 1.05 },
      obby: { top: '#3f86e6', mid: '#86c0f5', hor: '#d6ecff', fog: '#cfe6ff', fogNear: 60, fogFar: 230, sun: '#fff4e0', sunI: 0, hemiSky: '#eaf5ff', hemiGround: '#ff8a4a', hemiI: 1.4, lamp: 0, exposure: 1.05 },
      bedroom: { top: '#000', mid: '#000', hor: '#000', fog: '#2a2a3a', fogNear: 40, fogFar: 120, sun: '#fff', sunI: 0, hemiSky: '#fff0e0', hemiGround: '#6a5040', hemiI: 1.0, lamp: 0, exposure: 1.0 },
    });
  },
  update(t, ctx, shot) {
    const { world, renderer } = ctx;
    world.group.visible = false;
    for (const k in sets) sets[k].group.visible = shot.set === k;
    const m = shot.mood; if (typeof m === 'string') world.applyMood(m, m, 0, renderer); else world.applyMood(m[0], m[1], m[2](t - shot.start), renderer);
    for (const c of [boy, kevin, linda, granny, ...guests]) { c.root.visible = false; c.setFace(c.spec.face); }
    for (const [ch, c] of ctrl) { c[0].visible = false; c[1].visible = false; }
    flyPad.visible = false; grannyLap.visible = false; cats.forEach((c) => (c.visible = false)); catEars.visible = false;
    const st = { tv: 'game', bed: {}, wins: 'tv', party: false };
    shot.act && shot.act(t - shot.start, t, st);
    if (shot.set === 'living') sets.living.update(t, st.tv);
    if (shot.set === 'bed') sets.bed.update(t, st.bed);
    if (shot.set === 'obby') sets.obby.update(t);
    if (shot.set === 'yard') {
      sets.yard.update(t, st.party);
      yardWins.forEach((w, i) => {
        const mode = typeof st.wins === 'function' ? st.wins(i) : st.wins;
        if (mode === 'tv') w.material.color.set('#6f86ff').multiplyScalar(0.75 + 0.25 * Math.sin(t * 9 + i * 2));
        else if (mode === 'dark') w.material.color.set('#0b0b16');
        else if (mode === 'game') w.material.color.set(['#5dff8a', '#ffd84d', '#5ad1ff', '#ff7ae0'][i % 4]).multiplyScalar(0.85 + 0.15 * Math.sin(t * 5 + i));
        else w.material.color.set('#ffd38a');
      });
    }
  },
  overlay(t) {
    const o = { black: 0, white: 0, red: 0, old: 0 };
    if (t < 0.15) o.black = 1 - t / 0.15;
    const fl = (a, d, amt) => (t >= a && t < a + d ? (1 - (t - a) / d) * amt : 0);
    o.white = Math.max(fl(28.62, 0.12, 1), fl(28.85, 0.1, 0.7), fl(29.1, 0.25, 0.9), fl(30.25, 0.15, 0.3));
    if (t > 58.95) o.black = clamp((t - 58.95) / 0.25);
    return o;
  },
  shots: shots(),
};

function shots() {
  const Y = P.yard, L = Q.living, B = Q.bed, sh = [];
  const add = (start, end, set, mood, cam, act, extra = {}) => sh.push({ start, end, set, mood, ...cam, act, ...extra });
  const cam = (p0, l0, p1 = p0, l1 = l0, fov = 42, fovTo, more = {}) => ({ from: { pos: p0, look: l0 }, to: { pos: p1, look: l1 }, fov, fovTo, ...more });

  const couchGamers = (t, who = [kevin, linda], face = 'determined') => who.forEach((c, i) => { sitCouch(c, L - 4.5 + i * 4.5); c.setFace(face); c.pose({ t, sit: 1 }); pads(c); gaming(c, t, 1, i * 2); });
  const deskBoy = (t, face = 'smile') => { place(boy, B - 4, 1.25, -7.6, 0); boy.setFace(face); boy.pose({ t, sit: 1 }); typing(boy, t); };
  const deskCam = (a = 0) => [B - 1.6 + a, 5.6, -12.4];
  const OB = () => sets.obby; const OB_X = () => 14000;
  // hop from platform to platform along the obby path; returns the jumper position
  const hop = (ch, t, i0, rate = 1.6, face = 'cheer', ph = 0) => {
    const k = i0 + t * rate + ph; const a = Math.floor(k), f = k - a; const A = OB().top(a % 26), Bp = OB().top((a + 1) % 26);
    const air = Math.sin(f * Math.PI) * 3.2; const x = lerp(A[0], Bp[0], f), y = lerp(A[1], Bp[1], f) + air, z = lerp(A[2], Bp[2], f);
    place(ch, x, y, z); faceTo(ch, Bp[0], Bp[2]); ch.setFace(face);
    ch.pose({ t, run: air > 0.4 ? 0 : 1, phase: t * 12 });
    if (air > 0.4) { ch.armL.pivot.rotation.set(-2.9, 0, -0.35); ch.armR.pivot.rotation.set(-2.9, 0, 0.35); ch.legL.pivot.rotation.x = -0.8; ch.legR.pivot.rotation.x = 0.3; ch.legL.knee.rotation.x = 0.9; }
    return [x, y, z];
  };

  // 0.00 "In this town,"  — night suburb, every window glowing with TV light
  add(0, 1.0, 'yard', 'suburb', cam([Y + 30, 52, 90], [Y, 4, -18], [Y + 18, 38, 70], [Y, 4, -18], 56, 54, { ease: easeOut }), (lt, t, st) => { st.wins = 'tv'; });
  // 1.00 "everyone has a PS5…"
  add(1.0, 2.35, 'living', 'indoor', cam([L + 5, 6.5, -10.5], [L - 0.5, 4, 4], [L + 3, 6, -9.5], [L, 4, 4], 50), (lt, t) => couchGamers(t, [kevin, linda, guests[0]], 'cheer'));
  // 2.35 "…except me."
  add(2.35, 3.3, 'bed', 'bedroom', cam([B + 6.4, 5.6, -5.8], [B + 8, 5.4, -11.6], [B + 6.8, 5.5, -7.0], [B + 8, 5.4, -11.6], 40, 36),
    (lt, t, st) => { place(boy, B + 8, 0, -11.6, 0); boy.root.rotation.y = FWD; boy.setFace('sad'); boy.pose({ t, headPitch: 0.3 }); st.bed = { screen: 'off' }; });
  // 3.36–4.67 four bursts (≈3.40 / 3.80 / 4.10 / 4.40): quick cuts of the console kids laughing
  const laughCut = (s, e, names, camP, camL) => add(s, e, 'living', 'indoor', cam(camP, camL, [camP[0], camP[1] + 0.2, camP[2] + 0.4], camL, 38, 36, { impact: { at: s + 0.03, dur: 0.18, amt: 0.08 } }), (lt, t) => { couchGamers(t, [kevin, linda, guests[0]]); names.map(who).forEach((c, i) => { laugh(c, t, i); c.pose({ t, sit: 1, point: 1 }); c.torso.rotation.x = -0.25 + Math.sin(t * 16 + i) * 0.08; }); });
  laughCut(3.3, 3.78, ['kevin'], [L - 4, 5.0, -0.6], [L - 4.5, 4.7, 4]);
  laughCut(3.78, 4.08, ['linda'], [L + 0.5, 5.0, -0.6], [L, 4.7, 4]);
  laughCut(4.08, 4.38, ['g0'], [L + 5, 5.0, -0.6], [L + 4.5, 4.7, 4]);
  laughCut(4.38, 5.25, ['kevin', 'linda', 'g0'], [L, 6, -6.5], [L, 4.2, 4]);
  // 5.27 "I play Roblox."
  add(5.25, 6.5, 'obby', 'obby', cam((t) => { const p = OB().top(Math.floor(1 + (t - 5.25) * 1.6)); return [p[0] + 7, p[1] + 3, p[2] + 9]; }, (t) => { const p = OB().top(Math.floor(2 + (t - 5.25) * 1.6)); return [p[0], p[1] + 3, p[2]]; }, undefined, undefined, 50, 46, { shake: 0.06 }), (lt, t) => { hop(boy, lt, 1); });
  // 6.66 "Tell me in the comments:" — he turns to us
  add(6.5, 7.62, 'bed', 'bedroom', cam([B + 1.5, 5.6, -7.2], [B - 4, 4.9, -7.6], [B + 0.2, 5.3, -7.4], [B - 4, 4.95, -7.6], 38),
    (lt, t) => { deskBoy(t, 'smirk'); boy.root.rotation.y = lerp(0, -Math.PI / 2, easeInOut(clamp(lt / 0.5))); });
  // 7.65 "PS5 …" / 8.45 "… or Roblox?"
  add(7.62, 8.45, 'living', 'indoor', cam([L - 2, 4.8, -2], [L - 4.5, 4.4, 4], [L - 2.6, 4.7, -1], [L - 4.5, 4.4, 4], 40), (lt, t) => couchGamers(t, [kevin]));
  add(8.45, 9.6, 'obby', 'obby', cam([OB_X() + 3, 3, 20], [OB_X(), 4, 8], [OB_X() + 2, 3.5, 17], [OB_X() + 1, 4.5, 5], 54), (lt, t) => { const k = clamp(lt / 1.1); place(boy, OB_X() - 2 + k * 6, Math.sin(k * Math.PI) * 3.2, 14 - k * 9); boy.setFace('cheer'); boy.root.rotation.y = Math.PI * 0.85; boy.pose({ t }); boy.armL.pivot.rotation.set(-2.9, 0, -0.4); boy.armR.pivot.rotation.set(-2.9, 0, 0.4); boy.legL.pivot.rotation.x = -0.9; boy.legL.knee.rotation.x = 1; });
  // 9.65 "Which one would you choose?" — shrug to camera
  add(9.6, 11.05, 'bed', 'bedroom', cam([B + 0.4, 5.2, -7.4], [B - 4, 4.9, -7.6], [B - 0.4, 5.1, -7.5], [B - 4, 4.9, -7.6], 36),
    (lt, t) => { place(boy, B - 4, 1.25, -7.6, -Math.PI / 2); boy.setFace('smirk'); boy.pose({ t, sit: 1, headYaw: Math.sin(lt * 2) * 0.15 }); const s = ramp(lt, 0.2, 0.5); boy.armL.pivot.rotation.set(-0.9 * s, 0, 0.9 * s); boy.armR.pivot.rotation.set(-0.9 * s, 0, -0.9 * s); boy.armL.knee.rotation.x = -1.4 * s; boy.armR.knee.rotation.x = -1.4 * s; });
  // 11.08 Kevin & Linda play their console all day
  add(11.05, 13.9, 'living', 'indoor', cam([L + 9, 6, -10], [L - 1, 4, 4], [L - 7, 6, -9.5], [L, 4, 4], 50), (lt, t) => couchGamers(t, [kevin, linda]));
  // 14.06 "Even grandma has a PS5 with two controllers"
  add(13.9, 16.25, 'living', 'indoor', cam([L + 0.8, 4.8, -5.5], [L, 3.6, 4], [L + 0.5, 4.5, -3.2], [L, 3.5, 4], 44, 40),
    (lt, t) => { sitCouch(granny, L); granny.setFace('determined'); granny.pose({ t, sit: 1 }); pads(granny, true, true); granny.armL.pivot.rotation.set(-1.1, 0, -0.35 + Math.sin(t * 12) * 0.05); granny.armR.pivot.rotation.set(-1.1, 0, 0.35 + Math.cos(t * 11) * 0.05); granny.armL.knee.rotation.x = -0.9; granny.armR.knee.rotation.x = -0.9; });
  // 16.50 "Everyone has expensive consoles"
  add(16.25, 18.05, 'yard', 'suburb', cam([Y - 60, 22, 30], [Y - 30, 6, -24], [Y - 20, 20, 32], [Y + 10, 6, -24], 48), (lt, t, st) => { st.wins = 'tv'; });
  // 18.10 "And me?"
  add(18.05, 18.65, 'bed', 'bedroom', cam(deskCam(0.1), [B - 4, 5.0, -7.6], deskCam(0), [B - 4, 5.0, -7.6], 32), (lt, t) => deskBoy(t, 'neutral'));
  // 18.71 "…an old laptop…" (smoke!)
  add(18.65, 21.4, 'bed', 'bedroom', cam([B + 1, 6.5, -6], [B - 4, 4, -10.6], [B - 1, 5.2, -8], [B - 4, 3.9, -10.6], 44),
    (lt, t, st) => { deskBoy(t, lt > 1.2 ? 'worried' : 'neutral'); st.bed = { smoke: ramp(lt, 0.4, 1.0) }; if (lt > 1.4) { boy.armR.pivot.rotation.set(-1.6 + Math.sin(t * 14) * 0.5, 0, -0.3); boy.armR.knee.rotation.x = -0.6; } });
  // 21.44 "ten years old" — close on the cracked, taped laptop
  add(21.4, 22.35, 'bed', 'bedroom', cam([B - 3, 4.6, -8.5], [B - 4, 4.2, -11.2], [B - 3.4, 4.45, -9.1], [B - 4, 4.2, -11.2], 38), (lt, t, st) => { deskBoy(t, 'worried'); st.bed = { smoke: 0.6 }; });
  // 22.37 "…it's heavy / slow…" — he tries to lift it, struggling
  add(22.35, 24.8, 'bed', 'bedroom', cam([B + 2, 5, -2], [B - 4, 4.6, -8.6], [B + 1, 4.8, -3.5], [B - 4, 4.6, -8.6], 42),
    (lt, t, st) => { place(boy, B - 4, 0, -8.3, 0); boy.setFace('worried'); boy.pose({ t, crouch: 0.3 + Math.sin(t * 9) * 0.05, reach: 1 }); boy.torso.rotation.z = Math.sin(t * 8) * 0.06; const lap = sets.bed.laptop; lap.position.y = 3.4 + Math.max(0, Math.sin(lt * 3)) * 0.35; lap.rotation.z = Math.sin(t * 10) * 0.04; st.bed = { smoke: 0.3 }; }, { after: () => {} });
  // 24.81 "But hey," 25.65 "it runs and I can play for free"
  add(26.4, 28.55, 'obby', 'obby', cam((t) => { const p = OB().top(Math.floor(5 + (t - 26.4) * 1.8)); return [p[0] - 8, p[1] + 4, p[2] + 7]; }, (t) => { const p = OB().top(Math.floor(6 + (t - 26.4) * 1.8)); return [p[0], p[1] + 2.5, p[2]]; }, undefined, undefined, 50, 48, { shake: 0.06 }), (lt, t) => { hop(boy, lt, 5, 1.8); });
  add(24.8, 26.4, 'bed', 'bedroom', cam(deskCam(1.5), [B - 4, 5, -7.6], deskCam(-0.8), [B - 4, 5, -7.6], 40, 36),
    (lt, t, st) => { sets.bed.laptop.position.y = 3.4; sets.bed.laptop.rotation.z = 0; deskBoy(t, lt > 0.6 ? 'cheer' : 'smile'); if (lt > 2.2) { boy.armR.pivot.rotation.set(-2.4, 0, -0.2); boy.armR.knee.rotation.x = -0.3; } });
  // 28.61 "Then disaster struck." — lightning over the town
  add(28.55, 30.2, 'yard', 'storm', cam([Y, 34, 40], [Y, 6, -20], [Y + 2, 30, 34], [Y, 5, -22], 52, 52, { impact: { at: 28.62, dur: 0.8, amt: 0.35 } }), (lt, t, st) => { st.wins = 'tv'; });
  // 30.23 "The servers went down" — the TV dies
  add(30.2, 32.1, 'living', 'indoor', cam([L + 1.5, 6.5, 0.5], [L, 7, -12.6], [L + 0.5, 6.8, -3.5], [L, 7, -12.6], 44),
    (lt, t, st) => { st.tv = lt < 0.25 ? 'game' : lt < 0.7 ? 'static' : 'down'; couchGamers(t, [kevin, linda]); });
  // 32.17 "worldwide" — windows across town go dark one after another
  add(32.1, 33.25, 'yard', 'storm', cam([Y - 40, 26, 40], [Y, 6, -24], [Y - 30, 22, 36], [Y, 6, -24], 50), (lt, t, st) => { st.wins = (i) => (lt * 12 > i ? 'dark' : 'tv'); });
  // 33.32 "Nobody could play" — shocked faces lit by the red cross
  add(33.25, 35.1, 'living', 'indoor', cam([L - 2, 4.8, -2], [L - 4.5, 4.4, 4], [L - 2.6, 4.7, -1], [L - 4.5, 4.4, 4], 40),
    (lt, t, st) => { st.tv = 'down'; [kevin, linda].forEach((c, i) => { sitCouch(c, L - 4.5 + i * 4.5); c.setFace('shocked'); c.pose({ t, sit: 1 }); pads(c); c.armL.pivot.rotation.set(-0.5, 0, 0.3); c.armR.pivot.rotation.set(-0.5, 0, -0.3); }); });
  // 35.15 controllers get thrown
  add(35.1, 37.4, 'living', 'indoor', cam([L + 9, 6, -4], [L - 1, 4, 3], [L + 7, 6, -5.5], [L - 1, 4.5, 1], 46),
    (lt, t, st) => {
      st.tv = 'down'; place(kevin, L - 2, 0, 1.5, 0); kevin.setFace('scared'); kevin.pose({ t }); const thr = ramp(lt, 0.4, 0.7); kevin.armR.pivot.rotation.set(-0.8 - 2.2 * thr + (lt > 0.7 ? 1.8 : 0) * ramp(lt, 0.7, 0.9), 0, 0); kevin.armR.knee.rotation.x = -0.5 * (1 - thr);
      if (lt < 0.75) pads(kevin); else { flyPad.visible = true; const k = clamp((lt - 0.75) / 0.6); flyPad.position.set(L - 2 + k * 2, 6 + Math.sin(k * Math.PI) * 4 - k * 1, 1 - k * 12); flyPad.rotation.set(t * 12, t * 7, 0); if (k >= 1) flyPad.visible = false; }
      sitCouch(linda, L + 3); linda.setFace('scared'); linda.pose({ t, sit: 1, cower: 0.6 });
    });
  // 37.48–39.68 four bursts (≈37.5 / 38.0 / 39.0 / 39.3): tantrum cuts
  const fitCut = (s, e, name, camP, camL, set = 'living') => add(s, e, set, 'indoor', cam(camP, camL, [camP[0], camP[1] + 0.2, camP[2] + 0.4], camL, 36, 34, { impact: { at: s + 0.03, dur: 0.2, amt: 0.1 } }), (lt, t, st) => { st.tv = 'down'; const c = who(name); place(c, camL[0], 0, camL[2], FWD); faceTo(c, camP[0], camP[2]); tantrum(c, t); });
  fitCut(37.4, 37.95, 'kevin', [L - 3, 5, -4], [L - 3, 4.5, 1.5]);
  fitCut(37.95, 38.95, 'linda', [L + 2, 5, -4], [L + 2, 4.5, 1.5]);
  fitCut(38.95, 39.25, 'granny', [L + 0.5, 5, -3.5], [L, 4.5, 1.5]);
  fitCut(39.25, 40.1, 'g0', [L - 1, 5.6, -5], [L - 1, 4.5, 1.5]);
  // 40.13 "And Kevin (came over)…" — at my door
  add(40.1, 41.55, 'bed', 'bedroom', cam([B - 8, 5, 0], [B - 15.5, 4.5, 6], [B - 9, 5, 1], [B - 15.5, 4.5, 6], 42),
    (lt, t) => { const x = lerp(B - 17.5, B - 14.5, easeOut(clamp(lt / 0.8))); place(kevin, x, 0, 6, -Math.PI / 2); kevin.setFace('sad'); kevin.pose({ t, walk: lt < 0.8 ? 1 : 0, phase: t * 7 }); place(linda, x - 2.2, 0, 7.5, -Math.PI / 2); linda.setFace('sad'); linda.pose({ t: t + 1, walk: lt < 0.8 ? 1 : 0, phase: t * 7 + 1 }); });
  // 41.58 "I showed them Roblox"
  add(41.55, 42.85, 'bed', 'bedroom', cam([B - 0.5, 5.2, -12.4], [B - 4, 4.6, -7.4], [B - 1.4, 5.0, -12.6], [B - 4, 4.6, -7.4], 44),
    (lt, t) => { deskBoy(t, 'smile'); boy.root.rotation.y = 0.35; boy.armR.pivot.rotation.set(-1.5, 0, 0.6); [[kevin, -6.2, -7], [linda, -1.8, -7]].forEach(([c, x, z]) => { place(c, B + x, 0, z); faceTo(c, B - 4, -10.6); c.setFace('shocked'); c.pose({ t, crouch: 0.15 }); }); });
  // 42.90 "and we played for six hours" — time-lapse: night → morning in the window
  add(42.85, 44.5, 'bed', 'bedroom', cam([B + 6, 10, 4], [B - 3, 3.5, -9], [B + 3, 9, 1], [B - 3, 3.5, -9], 50),
    (lt, t, st) => { const tl = t * 6; st.bed = { dawn: ramp(lt, 0, 1.6) }; deskBoy(tl, 'cheer'); [[kevin, -6.2, -7.4], [linda, -1.8, -7.4]].forEach(([c, x, z], i) => { place(c, B + x, 0, z); faceTo(c, B - 4, -10.6); c.setFace('cheer'); c.pose({ t: tl, crouch: 0.2 }); typing(c, tl + i); }); });
  // 44.55 grandma joins — everyone goes wild
  add(44.5, 46.5, 'bed', 'bedroom', cam([B + 0.5, 6.4, -12.6], [B - 4, 4.6, -6.5], [B - 1, 6.0, -12.7], [B - 4, 4.6, -6.5], 48),
    (lt, t, st) => { st.bed = { dawn: 1 }; deskBoy(t, 'cheer'); [[kevin, -6.2, -7.4], [linda, -1.8, -7.4], [granny, -4, -5.4]].forEach(([c, x, z], i) => { place(c, B + x, 0, z); faceTo(c, B - 4, -10.6); cheer(c, t, i * 1.4); }); });
  // 46.55 "So I got our whole town into Roblox" — every window glows with game colours
  add(46.5, 48.85, 'obby', 'obby', cam([OB_X() + 22, 22, 26], [OB_X(), 4, -20], [OB_X() + 12, 16, 20], [OB_X() - 2, 5, -24], 52), (lt, t) => { [boy, kevin, linda, granny, ...guests].forEach((c, i) => hop(c, lt, (i * 2) % 20, 1.4, i % 2 ? 'cheer' : 'smile', i * 0.37)); });
  // 49.00 "When the servers came back, nobody left." — TV back on, couch empty
  add(48.85, 51.85, 'living', 'indoor', cam([L + 6, 7, 10], [L, 5, -6], [L + 2, 6, 6], [L, 6, -10], 46),
    (lt, t, st) => { st.tv = lt < 0.5 ? 'down' : 'game'; flyPad.visible = true; flyPad.position.set(L + 2, 0.15, 1.2); flyPad.rotation.set(0, 0.7, 0); });
  // 51.98 "Now I'm the most famous kid in town" — party in his honour
  add(51.85, 54.15, 'yard', 'suburb', cam([Y - 6, 2.2, 15], [Y - 6, 6, 6], [Y - 6, 3.2, 12.5], [Y - 6, 5.5, 6], 48, 44),
    (lt, t, st) => { st.party = true; st.wins = 'game'; place(boy, Y - 6, 0.5, 6.5, FWD); boy.setFace('cheer'); cheer(boy, t); const h = partyHat; guests.forEach((g, i) => { const a = (i / guests.length) * Math.PI - Math.PI; place(g, Y - 6 + Math.cos(a) * 6, 0.5, 6.5 + Math.sin(a) * 4 - 2); faceTo(g, Y - 6, 6.5); cheer(g, t, i); }); });
  // 54.23 "Grandma spends 400 Robux on cat stuff…"
  add(54.15, 56.6, 'living', 'indoor', cam([L + 3, 5, -1.5], [L, 3.8, 4], [L + 1.5, 4.6, -0.2], [L, 3.8, 4], 44),
    (lt, t, st) => { st.tv = 'game'; sitCouch(granny, L); granny.setFace('cheer'); granny.pose({ t, sit: 1 }); typing(granny, t); grannyLap.visible = true; grannyLap.position.set(L, 2.6, 2.6); grannyLap.rotation.set(0, Math.PI, 0); grannyLap.userData.draw(t); catEars.visible = lt > 0.4;
      cats.forEach((c, i) => { const pop = easeOut(clamp((lt - 0.6 - i * 0.35) / 0.25)); c.visible = pop > 0; c.scale.setScalar(0.9 * pop); c.position.set(L + [-5, 5, -3, 3.2][i], [2.2, 2.2, 0, 0][i], [4, 4, 0.5, 0.2][i]); c.rotation.y = [0.6, 2.6, 1.2, 2.0][i] + Math.sin(t * 2 + i) * 0.1; c.userData.tail.rotation.z = 0.6 + Math.sin(t * 6 + i) * 0.4; }); });
  // 56.65 "…and they pay me for my own server." — coins rain down
  add(56.6, 59.2, 'bed', 'bedroom', cam([B + 2.5, 5.6, -6.5], [B - 4, 5, -7.6], [B + 0.5, 5.2, -7.2], [B - 4, 5, -7.6], 44, 40),
    (lt, t, st) => { st.bed = { dawn: 0.6, coins: true }; place(boy, B - 4, 1.25, -7.6, -Math.PI / 2); boy.setFace('smirk'); boy.pose({ t, sit: 1 }); boy.armL.pivot.rotation.set(-2.6, 0, -0.4); boy.armR.pivot.rotation.set(-2.6, 0, 0.4); boy.armL.knee.rotation.x = -0.3; boy.armR.knee.rotation.x = -0.3; });
  return sh;
}
