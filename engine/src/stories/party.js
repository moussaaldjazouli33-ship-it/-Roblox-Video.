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
  duration: 40,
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
      courtDay: { top: '#2f7fe0', mid: '#6fb2f2', hor: '#cfe9ff', fog: '#cfe4f5', fogNear: 90, fogFar: 320, sun: '#fff4e0', sunI: 3.4, hemiSky: '#d6ebff', hemiGround: '#6a7a50', hemiI: 1.35, lamp: 0, exposure: 1.0 },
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
    if (shot.set === 'yard') sets.yard.update(t);
    if (shot.set === 'room') sets.room.update(t);
    if (shot.set === 'mansion') { sets.mansion.update(t); mayorCake.userData.update(t); mayorBowl.userData.update(t, shot.fishLook ? shot.fishLook(t - shot.start) : 0); sets.mansion.extra(t); }
    if (shot.set === 'street') streetFx.forEach((f) => f(t));
  },

  overlay(t) {
    const o = { black: 0, white: 0, red: 0, old: 0 };
    if (t < 0.12) o.white = 1 - t / 0.12;
    const fl = (a, d, amt) => (t >= a && t < a + d ? (1 - (t - a) / d) * amt : 0);
    o.white = Math.max(o.white, fl(20.5, 0.18, 0.55), fl(21.72, 0.18, 0.55), fl(22.9, 0.18, 0.55), fl(24.2, 0.3, 0.75), fl(14.0, 0.2, 0.5), fl(35.2, 0.15, 0.4));
    if (t > 39.75) o.black = (t - 39.75) / 0.25;
    return o;
  },
  shots: shots(),
};

