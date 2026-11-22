// "Everybody parties except him" — 40 s TikTok short. Subtitles + audio are added in post (see make_party.py).
import * as THREE from 'three';
import { npcSpec, zombieSpec } from '../character.js';
import { O, buildMansion } from '../sets.js';
import { P, buildYard, buildCourt, buildRoom, partyHat, cake, goldfishBowl, makeBall, guitar, stringLights, confetti } from '../sets_party.js';
import { clamp, smooth, easeInOut, easeOut, easeIn, lerp, noise1 } from '../util.js';

const BOY = { skin: '#c68b5e', shirt: '#ff7a1a', shirtAccent: '#ff7a1a', pants: '#2b4a8b', shoes: '#f2f2f2', hair: '#151515', hood: false, face: 'neutral', seed: 31 };
const KEVIN = { skin: '#f1c9a5', shirt: '#2ecc71', shirtAccent: '#2ecc71', pants: '#3b3b3b', shoes: '#222', hair: '#e2b84a', hood: false, face: 'neutral', seed: 32 };
const LINDA = { skin: '#e0ac7e', shirt: '#9b59b6', shirtAccent: '#9b59b6', pants: '#222', shoes: '#f2f2f2', hair: '#4a2a1a', hood: false, face: 'determined', seed: 33 };
const GRANNY = { skin: '#f3d2b3', shirt: '#f39ac0', shirtAccent: '#f39ac0', pants: '#7a6a8a', shoes: '#5a3a2a', hair: '#dcdcdc', hood: false, face: 'determined', seed: 34 };
const MAYOR = { skin: '#e9b98d', shirt: '#1d2b4a', shirtAccent: '#1d2b4a', pants: '#1d2b4a', shoes: '#111', hair: '#6a6a6a', hood: false, face: 'smile', seed: 35 };

let boy, kevin, linda, granny, mayor, guests = [], crowd = [], opp = [], ball, sets = {}, mayorBowl, mayorCake, gtr, streetFx = [], hats = new Map();
const FWD = Math.PI;
const ramp = (lt, a, b) => smooth((lt - a) / (b - a));
function place(ch, x, y, z, rotY = 0) { ch.root.visible = true; ch.root.position.set(x, y, z); ch.root.rotation.set(0, rotY, 0); }
function faceTo(ch, x, z) { const p = ch.root.position; ch.root.rotation.y = Math.atan2(-(x - p.x), -(z - p.z)); }
function hat(ch, color, on = true) { let h = hats.get(ch); if (!h) { h = partyHat(color); h.position.set(0.1, 1.3, 0); h.rotation.z = -0.15; ch.neck.add(h); hats.set(ch, h); } h.visible = on; }

// ---- extra motions layered on top of the base rig pose
function dance(ch, t, ph = 0) {
  ch.pose({ t, phase: t * 8 + ph }); const s = Math.sin(t * 8 + ph);
  ch.armL.pivot.rotation.set(-2.6 + s * 0.5, 0, -0.35); ch.armR.pivot.rotation.set(-2.6 - s * 0.5, 0, 0.35);
  ch.armL.knee.rotation.x = -0.4; ch.armR.knee.rotation.x = -0.4;
  ch.root.position.y += Math.abs(s) * 0.35; ch.torso.rotation.z = s * 0.12; ch.neck.rotation.z = -s * 0.15;
}
function clap(ch, t, ph = 0) {
  ch.pose({ t }); const c = Math.sin(t * 14 + ph);
  ch.armL.pivot.rotation.set(-1.2, 0, 0.45 + c * 0.18); ch.armR.pivot.rotation.set(-1.2, 0, -0.45 - c * 0.18);
  ch.armL.knee.rotation.x = -0.5; ch.armR.knee.rotation.x = -0.5;
}
function laugh(ch, t, ph = 0) {
  ch.setFace('laugh'); ch.pose({ t, point: 1 });
  ch.torso.rotation.x = -0.22 + Math.sin(t * 16 + ph) * 0.07; ch.neck.rotation.x = -0.25;
  ch.armL.pivot.rotation.set(-0.7, 0, 0.3); ch.armL.knee.rotation.x = -1.7;
  ch.root.position.y += Math.abs(Math.sin(t * 16 + ph)) * 0.12;
}
function cheer(ch, t, ph = 0) {
  ch.setFace('cheer'); ch.pose({ t }); const s = Math.sin(t * 10 + ph);
  ch.armL.pivot.rotation.set(-2.9 + s * 0.2, 0, -0.3); ch.armR.pivot.rotation.set(-2.9 - s * 0.2, 0, 0.3);
  ch.root.position.y += Math.max(0, s) * 0.6;
}
function sitCrowd(ch, t, mode, ph) {
  if (mode === 'laugh') { laugh(ch, t, ph); ch.pose({ t, sit: 1, point: 1 }); ch.torso.rotation.x = -0.25 + Math.sin(t * 16 + ph) * 0.08; ch.armL.pivot.rotation.set(-0.6, 0, 0.3); ch.armL.knee.rotation.x = -1.7; }
  else if (mode === 'cheer') { ch.setFace('cheer'); ch.pose({ t, sit: 0 }); const s = Math.sin(t * 10 + ph); ch.armL.pivot.rotation.set(-2.9 + s * 0.2, 0, -0.3); ch.armR.pivot.rotation.set(-2.9 - s * 0.2, 0, 0.3); ch.root.position.y += Math.max(0, s) * 0.5; }
  else if (mode === 'shock') { ch.setFace('shocked'); ch.pose({ t, sit: 1 }); ch.armL.pivot.rotation.set(-2.2, 0, 0.6); ch.armR.pivot.rotation.set(-2.2, 0, -0.6); ch.armL.knee.rotation.x = -2.2; ch.armR.knee.rotation.x = -2.2; }
  else { ch.setFace('neutral'); ch.pose({ t, sit: 1 }); }
}
function dribbleArm(ch, k) { ch.armR.pivot.rotation.set(-0.7 + Math.sin(k) * 0.35, 0, 0.15); ch.armR.knee.rotation.x = -0.6; }
function shootArms(ch, k) { ch.armL.pivot.rotation.set(-1.4 - k * 1.5, 0, 0.25); ch.armR.pivot.rotation.set(-1.4 - k * 1.6, 0, -0.1); ch.armL.knee.rotation.x = -1.2 * (1 - k); ch.armR.knee.rotation.x = -1.5 * (1 - k); }
const arc = (a, b, k, h) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + 4 * h * k * (1 - k), lerp(a[2], b[2], k)];
const handPos = (ch, up = 7.6, fwd = 0.9) => { const p = ch.root.position, r = ch.root.rotation.y; return [p.x - Math.sin(r) * fwd, p.y + up, p.z - Math.cos(r) * fwd]; };

export default {
  duration: 48.72,
  setup({ scene, makeCharacter, world }) {
    boy = makeCharacter(scene, BOY); kevin = makeCharacter(scene, KEVIN); linda = makeCharacter(scene, LINDA); granny = makeCharacter(scene, GRANNY); mayor = makeCharacter(scene, MAYOR);
    // signature accessories: Linda's long hair, Granny's bun, Mayor's top hat + sash
    const hm = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 });
    const lh = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.9, 0.4), hm(LINDA.hair)); lh.position.set(0, 0.25, -0.62); linda.neck.add(lh);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), hm(GRANNY.hair)); bun.position.set(0, 1.45, -0.35); granny.neck.add(bun);
    const glasses = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.03, 6, 16), new THREE.MeshStandardMaterial({ color: '#222' })); glasses.position.set(-0.26, 0.72, 0.62); granny.neck.add(glasses); const g2 = glasses.clone(); g2.position.x = 0.26; granny.neck.add(g2);
    const th = new THREE.Group(); th.add(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 24), hm('#111'))); const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.1, 24), hm('#111')); crown.position.y = 0.55; th.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.635, 0.635, 0.18, 24), hm('#c0392b')); band.position.y = 0.15; th.add(band); th.position.set(0, 1.32, 0); mayor.neck.add(th);
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.6, 0.06), new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.6, roughness: 0.3 })); sash.position.set(0, 1.05, 0.53); sash.rotation.z = 0.7; mayor.torso.add(sash);
    for (let i = 0; i < 10; i++) guests.push(makeCharacter(scene, npcSpec(i)));
    for (let i = 0; i < 26; i++) crowd.push(makeCharacter(scene, npcSpec(20 + i)));
    for (let i = 0; i < 3; i++) opp.push(makeCharacter(scene, { ...npcSpec(60 + i), shirt: '#c0392b', shirtAccent: '#c0392b', pants: '#ffffff' }));
    ball = makeBall(scene);
    gtr = guitar('#e74c3c'); gtr.scale.setScalar(0.9); gtr.position.set(0.2, 0.9, 0.8); gtr.rotation.set(0, 0, 0.45); kevin.torso.add(gtr);
    sets.yard = buildYard(scene); sets.court = buildCourt(scene); sets.room = buildRoom(scene); sets.mansion = buildMansion(scene);
    mayorCake = cake(sets.mansion.group, O.mansion + 14, 2.85, 4, 4);
    mayorBowl = goldfishBowl(sets.mansion.group, O.mansion + 18, 2.85, 4);
    sets.mansion.extra = confetti(sets.mansion.group, [O.mansion + 16, 0, 4], 26, 300, 44);
    // party lights over the night street
    for (const z of [-22, -40, -58]) streetFx.push(stringLights(world.group, [-11, 13, z], [11, 13, z - 4], 2.2, 24));
    Object.assign(world.moods, {
      partyNight: { top: '#140a2e', mid: '#3a1a5e', hor: '#7a3a8a', fog: '#2a1440', fogNear: 30, fogFar: 170, sun: '#8a7cff', sunI: 0.6, hemiSky: '#a99cff', hemiGround: '#2a1a30', hemiI: 1.0, lamp: 2.5, exposure: 1.08 },
      courtNight: { top: '#05070f', mid: '#0d1430', hor: '#1d2550', fog: '#0d1226', fogNear: 35, fogFar: 160, sun: '#9fb0ff', sunI: 0.35, hemiSky: '#5a6aa8', hemiGround: '#0a0a12', hemiI: 0.55, lamp: 0, exposure: 1.0 },
      courtDay: { top: '#8e9fd6', mid: '#c4c3e8', hor: '#f5dccd', fog: '#e8dcdc', fogNear: 90, fogFar: 320, sun: '#fff0dc', sunI: 2.8, hemiSky: '#e4e6ff', hemiGround: '#7a8a60', hemiI: 1.5, lamp: 0, exposure: 1.02 },
      room: { top: '#000', mid: '#000', hor: '#000', fog: '#2a2a3a', fogNear: 40, fogFar: 120, sun: '#fff', sunI: 0, hemiSky: '#fff0e0', hemiGround: '#6a5040', hemiI: 1.1, lamp: 0, exposure: 1.0 },
    });
  },

  update(t, ctx, shot) {
    const { world, renderer } = ctx;
    world.group.visible = shot.set === 'street';
    for (const k in sets) sets[k].group.visible = shot.set === k;
    const m = shot.mood; if (typeof m === 'string') world.applyMood(m, m, 0, renderer); else world.applyMood(m[0], m[1], m[2](t - shot.start), renderer);
    world.wind = shot.wind ?? 0.6;
    for (const c of [boy, kevin, linda, granny, mayor, ...guests, ...crowd, ...opp]) { c.root.visible = false; c.setFace(c.spec.face); }
    for (const h of hats.values()) h.visible = false;
    ball.visible = false; gtr.visible = false;
    shot.act && shot.act(t - shot.start, t);
    if (shot.set === 'yard') sets.yard.update(t, !shot.quiet);
    if (shot.set === 'room') sets.room.update(t);
    if (shot.set === 'mansion') { sets.mansion.update(t); mayorCake.userData.update(t); mayorBowl.userData.update(t, shot.fishLook ? shot.fishLook(t - shot.start) : 0); sets.mansion.extra(t); }
    if (shot.set === 'street') streetFx.forEach((f) => f(t));
  },

  overlay(t) {
    const o = { black: 0, white: 0, red: 0, old: 0 };
    if (t < 0.1) o.white = 1 - t / 0.1;
    const fl = (a, d, amt) => (t >= a && t < a + d ? (1 - (t - a) / d) * amt : 0);
    o.white = Math.max(o.white, ...[3.4, 3.7, 4.0, 4.33, 26.65, 26.95, 27.23].map((a) => fl(a, 0.12, 0.45)), fl(27.53, 0.25, 0.7), fl(20.4, 0.18, 0.4));
    if (t > 48.45) o.black = clamp((t - 48.45) / 0.27);
    return o;
  },
  shots: shots(),
};