function shots() {
  const Y = P.yard, C = P.court, R = P.room, M = O.mansion, sh = [];
  const add = (start, end, set, mood, cam, act, extra = {}) => sh.push({ start, end, set, mood, ...cam, act, ...extra });
  const cam = (p0, l0, p1 = p0, l1 = l0, fov = 42, fovTo, more = {}) => ({ from: { pos: p0, look: l0 }, to: { pos: p1, look: l1 }, fov, fovTo, ...more });
  const RIM = [C, 9.2, -22.65];

  // pool-party crowd on the deck
  const poolDancers = (t) => {
    const spots = [[-14, 6.5], [-10, 7.5], [-6, 6.8], [-2, 7.6], [2, 6.6], [-16, -6.8], [-8, -7.4], [0, -7]];
    spots.forEach(([x, z], i) => { const g = guests[i]; place(g, Y + x, 0.5, z, z > 0 ? FWD + (i - 3) * 0.1 : 0.2); g.setFace(i % 2 ? 'smile' : 'cheer'); dance(g, t, i * 1.3); if (i % 3 === 0) hat(g, ['#ff4d6d', '#ffd166', '#06d6a0'][i % 3]); });
  };

  // 1 — HOOK: crane dive into the pool party
  add(0, 1.6, 'yard', 'partyNight',
    cam([Y - 6, 22, 34], [Y - 6, 2, -2], [Y - 4, 5.5, 16], [Y - 6, 3, 0], 50, 42, { ease: easeOut, shake: 0.08 }),
    (lt, t) => poolDancers(t));
  // 2 — …except him. (alone on the curb, party lights far away)
  add(1.6, 3.0, 'street', 'partyNight',
    cam([3.5, 3.6, -22], [8.2, 3.0, -30], [5.6, 3.4, -25.5], [8.2, 3.1, -30], 40, 34, { shake: 0.02 }),
    (lt, t) => { place(boy, 8.3, 0.4, -30, Math.PI / 2 + 0.5); boy.setFace('sad'); boy.pose({ t, sit: 1, headPitch: 0.35 }); boy.armL.pivot.rotation.set(-0.9, 0, 0.2); boy.armR.pivot.rotation.set(-0.9, 0, -0.2); boy.armL.knee.rotation.x = -1.2; boy.armR.knee.rotation.x = -1.2; }, { wind: 0.3 });
  // 3 — Pool parties (cannonball!)
  add(3.0, 4.6, 'yard', 'partyNight',
    cam([Y + 10, 2.2, 13], [Y + 4, 3, -1], [Y + 9, 2.6, 12], [Y + 3, 2.5, -1], 46),
    (lt, t) => {
      poolDancers(t);
      const g = guests[9]; const k = clamp((lt - 0.2) / 0.9); const p = arc([Y + 9.5, 1.75, 0], [Y + 2, -3.5, 0], k, 5);
      place(g, p[0], p[1], p[2], -Math.PI / 2); g.setFace('cheer'); g.pose({ t, crouch: k > 0 ? 0.8 : 0, cower: k > 0 ? 0.6 : 0 }); g.root.rotation.x = -k * 0.6;
      if (k >= 1) g.root.visible = false;
    });
  // 4 — Pizza parties
  add(4.6, 6.2, 'yard', 'partyNight',
    cam([Y + 26, 6.5, -4], [Y + 20, 3.2, 5], [Y + 15, 6, -3.5], [Y + 20, 3.2, 5], 44),
    (lt, t) => {
      [[16.5, 7], [19.5, 7.2], [22.5, 7], [25, 6.4]].forEach(([x, z], i) => { const g = guests[i]; place(g, Y + x, 0, z, 0); g.setFace(i % 2 ? 'smile' : 'cheer'); g.pose({ t: t + i, reach: 0.5 + 0.3 * Math.sin(t * 5 + i) }); if (i === 1) hat(g, '#3a86ff'); });
      place(guests[5], Y + 28, 0, 1.5, FWD); dance(guests[5], t, 2);
    });
  // 5 — Birthday parties
  add(6.2, 7.8, 'yard', 'partyNight',
    cam([Y - 25, 5.4, 5], [Y - 26, 3.6, -6.5], [Y - 25.5, 4.8, 1.6], [Y - 26, 3.7, -6.5], 44),
    (lt, t) => { [[-30.8, -4.6], [-30.5, -8], [-21.2, -4.6], [-21.5, -8], [-26, -9.6]].forEach(([x, z], i) => { const g = guests[i]; place(g, Y + x, 0, z); faceTo(g, Y - 26, -6); hat(g, ['#ff4d6d', '#ffd166', '#06d6a0', '#8338ec', '#ff9f1c'][i]); g.setFace('cheer'); clap(g, t, i); }); });
  // 6 — Even the mayor's GOLDFISH had a birthday party!
  add(7.8, 10.4, 'mansion', 'mansion',
    cam([M + 16, 6.5, 16], [M + 16, 3.5, 4], [M + 18, 4.4, 8.2], [M + 18, 3.9, 4], 46, 34, { ease: easeInOut }),
    (lt, t) => {
      place(mayor, M + 14, 0, 0, 0); mayor.root.rotation.y = 0.5; clap(mayor, t); mayor.setFace('smile'); hat(mayor, '#ffd166', false);
      [[11, 2], [21, 1.5], [12, 8.5], [22, 7.5]].forEach(([x, z], i) => { const g = guests[i]; place(g, M + x, 0, z); faceTo(g, M + 18, 4); hat(g, ['#ff4d6d', '#06d6a0', '#8338ec', '#ff9f1c'][i]); g.setFace('cheer'); if (i < 2) clap(g, t, i * 2); else dance(g, t, i); });
    }, { fishLook: (lt) => ramp(lt, 1.6, 2.1) });

  // 7 — But while everyone partied… (night court, alone)
  const dribble = (lt, t, x, z, ph = 0) => {
    place(boy, x, 0, z); faceTo(boy, C, -22.65); boy.setFace('determined');
    const k = t * 9 + ph; boy.pose({ t, crouch: 0.25, walk: 0.15, phase: k * 0.5 }); dribbleArm(boy, k);
    const h = handPos(boy, 4.2, 1.0); ball.visible = true; const bounce = Math.abs(Math.cos(k * 0.5));
    ball.position.set(h[0] + 0.5 * Math.cos(boy.root.rotation.y), 0.48 + bounce * 3.5, h[2]); ball.rotation.x = t * 6;
  };
  add(10.4, 12.2, 'court', 'courtNight',
    cam([C + 7, 1.4, -6], [C, 3, -14], [C - 5, 2.2, -5], [C, 3, -14], 44),
    (lt, t) => { sets.court.update(t, true, 0); dribble(lt, t, C + 0.5 * Math.sin(lt), -13); });
  // 8 — …he secretly practiced. (shot + swish)
  add(12.2, 14.0, 'court', 'courtNight',
    cam([C + 3, 3.5, -4], [C, 7, -20], [C + 2, 4.5, -7], [C, 8.5, -22], 42),
    (lt, t) => {
      sets.court.update(t, true, 0);
      const bx = C + 1.5, bz = -13; place(boy, bx, 0, bz); faceTo(boy, C, -22.65); boy.setFace('determined');
      const jump = Math.max(0, Math.sin(clamp((lt - 0.35) / 0.5) * Math.PI)) * 1.2; boy.pose({ t, crouch: lt < 0.35 ? ramp(lt, 0, 0.3) * 0.5 : 0 }); boy.root.position.y = jump; shootArms(boy, ramp(lt, 0.3, 0.6));
      ball.visible = true; const rel = 0.6, dur = 0.55; const h = handPos(boy, 8.2 + jump, 0.6);
      if (lt < rel) ball.position.set(...h); else if (lt < rel + dur) ball.position.set(...arc(h, RIM, (lt - rel) / dur, 3.2)); else { const d = lt - rel - dur; ball.position.set(RIM[0], Math.max(0.48, 9.2 - 9.8 * d * d * 4), RIM[2] + d * 2); }
    });

  // ---------- the big summer game (day)
  const crowdAt = (t, mode) => crowd.forEach((c, i) => { const s = sets.court.seats[(i * 3) % sets.court.seats.length]; place(c, s[0], s[1] - 0.3, s[2], s[3] > 0 ? Math.PI / 2 : -Math.PI / 2); sitCrowd(c, t, mode, i * 0.7); });
  const players = (t, mode = 'idle') => opp.forEach((o, i) => { place(o, C - 4 + i * 4, 0, -8 - i * 2.5); faceTo(o, C, 4); if (mode === 'laugh') laugh(o, t, i); else o.pose({ t, crouch: 0.2 }); });

  // 9 — Then came the BIGGEST summer game!
  add(14.0, 16.2, 'court', 'courtDay',
    cam([C - 26, 30, 30], [C, 2, -4], [C + 14, 24, 26], [C, 2, -8], 52, 50, { shake: 0.04 }),
    (lt, t) => { sets.court.update(t, false, 0); crowdAt(t, 'cheer'); players(t); opp.forEach((o, i) => o.pose({ t, walk: 1, phase: t * 6 + i })); });
  // 10 — Everyone LAUGHED… (boy walks in, then the crowd)
  add(16.2, 17.3, 'court', 'courtDay',
    cam([C + 1.5, 4.8, 6], [C, 4.4, 14], [C + 1.2, 4.7, 4.5], [C, 4.4, 14], 38),
    (lt, t) => { sets.court.update(t, false, 0); const z = 14 - lt * 2.4; place(boy, C, 0, z); boy.setFace('worried'); boy.pose({ t, walk: 1, phase: -z * 1.25, headYaw: Math.sin(lt * 3) * 0.3 }); crowdAt(t, 'laugh'); });
  add(17.3, 18.4, 'court', 'courtDay',
    cam([C - 9, 6, 10], [C - 21, 4.5, 4], [C - 10, 6.4, 8], [C - 21, 4.5, 2], 44),
    (lt, t) => { sets.court.update(t, false, 0); crowdAt(t, 'laugh'); place(kevin, C - 15.5, 0, 6, -Math.PI / 2 - 0.4); laugh(kevin, t, 1); });
  // 11 — Until… (steal)
  add(18.4, 19.6, 'court', 'courtDay',
    cam([C - 10, 4.6, -5], [C + 0.2, 3, -8.6], [C - 9, 4.2, -5.6], [C + 0.2, 2.8, -8.6], 40, 36),
    (lt, t) => {
      sets.court.update(t, false, 0);
      const o = opp[0]; place(o, C + 0.8, 0, -9.5, FWD); o.setFace('smirk'); const k = t * 9; o.pose({ t, crouch: 0.25 }); dribbleArm(o, k);
      place(boy, C - 0.5, 0, -7.3); faceTo(boy, C + 0.8, -9.5); boy.setFace('determined'); boy.pose({ t, crouch: 0.3, reachR: ramp(lt, 0.45, 0.65) });
      ball.visible = true; const steal = ramp(lt, 0.55, 0.75);
      const h0 = handPos(o, 4.2, 1.0), b0 = [h0[0] - 0.5, 0.48 + Math.abs(Math.cos(k * 0.5)) * 3.5, h0[2]], h1 = handPos(boy, 4.0, 1.1);
      ball.position.set(lerp(b0[0], h1[0], steal), lerp(b0[1], h1[1], steal), lerp(b0[2], h1[2], steal));
      if (lt > 0.75) o.setFace('shocked');
    });

  // 12–15 — HUSS! ×4
  const shotAct = (bx, bz, rel, dur, apex, jumpH = 1.2) => (lt, t) => {
    sets.court.update(t, false, 0); crowdAt(t, lt > rel + dur ? 'cheer' : 'shock');
    place(boy, bx, 0, bz); faceTo(boy, C, -22.65); boy.setFace('determined');
    const jump = Math.max(0, Math.sin(clamp((lt - rel + 0.3) / 0.6) * Math.PI)) * jumpH; boy.pose({ t, crouch: lt < rel - 0.3 ? 0.45 : 0 }); boy.root.position.y = jump; shootArms(boy, ramp(lt, rel - 0.3, rel));
    ball.visible = true; const h = handPos(boy, 8.2 + jump, 0.6);
    if (lt < rel) ball.position.set(...h); else if (lt < rel + dur) ball.position.set(...arc(h, RIM, (lt - rel) / dur, apex)); else { const d = lt - rel - dur; ball.position.set(RIM[0], Math.max(0.48, 9.2 - 40 * d * d), RIM[2] + d * 1.5); }
    ball.rotation.x = -t * 12;
    const net = sets.court.hoops[0].net; const sw = lt > rel + dur ? Math.max(0, 1 - (lt - rel - dur) * 4) : 0; net.scale.set(1 - sw * 0.25, 1 + sw * 0.4, 1 - sw * 0.25);
    opp.forEach((o, i) => { place(o, bx + 2 + i * 1.5, 0, bz - 3 - i); faceTo(o, bx, bz); o.setFace('shocked'); o.pose({ t, cower: 0.2 }); });
  };
  add(19.6, 20.8, 'court', 'courtDay', cam([C - 13, 3.2, -6], [C, 8.5, -22], [C - 12, 3.8, -8], [C, 9, -22], 44, 44, { impact: { at: 20.5, dur: 0.3, amt: 0.15 } }), shotAct(C - 10, -13, 0.35, 0.55, 3.0));
  add(20.8, 22.0, 'court', 'courtDay',
    cam([C + 7, 3, -10], [C, 8, -20], [C + 6, 3.2, -11.5], [C, 8.6, -21], 50, 50, { impact: { at: 21.72, dur: 0.35, amt: 0.2 } }),
    (lt, t) => { // DUNK
      sets.court.update(t, false, 0); crowdAt(t, lt > 0.95 ? 'cheer' : 'shock');
      const k = easeIn(clamp(lt / 0.9)); const z = lerp(-11, -20.9, k); const jump = Math.sin(clamp((lt - 0.45) / 0.75) * Math.PI) * 3.8;
      place(boy, C, Math.max(0, jump), z, 0); boy.setFace('determined'); boy.pose({ t, run: lt < 0.5 ? 1 : 0, phase: -z * 1.2 });
      boy.armR.pivot.rotation.set(-3.0 * ramp(lt, 0.4, 0.8), 0, 0); boy.armR.knee.rotation.x = 0; boy.armL.pivot.rotation.set(-1.0, 0, 0.3);
      ball.visible = true; const h = handPos(boy, 9.4 + Math.max(0, jump), 0.7);
      if (lt < 0.92) ball.position.set(...h); else { const d = lt - 0.92; ball.position.set(RIM[0], Math.max(0.48, 9.0 - 40 * d * d), RIM[2]); }
      const net = sets.court.hoops[0].net; const sw = lt > 0.92 ? Math.max(0, 1 - (lt - 0.92) * 4) : 0; net.scale.set(1, 1 + sw * 0.5, 1);
      boy.root.rotation.x = 0;
    });
  add(22.0, 23.2, 'court', 'courtDay', cam([C + 16, 5, -10], [C + 4, 7, -18], [C + 15, 5.6, -12], [C + 2, 8, -20], 46, 46, { impact: { at: 22.9, dur: 0.3, amt: 0.15 } }), shotAct(C + 9, -12, 0.35, 0.55, 3.2));
  add(23.2, 24.6, 'court', 'courtDay',
    cam([C + 2, 6, 9], [C, 7, -6], [C + 1, 10.5, -10], [C, 9.2, -22.6], 46, 40, { impact: { at: 24.2, dur: 0.45, amt: 0.25 }, ease: easeInOut }),
    shotAct(C, 1, 0.2, 0.8, 9, 1.4));

  // 16 — 50 POINTS. All by himself!
  add(24.6, 26.6, 'court', 'courtDay',
    cam([C + 2, 13, -24], [C, 17, -34], [C, 9, -14], [C + 1, 6, 2], 44, 48, { ease: easeInOut }),
    (lt, t) => {
      sets.court.update(t, false, Math.min(50, Math.round(lerp(42, 50, ramp(lt, 0, 0.7)))));
      crowdAt(t, 'cheer'); place(boy, C, 0, -4, FWD); boy.setFace('smile'); cheer(boy, t);
    }, { wind: 1 });
  // 17 — Kevin: "Bro… how did you get SO good?!"
  add(26.6, 28.5, 'court', 'courtDay',
    cam([C - 1.5, 5.0, -10.5], [C - 3, 4.6, -3.5], [C - 2, 4.9, -8.8], [C - 3, 4.6, -3.5], 36),
    (lt, t) => { place(kevin, C - 3, 0, -3.5); faceTo(kevin, C + 1, -6); kevin.setFace('shocked'); kevin.pose({ t }); kevin.armL.pivot.rotation.set(-2.1, 0, 0.6); kevin.armL.knee.rotation.x = -2.0; kevin.armR.pivot.rotation.set(-2.1, 0, -0.6); kevin.armR.knee.rotation.x = -2.0; place(boy, C + 1, 0, -6); faceTo(boy, C - 3, -3.5); boy.pose({ t }); crowdAt(t, 'cheer'); sets.court.update(t, false, 50); });
  // 18 — "While you were PARTYING."
  add(28.5, 30.4, 'court', 'courtDay',
    cam([C - 2.2, 4.9, -3.9], [C + 1, 4.65, -6], [C - 1.4, 4.8, -4.6], [C + 1, 4.65, -6], 34, 30),
    (lt, t) => { place(boy, C + 1, 0, -6); faceTo(boy, C - 3, -3.5); boy.setFace('smirk'); boy.pose({ t, headYaw: -0.2 }); ball.visible = true; const h = handPos(boy, 5.0 + Math.abs(Math.sin(t * 9)) * 1.5, 1.0); ball.position.set(...h); ball.rotation.y = t * 14; place(kevin, C - 3, 0, -3.5); faceTo(kevin, C + 1, -6); kevin.pose({ t }); sets.court.update(t, false, 50); });

  // 19–21 — the next night the whole town practices
  add(30.4, 32.0, 'yard', 'partyNight',
    cam([Y + 8, 4.5, 16], [Y + 4, 4, 8], [Y + 6.5, 4.4, 13.5], [Y + 4, 4.2, 8], 40),
    (lt, t) => { place(kevin, Y + 4, 0, 8, FWD - 0.3); kevin.setFace('determined'); gtr.visible = true; kevin.pose({ t }); kevin.armL.pivot.rotation.set(-1.3, 0, 0.9); kevin.armL.knee.rotation.x = -0.6; kevin.armR.pivot.rotation.set(-0.7 + Math.sin(t * 14) * 0.25, 0, -0.2); kevin.armR.knee.rotation.x = -1.3; kevin.neck.rotation.x = 0.2; kevin.root.position.y = Math.abs(Math.sin(t * 7)) * 0.08; });
  add(32.0, 33.5, 'yard', 'partyNight',
    cam([Y - 20, 3.0, 17], [Y - 24, 4, 9], [Y - 21, 3.5, 15], [Y - 24, 4, 9], 44),
    (lt, t) => { // karate kicks
      place(linda, Y - 24, 0, 9); faceTo(linda, Y - 20, 17); linda.root.rotation.y += 0.6; linda.setFace('determined'); linda.pose({ t });
      const k = Math.max(0, Math.sin(t * 6)); linda.legR.pivot.rotation.x = -1.7 * k; linda.legR.knee.rotation.x = 0.9 * (1 - k);
      linda.armL.pivot.rotation.set(-1.4, 0, 0.3); linda.armL.knee.rotation.x = -1.9; linda.armR.pivot.rotation.set(-1.2 - k * 0.4, 0, -0.2); linda.armR.knee.rotation.x = -1.6 + k * 1.2; linda.torso.rotation.x = -0.15 * k;
    });
  add(33.5, 35.2, 'yard', 'partyNight',
    cam([Y + 26, 3.4, 22], [Y + 23.5, 1.8, 9], [Y + 25.5, 3.1, 20.5], [Y + 23.5, 1.8, 9], 46),
    (lt, t) => { // grandma push-ups
      const up = 0.5 + 0.5 * Math.sin(t * 6);
      place(granny, Y + 20, 0.95 + up * 0.7, 9); granny.root.rotation.set(-Math.PI / 2 + 0.12, -Math.PI / 2, 0, 'YXZ'); granny.setFace('determined');
      granny.pose({ t }); granny.armL.pivot.rotation.set(-1.5, 0, 0.25); granny.armR.pivot.rotation.set(-1.5, 0, -0.25); granny.armL.knee.rotation.x = -1.3 * (1 - up); granny.armR.knee.rotation.x = -1.3 * (1 - up);
      granny.neck.rotation.x = -0.9;
    });

  // 22 — his own party… only guest: the goldfish
  add(35.2, 38.0, 'room', 'room',
    cam([R + 7, 7.5, 10], [R, 3.8, -5], [R + 1.2, 5.6, 3.2], [R + 0.6, 4.2, -5.6], 46, 38, { ease: easeInOut }),
    (lt, t) => {
      place(boy, R - 0.1, 1.0, -7.4, FWD); boy.setFace(lt > 1.6 ? 'sad' : 'smile'); hat(boy, '#ff4d6d');
      boy.pose({ t, sit: 1, headYaw: lt > 1.6 ? -0.5 : 0 }); boy.armR.pivot.rotation.set(-1.6 - Math.sin(t * 3) * 0.1, 0, -0.5); boy.armR.knee.rotation.x = -1.6;
      sets.room.bowl.userData.update(t, ramp(lt, 1.8, 2.4));
    });
  // 23 — goldfish close-up (comment bait)
  add(38.0, 40.0, 'room', 'room',
    cam([R + 1.9, 4.1, -1.3], [R + 1.9, 3.95, -4.3], [R + 1.9, 4.0, -1.9], [R + 1.9, 3.95, -4.3], 38, 34),
    (lt, t) => { sets.room.bowl.userData.update(t, 1); place(boy, R - 0.1, 1.0, -7.4, FWD); boy.setFace('sad'); hat(boy, '#ff4d6d'); boy.pose({ t, sit: 1 }); });

  return sh;
}