function shots() {
  const Y = P.yard, C = P.court, R = P.room, M = O.mansion, sh = [];
  const add = (start, end, set, mood, cam, act, extra = {}) => sh.push({ start, end, set, mood, ...cam, act, ...extra });
  const cam = (p0, l0, p1 = p0, l1 = l0, fov = 42, fovTo, more = {}) => ({ from: { pos: p0, look: l0 }, to: { pos: p1, look: l1 }, fov, fovTo, ...more });
  const RIM = [C, 9.2, -22.65];
  const court = (t, home = 0) => sets.court.update(t, false, home);

  const poolDancers = (t, n = 8) => {
    const spots = [[-14, 6.5], [-10, 7.5], [-6, 6.8], [-2, 7.6], [2, 6.6], [-16, -6.8], [-8, -7.4], [0, -7]];
    spots.slice(0, n).forEach(([x, z], i) => { const g = guests[i]; place(g, Y + x, 0.5, z, z > 0 ? FWD + (i - 3) * 0.1 : 0.2); g.setFace(i % 2 ? 'smile' : 'cheer'); dance(g, t, i * 1.3); if (i % 3 === 0) hat(g, ['#ff4d6d', '#ffd166', '#06d6a0'][i % 3]); });
  };
  const crowdAt = (t, mode) => crowd.forEach((c, i) => { const s = sets.court.seats[(i * 3) % sets.court.seats.length]; place(c, s[0], s[1] - 0.3, s[2], s[3] > 0 ? Math.PI / 2 : -Math.PI / 2); sitCrowd(c, t, mode, i * 0.7); });

  // A swish cut: the ball drops through the net exactly at `hit` (one per "HUSS!")
  const swish = (start, end, hit, camP, camL, camP2, camL2, boyAt, opts = {}) => add(start, end, 'court', 'courtDay',
    cam(camP, camL, camP2, camL2, opts.fov ?? 46, opts.fovTo, { shake: 0.05, impact: { at: hit, dur: 0.22, amt: 0.12 } }),
    (lt, t) => {
      court(t, opts.home ?? 0); crowdAt(t, t > hit ? 'cheer' : 'shock');
      place(boy, boyAt[0], 0, boyAt[1]); faceTo(boy, C, -22.65); boy.setFace('determined');
      const air = Math.max(0, 1 - Math.abs(t - (hit - 0.45)) / 0.45) * 1.3; boy.pose({ t }); boy.root.position.y = air; shootArms(boy, 1);
      const flight = opts.flight ?? 0.55, rel = hit - flight; const h = handPos(boy, 8.2 + air, 0.6);
      ball.visible = true; ball.rotation.x = -t * 12;
      if (t < rel) ball.position.set(...h); else if (t < hit) ball.position.set(...arc(h, RIM, (t - rel) / flight, opts.apex ?? 3)); else { const d = t - hit; ball.position.set(RIM[0], Math.max(0.48, 9.2 - 40 * d * d), RIM[2] + d); }
      const net = sets.court.hoops[0].net; const sw = t > hit ? Math.max(0, 1 - (t - hit) * 4) : 0; net.scale.set(1 - sw * 0.25, 1 + sw * 0.45, 1 - sw * 0.25);
    });

  // ---------------------------------------------------------------- 0.00 "In this town,"
  add(0, 1.1, 'yard', 'partyNight',
    cam([Y - 8, 30, 46], [Y - 6, 2, -4], [Y - 6, 15, 30], [Y - 6, 2, -2], 50, 46, { ease: easeOut }),
    (lt, t) => poolDancers(t));
  // 1.10 "everybody else is partying…"
  add(1.1, 2.4, 'yard', 'partyNight',
    cam([Y - 4, 4.5, 15], [Y - 6, 3.5, 4], [Y - 7, 4.2, 13], [Y - 6, 3.5, 4], 44),
    (lt, t) => poolDancers(t));
  // 2.40 "…except me."
  add(2.4, 3.25, 'yard', 'partyNight',
    cam([Y + 5.8, 4.0, 25], [Y + 4, 3.0, 16.8], [Y + 5.3, 3.7, 23.2], [Y + 4, 3.1, 16.8], 40, 36),
    (lt, t) => { poolDancers(t); place(boy, Y + 4, 0.4, 16.8, FWD); boy.setFace('sad'); boy.pose({ t, sit: 1, headPitch: 0.35 }); boy.armL.pivot.rotation.set(-0.9, 0, 0.2); boy.armR.pivot.rotation.set(-0.9, 0, -0.2); boy.armL.knee.rotation.x = -1.2; boy.armR.knee.rotation.x = -1.2; });
  // 3.25–5.0 teaser: HUSS! HUSS! HUSS! HUSS! (3.40 / 3.70 / 4.00 / 4.33)
  swish(3.25, 3.55, 3.40, [C + 2.5, 6.5, -18], [C, 9.2, -22.6], [C + 2.2, 6.8, -18.5], [C, 9.1, -22.6], [C - 9, -12], { fov: 40 });
  swish(3.55, 3.85, 3.70, [C - 6, 9.5, -17], [C, 9, -22.6], [C - 5.5, 9.5, -17.5], [C, 9, -22.6], [C + 8, -10], { fov: 42 });
  swish(3.85, 4.17, 4.00, [C + 1, 2.5, -20], [C, 9.3, -22.6], [C + 0.8, 2.7, -20.3], [C, 9.3, -22.6], [C, -6], { fov: 54 });
  swish(4.17, 5.2, 4.33, [C + 5, 4.5, -4], [C, 8, -20], [C + 4, 6, -9], [C, 9, -22], [C + 1.5, -8], { fov: 46 });

  // 5.20 "Every night"
  add(5.2, 6.25, 'yard', 'partyNight',
    cam([Y + 30, 34, 60], [Y, 4, -10], [Y + 18, 26, 48], [Y - 4, 4, -6], 50),
    (lt, t) => poolDancers(t));
  // 6.25 "there's a party somewhere."
  add(6.25, 7.8, 'yard', 'partyNight',
    cam([Y - 14, 6, 14], [Y - 26, 4, -6], [Y - 19, 5.5, 8], [Y - 26, 3.8, -6], 46),
    (lt, t) => { poolDancers(t, 5); [[-30.8, -4.6], [-30.5, -8], [-21.2, -4.6], [-21.5, -8], [-26, -9.6]].forEach(([x, z], i) => { const g = guests[5 + i > 9 ? i : 5 + i]; place(g, Y + x, 0, z); faceTo(g, Y - 26, -6); hat(g, ['#ff4d6d', '#ffd166', '#06d6a0', '#8338ec', '#ff9f1c'][i]); g.setFace('cheer'); clap(g, t, i); }); });
  // 7.80 "Pool parties,"
  add(7.8, 8.75, 'yard', 'partyNight',
    cam([Y + 10, 2.2, 13], [Y + 4, 3, -1], [Y + 9, 2.6, 12], [Y + 3, 2.5, -1], 46),
    (lt, t) => { poolDancers(t); const g = guests[9]; const k = clamp((lt - 0.1) / 0.7); const p = arc([Y + 9.5, 1.75, 0], [Y + 2, -3.5, 0], k, 5); place(g, p[0], p[1], p[2], -Math.PI / 2); g.setFace('cheer'); g.pose({ t, crouch: k > 0 ? 0.8 : 0, cower: k > 0 ? 0.6 : 0 }); g.root.rotation.x = -k * 0.6; if (k >= 1) g.root.visible = false; });
  // 8.75 "pizza parties,"
  add(8.75, 9.7, 'yard', 'partyNight',
    cam([Y + 26, 6.5, -4], [Y + 20, 3.2, 5], [Y + 18, 6, -3.5], [Y + 20, 3.2, 5], 44),
    (lt, t) => { [[16.5, 7], [19.5, 7.2], [22.5, 7], [25, 6.4]].forEach(([x, z], i) => { const g = guests[i]; place(g, Y + x, 0, z, 0); g.setFace(i % 2 ? 'smile' : 'cheer'); g.pose({ t: t + i, reach: 0.5 + 0.3 * Math.sin(t * 5 + i) }); if (i === 1) hat(g, '#3a86ff'); }); });
  // 9.70 "and a birthday party for the mayor's goldfish." (fish turns to camera on "goldfish" ≈ 11.4)
  add(9.7, 12.45, 'mansion', 'mansion',
    cam([M + 16, 6.5, 16], [M + 16, 3.5, 4], [M + 18, 4.4, 8.2], [M + 18, 3.9, 4], 46, 34, { ease: easeInOut }),
    (lt, t) => {
      place(mayor, M + 14, 0, 0, 0.5); clap(mayor, t); mayor.setFace('smile');
      [[11, 2], [21, 1.5], [12, 8.5], [22, 7.5]].forEach(([x, z], i) => { const g = guests[i]; place(g, M + x, 0, z); faceTo(g, M + 18, 4); hat(g, ['#ff4d6d', '#06d6a0', '#8338ec', '#ff9f1c'][i]); g.setFace('cheer'); if (i < 2) clap(g, t, i * 2); else dance(g, t, i); });
    }, { fishLook: (lt) => ramp(lt, 1.5, 1.9) });
  // 12.45 "Kevin parties,"
  add(12.45, 13.85, 'yard', 'partyNight',
    cam([Y - 3, 4.8, 15], [Y - 4, 4.2, 9], [Y - 3.6, 4.7, 13.4], [Y - 4, 4.4, 9], 40),
    (lt, t) => { poolDancers(t, 5); place(kevin, Y - 4, 0.5, 9.5, FWD); hat(kevin, '#06d6a0'); kevin.setFace('cheer'); dance(kevin, t, 0.5); });
  // 13.85 "Linda parties,"
  add(13.85, 15.0, 'yard', 'partyNight',
    cam([Y - 9, 4.6, 16], [Y - 12, 4.2, 9.5], [Y - 10, 4.5, 14.4], [Y - 12, 4.3, 9.5], 40),
    (lt, t) => { poolDancers(t, 5); place(linda, Y - 12, 0.5, 9.8, FWD + 0.3); hat(linda, '#ff4d6d'); linda.setFace('smile'); dance(linda, t, 2); });
  // 15.00 "and my grandma dances on Tuesdays."
  add(15.0, 17.45, 'yard', 'partyNight',
    cam([Y - 22, 4.2, 6], [Y - 26, 3.6, -1], [Y - 23.5, 4.0, 3.6], [Y - 26, 3.8, -1], 42),
    (lt, t) => { place(granny, Y - 26, 0, -1.5, FWD + 0.4); granny.setFace('cheer'); hat(granny, '#ffd166'); dance(granny, t * 1.3, 0); granny.torso.rotation.z = Math.sin(t * 5) * 0.25; [[-30.8, -4.6], [-21.2, -4.6]].forEach(([x, z], i) => { const g = guests[i]; place(g, Y + x, 0, z); faceTo(g, Y - 26, -1.5); g.setFace('cheer'); clap(g, t, i); }); });

  // 17.45 "And me?"  — alone on the dark court
  const dribble = (lt, t, x, z, ph = 0) => {
    place(boy, x, 0, z); faceTo(boy, C, -22.65); boy.setFace('determined');
    const k = t * 9 + ph; boy.pose({ t, crouch: 0.25, walk: 0.15, phase: k * 0.5 }); dribbleArm(boy, k);
    const h = handPos(boy, 4.2, 1.0); ball.visible = true; const bounce = Math.abs(Math.cos(k * 0.5));
    ball.position.set(h[0] + 0.5 * Math.cos(boy.root.rotation.y), 0.48 + bounce * 3.5, h[2]); ball.rotation.x = t * 6;
  };
  add(17.45, 18.55, 'court', 'courtNight',
    cam([C + 2, 30, 6], [C, 0, -13], [C + 1.5, 22, 0], [C, 0, -13], 46),
    (lt, t) => { sets.court.update(t, true, 0); dribble(lt, t, C + 0.5, -13); });
  // 18.55 "I practiced basketball."
  add(18.55, 20.45, 'court', 'courtNight',
    cam([C + 3, 3.5, -4], [C, 7, -20], [C + 2, 4.5, -7], [C, 8.5, -22], 42),
    (lt, t) => {
      sets.court.update(t, true, 0); const bx = C + 1.5, bz = -13; place(boy, bx, 0, bz); faceTo(boy, C, -22.65); boy.setFace('determined');
      if (lt < 0.8) { dribble(lt, t, bx, bz); return; }
      const u = lt - 0.8; const jump = Math.max(0, Math.sin(clamp((u - 0.25) / 0.5) * Math.PI)) * 1.2; boy.pose({ t, crouch: u < 0.25 ? 0.4 : 0 }); boy.root.position.y = jump; shootArms(boy, ramp(u, 0.2, 0.5));
      ball.visible = true; const rel = 0.5, dur = 0.5; const h = handPos(boy, 8.2 + jump, 0.6);
      if (u < rel) ball.position.set(...h); else if (u < rel + dur) ball.position.set(...arc(h, RIM, (u - rel) / dur, 3.2)); else { const d = u - rel - dur; ball.position.set(RIM[0], Math.max(0.48, 9.2 - 40 * d * d), RIM[2] + d); }
    });

  // 20.45 "Then came the summer game"
  add(20.45, 22.5, 'court', 'courtDay',
    cam([C - 26, 30, 30], [C, 2, -4], [C + 14, 24, 26], [C, 2, -8], 52, 50, { shake: 0.04 }),
    (lt, t) => { court(t, 0); crowdAt(t, 'cheer'); opp.forEach((o, i) => { place(o, C - 4 + i * 4, 0, -8 - i * 2.5); faceTo(o, C, 4); o.pose({ t, walk: 1, phase: t * 6 + i }); }); });
  // 22.50 "Everybody laughed when I walked onto the court."
  add(22.5, 23.75, 'court', 'courtDay',
    cam([C + 1.5, 4.8, 6], [C, 4.4, 14], [C + 1.2, 4.7, 4.5], [C, 4.4, 14], 38),
    (lt, t) => { court(t, 0); const z = 14 - lt * 2.4; place(boy, C, 0, z); boy.setFace('worried'); boy.pose({ t, walk: 1, phase: -z * 1.25, headYaw: Math.sin(lt * 3) * 0.3 }); crowdAt(t, 'laugh'); });
  add(23.75, 24.95, 'court', 'courtDay',
    cam([C - 9, 6, 10], [C - 21, 4.5, 4], [C - 10, 6.4, 8], [C - 21, 4.5, 2], 44),
    (lt, t) => { court(t, 0); crowdAt(t, 'laugh'); place(kevin, C - 15.5, 0, 6, -Math.PI / 2 - 0.4); laugh(kevin, t, 1); });
  // 24.95 "But then I got the ball." (steal on "got" ≈ 25.5)
  add(24.95, 26.45, 'court', 'courtDay',
    cam([C - 10, 4.6, -5], [C + 0.2, 3, -8.6], [C - 8.5, 4.0, -5.8], [C + 0.2, 2.8, -8.6], 40, 36),
    (lt, t) => {
      court(t, 0); const o = opp[0]; place(o, C + 0.8, 0, -9.5, FWD); o.setFace(lt > 0.75 ? 'shocked' : 'smirk'); const k = t * 9; o.pose({ t, crouch: 0.25 }); dribbleArm(o, k);
      place(boy, C - 0.5, 0, -7.3); faceTo(boy, C + 0.8, -9.5); boy.setFace('determined'); boy.pose({ t, crouch: 0.3, reachR: ramp(lt, 0.4, 0.6) });
      ball.visible = true; const steal = ramp(lt, 0.5, 0.7); const h0 = handPos(o, 4.2, 1.0), b0 = [h0[0] - 0.5, 0.48 + Math.abs(Math.cos(k * 0.5)) * 3.5, h0[2]], h1 = handPos(boy, 4.0, 1.1);
      ball.position.set(lerp(b0[0], h1[0], steal), lerp(b0[1], h1[1], steal), lerp(b0[2], h1[2], steal));
    });
  // 26.45–28.1 HUSS! HUSS! HUSS! HUSS! (26.65 / 26.95 / 27.23 / 27.53)
  swish(26.45, 26.8, 26.65, [C - 13, 3.2, -6], [C, 8.5, -22], [C - 12.5, 3.5, -7], [C, 8.7, -22], [C - 10, -13], { fov: 44, home: 8 });
  swish(26.8, 27.09, 26.95, [C + 1, 2.5, -20], [C, 9.3, -22.6], [C + 0.8, 2.7, -20.3], [C, 9.3, -22.6], [C + 9, -12], { fov: 54, home: 20 });
  swish(27.09, 27.38, 27.23, [C + 16, 5, -10], [C + 4, 7, -18], [C + 15.5, 5.3, -11], [C + 2, 8, -20], [C + 9, -12], { fov: 46, home: 34 });
  swish(27.38, 28.15, 27.53, [C - 3, 7, -14], [C, 9.2, -22.6], [C - 4.5, 6, -12], [C, 9, -22.6], [C, 1], { fov: 46, home: 46, flight: 0.8, apex: 9 });
  // 28.15 "I scored fifty points all by myself."
  add(28.15, 30.5, 'court', 'courtDay',
    cam([C + 2, 13, -24], [C, 17, -34], [C, 9, -14], [C + 1, 6, 2], 44, 48, { ease: easeInOut }),
    (lt, t) => { court(t, Math.round(lerp(46, 50, ramp(lt, 0, 0.6)))); crowdAt(t, 'cheer'); place(boy, C, 0, -4, FWD); boy.setFace('smile'); cheer(boy, t); });
  // 30.50 "Kevin asked,"
  add(30.5, 31.45, 'court', 'courtDay',
    cam([C + 6, 4.5, 2], [C - 1, 3.8, -5], [C + 5, 4.4, 0.5], [C - 1, 3.8, -5], 44),
    (lt, t) => { court(t, 50); crowdAt(t, 'cheer'); const x = lerp(C - 7, C - 3, easeOut(clamp(lt / 0.8))); place(kevin, x, 0, -3.5); faceTo(kevin, C + 1, -6); kevin.setFace('shocked'); kevin.pose({ t, walk: lt < 0.8 ? 1 : 0, phase: t * 8 }); place(boy, C + 1, 0, -6); faceTo(boy, C - 3, -3.5); boy.pose({ t }); });
  // 31.45 "how did you get so good?"
  add(31.45, 32.9, 'court', 'courtDay',
    cam([C - 1.5, 5.0, -10.5], [C - 3, 4.6, -3.5], [C - 2, 4.9, -8.8], [C - 3, 4.6, -3.5], 36),
    (lt, t) => { place(kevin, C - 3, 0, -3.5); faceTo(kevin, C + 1, -6); kevin.setFace('shocked'); kevin.pose({ t }); kevin.armL.pivot.rotation.set(-2.1, 0, 0.6); kevin.armL.knee.rotation.x = -2.0; kevin.armR.pivot.rotation.set(-2.1, 0, -0.6); kevin.armR.knee.rotation.x = -2.0; place(boy, C + 1, 0, -6); faceTo(boy, C - 3, -3.5); boy.pose({ t }); crowdAt(t, 'cheer'); court(t, 50); });
  // 32.90 "I said," 33.55 "while you were partying."
  add(32.9, 35.3, 'court', 'courtDay',
    cam([C - 2.6, 5.0, -3.4], [C + 1, 4.65, -6], [C - 1.4, 4.8, -4.6], [C + 1, 4.65, -6], 36, 30),
    (lt, t) => { place(boy, C + 1, 0, -6); faceTo(boy, C - 3, -3.5); boy.setFace(lt > 0.6 ? 'smirk' : 'neutral'); boy.pose({ t, headYaw: -0.2 }); ball.visible = true; const h = handPos(boy, 5.0 + Math.abs(Math.sin(t * 9)) * 1.5, 1.0); ball.position.set(...h); ball.rotation.y = t * 14; place(kevin, C - 3, 0, -3.5); faceTo(kevin, C + 1, -6); kevin.pose({ t }); court(t, 50); });

  // 35.30 "The next night, nobody was partying."  (empty yard, lights off)
  add(35.3, 37.55, 'yard', 'courtNight',
    cam([Y + 30, 30, 56], [Y - 4, 2, -4], [Y + 14, 18, 36], [Y - 6, 2, -4], 50),
    () => {}, { quiet: true });
  // 37.55 "Kevin practiced guitar,"
  add(37.55, 39.0, 'yard', 'courtNight',
    cam([Y + 8, 4.5, 16], [Y + 4, 4, 8], [Y + 6.5, 4.4, 13.5], [Y + 4, 4.2, 8], 40),
    (lt, t) => { place(kevin, Y + 4, 0, 8, FWD - 0.3); kevin.setFace('determined'); gtr.visible = true; kevin.pose({ t }); kevin.armL.pivot.rotation.set(-1.3, 0, 0.9); kevin.armL.knee.rotation.x = -0.6; kevin.armR.pivot.rotation.set(-0.7 + Math.sin(t * 14) * 0.25, 0, -0.2); kevin.armR.knee.rotation.x = -1.3; kevin.neck.rotation.x = 0.2; }, { quiet: true });
  // 39.00 "Linda practiced karate,"
  add(39.0, 40.5, 'yard', 'courtNight',
    cam([Y - 20, 3.0, 17], [Y - 24, 4, 9], [Y - 21, 3.5, 15], [Y - 24, 4, 9], 44),
    (lt, t) => { place(linda, Y - 24, 0, 9); faceTo(linda, Y - 20, 17); linda.root.rotation.y += 0.6; linda.setFace('determined'); linda.pose({ t });
      const k = Math.max(0, Math.sin(t * 6)); linda.legR.pivot.rotation.x = -1.7 * k; linda.legR.knee.rotation.x = 0.9 * (1 - k);
      linda.armL.pivot.rotation.set(-1.4, 0, 0.3); linda.armL.knee.rotation.x = -1.9; linda.armR.pivot.rotation.set(-1.2 - k * 0.4, 0, -0.2); linda.armR.knee.rotation.x = -1.6 + k * 1.2; linda.torso.rotation.x = -0.15 * k; }, { quiet: true });
  // 40.50 "and grandma did push-ups."
  add(40.5, 42.05, 'yard', 'courtNight',
    cam([Y + 26, 3.4, 22], [Y + 23.5, 1.8, 9], [Y + 25.5, 3.1, 20.5], [Y + 23.5, 1.8, 9], 46),
    (lt, t) => { const up = 0.5 + 0.5 * Math.sin(t * 6); place(granny, Y + 20, 0.95 + up * 0.7, 9); granny.root.rotation.set(-Math.PI / 2 + 0.12, -Math.PI / 2, 0, 'YXZ'); granny.setFace('determined');
      granny.pose({ t }); granny.armL.pivot.rotation.set(-1.5, 0, 0.25); granny.armR.pivot.rotation.set(-1.5, 0, -0.25); granny.armL.knee.rotation.x = -1.3 * (1 - up); granny.armR.knee.rotation.x = -1.3 * (1 - up); granny.neck.rotation.x = -0.9; }, { quiet: true });

  // 42.05 "So I threw my own party."
  add(42.05, 43.65, 'room', 'room',
    cam([R + 7, 7.5, 10], [R, 3.8, -5], [R + 3.5, 6.2, 5.5], [R + 0.4, 4.1, -5.6], 46, 42),
    (lt, t) => { place(boy, R - 0.1, 1.0, -7.4, FWD); boy.setFace('smile'); hat(boy, '#ff4d6d'); boy.pose({ t, sit: 1 }); boy.armR.pivot.rotation.set(-2.6 + Math.sin(t * 6) * 0.3, 0, 0.2); sets.room.bowl.userData.update(t, 0); });
  // 43.65 "My only guest was the mayor's goldfish." (fish turns on "goldfish" ≈ 44.8)
  add(43.65, 45.7, 'room', 'room',
    cam([R + 1.2, 5.6, 3.2], [R + 0.6, 4.2, -5.6], [R + 1.9, 4.3, 0.2], [R + 1.9, 3.95, -4.3], 40, 38, { ease: easeInOut }),
    (lt, t) => { place(boy, R - 0.1, 1.0, -7.4, FWD); hat(boy, '#ff4d6d'); boy.setFace(lt < 0.9 ? 'sad' : 'smile'); boy.pose({ t, sit: 1, headYaw: -0.4 }); sets.room.bowl.userData.update(t, ramp(lt, 1.0, 1.4)); });
  // 45.70 "He's actually a pretty good dancer."  — the goldfish dances, the boy joins in
  add(45.7, 48.72, 'room', 'room',
    cam([R + 1.9, 4.1, -1.1], [R + 1.9, 3.95, -4.3], [R + 2.2, 4.8, 2.4], [R + 1.0, 4.3, -5.6], 38, 42, { ease: easeInOut }),
    (lt, t) => {
      const bowl = sets.room.bowl; bowl.userData.update(t, 1); const f = bowl.userData.fish;
      f.position.x += Math.sin(t * 8) * 0.25; f.position.y += Math.abs(Math.sin(t * 8)) * 0.18; f.rotation.z = Math.sin(t * 8) * 0.5;
      place(boy, R - 0.1, 1.0, -7.4, FWD); hat(boy, '#ff4d6d'); boy.setFace('cheer'); dance(boy, t, 0); boy.pose({ t, sit: 1 }); const s2 = Math.sin(t * 8); boy.armL.pivot.rotation.set(-2.6 + s2 * 0.5, 0, -0.35); boy.armR.pivot.rotation.set(-2.6 - s2 * 0.5, 0, 0.35); boy.torso.rotation.z = s2 * 0.15;
    });
  return sh;
}
