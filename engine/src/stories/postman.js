// "Tous les enfants ressemblent à leur père… sauf moi" — synced to the provided 74.84 s voiceover (unchanged). No text.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { npcSpec } from '../character.js';
import { partyHat, cake } from '../sets_party.js';
import { buildLiving, buildBed, Q } from '../sets_console.js';
import { rng, canvasTex, clamp, smooth, easeInOut, easeOut, easeIn, lerp } from '../util.js';

const std = (c, r = 0.8, m = 0, e = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...e });
const rb = (p, w, h, d, r, mat, x, y, z) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
const bx = (p, w, h, d, mat, x, y, z, sh = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = sh; m.receiveShadow = true; p.add(m); return m; };
const ramp = (lt, a, b) => smooth((lt - a) / (b - a));
const FWD = Math.PI, X = 23000, L = Q.living, BD = Q.bed;
const HX = X + 2.5; // narrator's front door area
export const C = {}, sets = {}, P = {};
function place(ch, x, y, z, ry = 0) { ch.root.visible = true; ch.root.position.set(x, y, z); ch.root.rotation.set(0, ry, 0); ch.root.scale.setScalar(ch.userData.s || 1); }
function faceTo(ch, x, z) { const p = ch.root.position; ch.root.rotation.y = Math.atan2(-(x - p.x), -(z - p.z)); }

const plaid = (a, b) => canvasTex(THREE, 64, 64, (c) => { c.fillStyle = a; c.fillRect(0, 0, 64, 64); c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(0, 20, 64, 10); c.fillRect(20, 0, 10, 64); c.fillStyle = b; c.fillRect(0, 48, 64, 4); c.fillRect(48, 0, 4, 64); }, { repeat: [3, 3] });
const stripes = (a, b) => canvasTex(THREE, 64, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? b : a; c.fillRect(0, i * 8, 64, 8); } }, { repeat: [1, 3] });
function dress(ch, tex) { const m = ch.torso.children[0].material; m.map = tex; m.color.set('#ffffff'); m.needsUpdate = true; }
const curls = (ch, col) => { const r = rng(7); for (let i = 0; i < 16; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26 + r() * 0.08, 0), std(col, 0.9)); const a = r() * Math.PI * 2, el = r() * 1.2; b.position.set(Math.cos(a) * 0.62 * Math.cos(el * 0.6), 1.15 + Math.sin(el) * 0.3, Math.sin(a) * 0.62 * Math.cos(el * 0.6) - 0.05); b.castShadow = true; ch.neck.add(b); } };
const stache = (ch, col, w = 0.7) => rb(ch.neck, w, 0.16, 0.1, 0.05, std(col, 0.9), 0, 0.43, 0.64);
const beard = (ch) => { rb(ch.neck, 1.3, 1.1, 0.5, 0.25, std('#1b1b1f', 1), 0, 0.15, 0.48); rb(ch.neck, 0.8, 0.22, 0.12, 0.06, std('#1b1b1f', 1), 0, 0.5, 0.66); };

function buildSuburb(scene) {
  const g = new THREE.Group(); scene.add(g);
  const grass = canvasTex(THREE, 256, 256, (c, w, h) => { const r = rng(2); c.fillStyle = '#5fbf4a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(30,100,30,0.3)' : 'rgba(170,230,110,0.3)'; c.fillRect(r() * w, r() * h, 1.5, 4); } }, { repeat: [60, 60] });
  bx(g, 600, 0.2, 600, std('#ffffff', 1, 0, { map: grass }), X, -0.1, 0, false);
  bx(g, 600, 0.1, 12, std('#5b6070', 0.9), X, 0.02, 8, false); for (let x = -290; x < 290; x += 8) bx(g, 3.6, 0.03, 0.35, std('#ffd43b', 0.7), X + x, 0.1, 8, false);
  for (const z of [0.5, 15.5]) bx(g, 600, 0.35, 3, std('#ced4da', 0.8), X, 0.17, z, false);
  // houses (narrator's blue house in the middle at x = X, front at z = -6)
  const cols = ['#4a7fc1', '#e8c77a', '#d9826b', '#8fc1a9', '#c9a0dc', '#f2a65a', '#7fb3d5'];
  const houses = [];
  const mkHouse = (x, z, col, face = 1, main = false) => {
    const h = new THREE.Group(); h.position.set(X + x, 0, z); h.rotation.y = face > 0 ? 0 : Math.PI; g.add(h);
    rb(h, 12, 9, 10, 0.15, std(col, 0.8), 0, 4.5, 0);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(9.2, 5, 4), std('#5b4a6e', 0.7)); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.8); roof.position.y = 11.4; roof.castShadow = true; h.add(roof);
    const hinge = new THREE.Group(); hinge.position.set(1.3, 0, 5.05); h.add(hinge); bx(hinge, 2.4, 4.6, 0.3, std(main ? '#c0392b' : '#6b3d1f', 0.6), 1.2, 2.3, 0); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), std('#fcc419', 0.3, 0.8)); knob.position.set(2.1, 2.3, 0.2); hinge.add(knob);
    if (main) { const dark = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.6), new THREE.MeshBasicMaterial({ color: '#2a1a12' })); dark.position.set(2.5, 2.3, 4.92); h.add(dark); }
    const winGlass = new THREE.MeshStandardMaterial({ color: '#bfe4ff', roughness: 0.1, metalness: 0.2, emissive: '#2a3a50', emissiveIntensity: 0.2, transparent: true, opacity: 0.45, depthWrite: false });
    for (const wx of [-3, 3]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.4), winGlass); w.position.set(wx === 3 ? 3.2 : -3, wx === 3 ? 7 : 3.8, 5.06); h.add(w); for (const s of [-1, 1]) bx(h, 0.4, 2.6, 0.15, std('#8b1a2b', 0.6), (wx === 3 ? 3.2 : -3) + s * 1.55, wx === 3 ? 7 : 3.8, 5.1); }
    const cw = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.4), winGlass); cw.position.set(-3.2, 7, 5.06); h.add(cw); for (const s of [-1, 1]) bx(h, 0.4, 2.6, 0.15, std('#8b1a2b', 0.6), -3.2 + s * 1.55, 7, 5.1);
    bx(h, 6, 0.4, 3, std('#a0703c', 0.7), 2.5, 0.2, 6.5); // porch step
    const curtains = [];
    if (main) for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.4), std('#e64980', 0.9, 0, { side: THREE.DoubleSide })); c.position.set(-3 + s * 0.65, 3.8, 5.0); h.add(c); curtains.push([c, s]); }
    houses.push(h); return { h, curtains, door: hinge };
  };
  const main = mkHouse(0, -6, '#4a7fc1', 1, true);
  [-34, -17, 17, 34, 51, -51].forEach((x, i) => mkHouse(x, -6, cols[(i + 1) % cols.length], 1));
  [-34, -17, 0, 17, 34].forEach((x, i) => mkHouse(x, 22, cols[(i + 3) % cols.length], -1));
  // bush + trash can under the narrator's window, mailbox at the curb
  for (const [bxp, bz] of [[-6, -0.2], [-0.6, -0.2], [7, 2.5]]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 1), std('#2f9e44', 1)); b.position.set(X + bxp, 1.2, bz); b.scale.y = 0.8; b.castShadow = true; g.add(b); }
  const bin = new THREE.Group(); bin.position.set(X - 3, 0, 0.6); g.add(bin); rb(bin, 1.6, 2.4, 1.6, 0.15, std('#2f6f4f', 0.6), 0, 1.2, 0); rb(bin, 1.7, 0.3, 1.7, 0.1, std('#245c41', 0.6), 0, 2.5, 0);
  const mailbox = new THREE.Group(); mailbox.position.set(X + 6, 0, 1.6); g.add(mailbox); bx(mailbox, 0.25, 3, 0.25, std('#6b4226'), 0, 1.5, 0); rb(mailbox, 1.0, 0.9, 1.6, 0.3, std('#e03131', 0.5), 0, 3.3, 0);
  // mountains + hot-air balloons + trees
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(40 + (i % 3) * 12, 50 + (i % 2) * 20, 6), std(['#7d8fbf', '#8e9ccf', '#9aa8d8'][i % 3], 1)); m.position.set(X - 180 + i * 60, 20, -200); g.add(m); const cap = new THREE.Mesh(new THREE.ConeGeometry(12, 14, 6), std('#f8f9fa', 1)); cap.position.set(m.position.x, m.position.y + 25 + (i % 2) * 10, -200); g.add(cap); }
  const balloons = []; for (let i = 0; i < 5; i++) { const b = new THREE.Group(); const s = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 12), std(['#ff6b6b', '#ffd43b', '#74c0fc', '#f783ac', '#69db7c'][i], 0.6)); s.scale.y = 1.2; b.add(s); bx(b, 1.2, 1, 1.2, std('#8a5a2b'), 0, -4.8, 0); b.position.set(X - 80 + i * 40, 40 + (i % 3) * 8, -120 - (i % 2) * 30); g.add(b); balloons.push(b); }
  for (let i = 0; i < 20; i++) { const x = -60 + i * 6.3; if (Math.abs(x) < 10) continue; const tr = new THREE.Mesh(new THREE.IcosahedronGeometry(1.8, 1), std('#40a040', 1)); tr.position.set(X + x, 4.2, 18.4); g.add(tr); bx(g, 0.4, 3, 0.4, std('#6b4226'), X + x, 1.5, 18.4); }
  // mail truck + dad's car
  const truck = new THREE.Group(); g.add(truck); rb(truck, 4.4, 4.2, 8, 0.3, std('#f8f9fa', 0.5), 0, 2.8, 0); rb(truck, 4.3, 2.4, 2.6, 0.3, std('#f8f9fa', 0.5), 0, 2.0, 5.0); bx(truck, 4.46, 0.5, 10, std('#1864ab'), 0, 2.4, 1); const tw = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.2), std('#2b3a4a', 0.1, 0.5)); tw.position.set(0, 3.0, 6.31); truck.add(tw);
  for (const [wx, wz] of [[-2.2, 3.5], [2.2, 3.5], [-2.2, -2.6], [2.2, -2.6]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.5, 16), std('#1b1b1f')); w.rotation.z = Math.PI / 2; w.position.set(wx, 0.8, wz); truck.add(w); }
  truck.traverse((o) => (o.castShadow = true));
  const car = new THREE.Group(); g.add(car); rb(car, 3.6, 1.4, 7, 0.3, std('#e8590c', 0.4, 0.3), 0, 1.2, 0); rb(car, 3.2, 1.2, 3.6, 0.3, std('#2b3a4a', 0.1, 0.6), 0, 2.4, -0.3); for (const [wx, wz] of [[-1.7, 2.2], [1.7, 2.2], [-1.7, -2.2], [1.7, -2.2]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.4, 14), std('#1b1b1f')); w.rotation.z = Math.PI / 2; w.position.set(wx, 0.6, wz); car.add(w); } car.traverse((o) => (o.castShadow = true));
  const stroller = new THREE.Group(); g.add(stroller); rb(stroller, 2, 1.4, 2.6, 0.3, std('#748ffc', 0.6), 0, 1.6, 0); const hood = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), std('#5c7cfa')); hood.position.set(0, 2.2, -0.9); hood.rotation.x = -0.6; stroller.add(hood); for (const [wx, wz] of [[-0.9, 1], [0.9, 1], [-0.9, -1], [0.9, -1]]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.1, 8, 16), std('#222')); w.rotation.y = Math.PI / 2; w.position.set(wx, 0.5, wz); stroller.add(w); }
  return { group: g, main, truck, car, stroller, bin, balloons, mailbox };
}

const SP = {
  kid: { skin: '#f3c9a0', shirt: '#ffffff', shirtAccent: '#2f9e44', pants: '#364fc7', shoes: '#2b2b2b', hair: null, hood: false, face: 'neutral', seed: 61 },
  dad: { skin: '#e9b98d', shirt: '#ffffff', shirtAccent: '#8a1c1c', pants: '#364fc7', shoes: '#3b2a1e', hair: null, hood: false, face: 'neutral', seed: 62 },
  post: { skin: '#f3c9a0', shirt: '#3b5ba5', shirtAccent: '#2c4a8a', pants: '#2c3e70', shoes: '#111', hair: null, hood: false, face: 'smile', seed: 63 },
  mom: { skin: '#f1c9a5', shirt: '#e64980', shirtAccent: '#e64980', pants: '#e64980', shoes: '#c2255c', hair: '#6b3d1f', hood: false, face: 'smile', seed: 64 },
  dadA: { skin: '#f1c9a5', shirt: '#1b1b1f', shirtAccent: '#1b1b1f', pants: '#495057', shoes: '#f8f9fa', hair: '#f2c14e', hood: false, face: 'cheer', seed: 65 },
  sonA: { skin: '#f1c9a5', shirt: '#1b1b1f', shirtAccent: '#1b1b1f', pants: '#495057', shoes: '#f8f9fa', hair: '#f2c14e', hood: false, face: 'cheer', seed: 65 },
  dadB: { skin: '#8d5a3b', shirt: '#6f42c1', shirtAccent: '#6f42c1', pants: '#212529', shoes: '#f8f9fa', hair: '#111', hood: false, face: 'cheer', seed: 66 },
  sonB: { skin: '#8d5a3b', shirt: '#6f42c1', shirtAccent: '#6f42c1', pants: '#212529', shoes: '#f8f9fa', hair: '#111', hood: false, face: 'cheer', seed: 66 },
  twin1: { skin: '#f3c9a0', shirt: '#20c997', shirtAccent: '#20c997', pants: '#343a40', shoes: '#fff', hair: null, hood: false, face: 'smile', seed: 67 },
  twin2: { skin: '#f3c9a0', shirt: '#20c997', shirtAccent: '#20c997', pants: '#343a40', shoes: '#fff', hair: null, hood: false, face: 'smile', seed: 67 },
  nDad: { skin: '#f1c9a5', shirt: '#868e96', shirtAccent: '#868e96', pants: '#343a40', shoes: '#222', hair: '#f2c14e', hood: false, face: 'neutral', seed: 68 },
  boyX: { skin: '#f3c9a0', shirt: '#fab005', shirtAccent: '#fab005', pants: '#1c7ed6', shoes: '#fff', hair: null, hood: false, face: 'smile', seed: 69 },
  xDad: { skin: '#c68b5e', shirt: '#1c7ed6', shirtAccent: '#1c7ed6', pants: '#212529', shoes: '#222', hair: '#111', hood: false, face: 'neutral', seed: 70 },
  baby: { skin: '#f3c9a0', shirt: '#ffd8a8', shirtAccent: '#ffd8a8', pants: '#ffd8a8', shoes: '#fff', hair: null, hood: false, face: 'baby', seed: 71 },
};

export default {
  duration: 74.84,
  setup({ scene, makeCharacter, world }) {
    sets.sub = buildSuburb(scene); sets.living = buildLiving(scene); sets.bed = buildBed(scene);
    for (const k in SP) { C[k] = makeCharacter(scene, SP[k]); C[k].userData = {}; }
    C.sonA.userData.s = 0.68; C.sonB.userData.s = 0.68; C.kid.userData.s = 0.72; C.twin1.userData.s = 0.66; C.twin2.userData.s = 0.66; C.boyX.userData.s = 0.7; C.baby.userData.s = 0.4; C.dad.userData.s = 1.15;
    // looks (as in the reference): dad bald + huge black beard + red plaid; kid & postman curly red hair + moustache
    dress(C.dad, plaid('#c92a2a', '#1b1b1f')); beard(C.dad);
    dress(C.kid, stripes('#2f9e44', '#fcc419')); curls(C.kid, '#e8590c'); stache(C.kid, '#e8590c', 0.5);
    curls(C.post, '#e8590c'); stache(C.post, '#e8590c');
    const cap = new THREE.Group(); const capM = std('#2c4a8a', 0.6); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.7, 0.45, 20), capM); cap.add(top); const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 20, 1, false, -Math.PI / 2, Math.PI), std('#111', 0.4)); brim.position.set(0, -0.18, 0.45); cap.add(brim); cap.position.set(0, 1.42, 0); C.post.neck.add(cap);
    const bag = rb(C.post.torso, 1.2, 1.2, 0.5, 0.15, std('#8a5a2b', 0.8), 1.25, 0.3, 0.15); const strap = bx(C.post.torso, 0.15, 2.6, 0.08, std('#6b3d1f'), 0.2, 1.1, 0.53); strap.rotation.z = 0.6;
    C.postBag = bag;
    for (const k of ['twin1', 'twin2', 'boyX', 'baby']) { curls(C[k], '#e8590c'); }
    stache(C.baby, '#e8590c', 0.6);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.8, 2.2, 24), std('#e64980', 0.5, 0.2, { emissive: '#5a0a2a', emissiveIntensity: 0.2 })); skirt.position.y = -0.8; skirt.castShadow = true; C.mom.hips.add(skirt);
    const mh = rb(C.mom.neck, 1.36, 1.9, 0.4, 0.15, std('#6b3d1f', 0.95), 0, 0.25, -0.62);
    C.momShine = []; for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ color: '#fff3bf', toneMapped: false })); s.position.set(-0.8 + (i % 4) * 0.5, -0.5 - Math.floor(i / 4) * 0.5, 0.95 + (i % 2) * 0.2); skirt.add(s); C.momShine.push(s); }
    C.headbands = [C.mom, C.post].map((ch) => { const hb = rb(ch.neck, 1.32, 0.22, 1.28, 0.08, std('#ffd43b'), 0, 1.0, 0); hb.visible = false; return hb; });
    C.dadB.userData.s = 1; C.dadA.userData.s = 1;
    // props
    P.socks = new THREE.Group(); for (const s of [-1, 1]) { rb(P.socks, 0.45, 1.3, 0.3, 0.12, std('#adb5bd'), s * 0.3, 0, 0); rb(P.socks, 0.45, 0.35, 0.8, 0.12, std('#adb5bd'), s * 0.3, -0.55, 0.25); } C.dad.armR.knee.add(P.socks); P.socks.position.set(0, -1.1, 0.4);
    P.bike = new THREE.Group(); const bm = std('#e03131', 0.4, 0.4); for (const z of [-1.4, 1.4]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.12, 8, 24), std('#222')); w.position.set(0, 0.9, z); w.rotation.y = Math.PI / 2; P.bike.add(w); } bx(P.bike, 0.15, 0.15, 2.8, bm, 0, 1.6, 0); bx(P.bike, 0.15, 1.0, 0.15, bm, 0, 2.0, -0.9); bx(P.bike, 0.15, 0.9, 0.15, bm, 0, 2.1, 1.1); bx(P.bike, 1.6, 0.12, 0.12, std('#222'), 0, 2.6, 1.1); const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.35, 0.12, 40, 8), std('#fcc419', 0.4)); bow.position.set(0, 2.7, -0.9); P.bike.add(bow); scene.add(P.bike);
    P.soup = new THREE.Group(); const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std('#f8f9fa', 0.4)); P.soup.add(bowl); const soupS = new THREE.Mesh(new THREE.CircleGeometry(0.5, 16), std('#f59f00', 0.3)); soupS.rotation.x = -Math.PI / 2; soupS.position.y = -0.05; P.soup.add(soupS); C.post.armR.knee.add(P.soup); P.soup.position.set(0, -1.1, 0.5);
    P.binoc = new THREE.Group(); for (const s of [-1, 1]) { const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.7, 12), std('#222', 0.4)); tb.rotation.x = Math.PI / 2; tb.position.x = s * 0.22; P.binoc.add(tb); } P.binoc.position.set(0, 0.62, 0.95); C.kid.neck.add(P.binoc);
    P.brief = rb(C.dad.armR.knee, 1.2, 0.9, 0.3, 0.08, std('#5a3a22'), 0, -1.5, 0.2);
    P.dumb = [C.mom, C.post].map((ch) => { const d = new THREE.Group(); bx(d, 0.12, 0.12, 0.9, std('#adb5bd', 0.3, 0.8), 0, 0, 0); for (const s of [-1, 1]) rb(d, 0.45, 0.45, 0.25, 0.08, std('#222'), 0, 0, s * 0.45); d.position.set(0, -1.1, 0.2); ch.armR.knee.add(d); return d; });
    P.cake = cake(sets.living.group, L - 1.5, 2.25, -0.6, 3); P.hat = partyHat('#ff4d6d'); P.hat.position.set(0.1, 1.35, 0); C.post.neck.add(P.hat);
    Object.assign(world.moods, {
      dusk: { top: '#6c7fd8', mid: '#c3a6e6', hor: '#ffd3c4', fog: '#d9c6e8', fogNear: 120, fogFar: 420, sun: '#ffe2c4', sunI: 2.6, hemiSky: '#efe6ff', hemiGround: '#6a8a50', hemiI: 1.5, lamp: 0, exposure: 1.05 },
      day: { top: '#4dabf7', mid: '#a5d8ff', hor: '#e7f5ff', fog: '#e7f5ff', fogNear: 120, fogFar: 420, sun: '#fff4e0', sunI: 3.0, hemiSky: '#e7f5ff', hemiGround: '#6a8a50', hemiI: 1.5, lamp: 0, exposure: 1.05 },
      indoor2: { top: '#000', mid: '#000', hor: '#000', fog: '#f0c8a0', fogNear: 60, fogFar: 160, sun: '#fff', sunI: 0, hemiSky: '#fff1e0', hemiGround: '#c0804e', hemiI: 1.5, lamp: 0, exposure: 1.05 },
    });
    world.sunOffset.set(-40, 80, 60);
  },
  update(t, ctx, shot) {
    const { world, renderer } = ctx; world.group.visible = false;
    for (const k in sets) sets[k].group.visible = shot.set === k;
    const m = shot.mood || 'dusk'; world.applyMood(m, m, 0, renderer);
    for (const k in SP) { C[k].root.visible = false; C[k].setFace(SP[k].face); }
    P.socks.visible = false; P.bike.visible = false; P.soup.visible = false; P.binoc.visible = false; P.brief.visible = false; P.hat.visible = false; P.cake.visible = false; P.dumb.forEach((d) => (d.visible = false)); C.headbands.forEach((h) => (h.visible = false));
    const S = sets.sub; S.truck.visible = false; S.car.visible = false; S.stroller.visible = false; S.main.curtains.forEach(([c, s]) => { c.scale.x = 0.25; c.position.x = -3 + s * 1.15; });
    S.balloons.forEach((b, i) => (b.position.y = 40 + (i % 3) * 8 + Math.sin(t * 0.3 + i) * 2));
    C.momShine.forEach((s, i) => (s.visible = Math.sin(t * 6 + i * 1.7) > 0.2));
    shot.act && shot.act(t - shot.start, t);
    if (shot.set === 'living') { sets.living.update(t, 'off'); P.cake.userData.update(t); }
    if (shot.set === 'bed') sets.bed.update(t, { dawn: 0.7, screen: 'off' });
  },
  overlay(t) {
    const o = { black: 0, white: 0, red: 0, old: 0 };
    if (t < 0.12) o.white = 1 - t / 0.12;
    const fl = (a, d, amt) => (t >= a && t < a + d ? (1 - (t - a) / d) * amt : 0);
    o.white = Math.max(o.white, fl(3.58, 0.12, 0.3), fl(3.98, 0.12, 0.3), fl(16.98, 0.15, 0.35));
    if (t > 74.6) o.black = clamp((t - 74.6) / 0.24);
    return o;
  },
  shots: shots(),
};

function walk(ch, t, x0, z0, x1, z1, k, face) { place(ch, lerp(x0, x1, k), 0, lerp(z0, z1, k)); faceTo(ch, x1 + (x1 - x0) * 10, z1 + (z1 - z0) * 10); if (face) ch.setFace(face); ch.pose({ t, walk: k < 1 ? 1 : 0, phase: t * 7 }); }
function flex(ch, t, ph = 0) { ch.setFace('cheer'); ch.pose({ t }); const s = Math.abs(Math.sin(t * 6 + ph)); ch.armL.pivot.rotation.set(-0.2, 0, 1.4); ch.armR.pivot.rotation.set(-0.2, 0, -1.4); ch.armL.knee.rotation.x = -1.6 - s * 0.4; ch.armR.knee.rotation.x = -1.6 - s * 0.4; ch.root.position.y += s * 0.1; }
function laughP(ch, t, ph = 0) { ch.setFace('laugh'); ch.pose({ t }); ch.torso.rotation.x = -0.22 + Math.sin(t * 16 + ph) * 0.07; ch.neck.rotation.x = -0.25; ch.armL.pivot.rotation.set(-0.7, 0, 0.3); ch.armL.knee.rotation.x = -1.7; ch.armR.pivot.rotation.set(-0.7, 0, -0.3); ch.armR.knee.rotation.x = -1.7; }
function wave(ch, t) { ch.pose({ t }); ch.armR.pivot.rotation.set(-2.8, 0, 0.3 + Math.sin(t * 9) * 0.3); ch.armR.knee.rotation.x = -0.3; }

function shots() {
  const sh = []; const add = (start, end, set, mood, from, to, fov, fovTo, act, more = {}) => sh.push({ start, end, set, mood, from: { pos: from[0], look: from[1] }, to: { pos: to[0], look: to[1] }, fov, fovTo: fovTo ?? fov, act, ...more });
  const pairs = (t, mode) => { [[C.dadA, C.sonA, -6], [C.dadB, C.sonB, 4]].forEach(([d, s], i) => { const x = X - 2.8 + i * 4.2; place(d, x, 0.35, 1.8, FWD); place(s, x + 1.9, 0.35, 1.8, FWD); for (const c of [d, s]) { if (mode === 'flex') flex(c, t, i); else if (mode === 'laugh') laughP(c, t, i); else c.pose({ t, walk: 1, phase: t * 7 }); } }); };

  // 0.00 "Dans cette ville, tous les enfants ressemblent exactement à leur père."
  add(0, 3.3, 'sub', 'dusk', [[X + 40, 46, 70], [X, 4, -10]], [[X + 6, 9, 32], [X, 4, 12]], 54, 48, (lt, t) => { [[C.dadA, C.sonA], [C.dadB, C.sonB]].forEach(([d, s], i) => { const z = 1.8, x = X - 14 + i * 10 + lt * 2.5; place(d, x, 0.35, z, -Math.PI / 2); place(s, x + 2.4, 0.35, z, -Math.PI / 2); for (const c of [d, s]) { c.setFace('smile'); c.pose({ t, walk: 1, phase: t * 7 }); } }); }, { ease: easeOut });
  // 3.56 "HUSS ! HUSS !" — fathers & sons flex in perfect sync
  add(3.3, 4.6, 'sub', 'dusk', [[X + 1, 4.6, 14], [X + 0.4, 3.8, 1.8]], [[X + 0.6, 4.3, 12.5], [X + 0.4, 3.9, 1.8]], 56, 54, (lt, t) => pairs(t, 'flex'), { impact: { at: 3.58, dur: 0.2, amt: 0.12 } });
  // 4.64 "même nez," 5.39 "mêmes cheveux," 6.24 "même rire."
  add(4.6, 5.35, 'sub', 'dusk', [[X - 1.9, 5.2, 8.6], [X - 1.9, 4.6, 1.8]], [[X - 1.9, 5.1, 7.8], [X - 1.9, 4.6, 1.8]], 42, 38, (lt, t) => { place(C.dadA, X - 2.9, 0.35, 1.8, FWD); place(C.sonA, X - 0.9, 0.35, 1.8, FWD); C.dadA.setFace('smirk'); C.sonA.setFace('smirk'); C.dadA.pose({ t, headYaw: 0.25 }); C.sonA.pose({ t, headYaw: -0.25 }); });
  add(5.35, 6.15, 'sub', 'dusk', [[X + 2.3, 5.2, 8.6], [X + 2.3, 4.6, 1.8]], [[X + 2.3, 5.1, 7.8], [X + 2.3, 4.6, 1.8]], 42, 38, (lt, t) => { place(C.dadB, X + 1.3, 0.35, 1.8, FWD); place(C.sonB, X + 3.3, 0.35, 1.8, FWD); C.dadB.pose({ t }); C.sonB.pose({ t }); C.dadB.setFace('smile'); C.sonB.setFace('smile'); });
  add(6.15, 7.05, 'sub', 'dusk', [[X + 0.6, 4.6, 14], [X + 0.4, 3.8, 1.8]], [[X + 0.5, 4.4, 12.5], [X + 0.4, 3.9, 1.8]], 56, 54, (lt, t) => pairs(t, 'laugh'));
  // 7.19 "Sauf moi."
  add(7.05, 8.1, 'sub', 'dusk', [[X + 1.2, 4.2, 7], [X, 3.9, 1.8]], [[X + 1.0, 4.1, 6.2], [X, 3.9, 1.8]], 40, 36, (lt, t) => { place(C.kid, X, 0.35, 1.8, FWD); C.kid.setFace('sad'); C.kid.pose({ t, headPitch: 0.2 }); });
  // 8.19 "Mon père est grand," 9.22 "chauve et possède une énorme barbe noire."
  add(8.1, 11.95, 'sub', 'dusk', [[X + 2.5, 1.2, 7.5], [X + 2.5, 2.5, 1]], [[X + 2.5, 6.8, 6.4], [X + 2.5, 6.4, 1]], 46, 40, (lt, t) => { place(C.dad, HX, 0.35, 1, FWD); C.dad.setFace(lt > 2 ? 'smile' : 'neutral'); C.dad.pose({ t }); C.dad.armL.pivot.rotation.set(-0.3, 0, 0.5); C.dad.armR.pivot.rotation.set(-0.3, 0, -0.5); C.dad.armL.knee.rotation.x = -1.5; C.dad.armR.knee.rotation.x = -1.5; });
  // 12.04 "Moi," 12.57 "j'ai les cheveux roux bouclés et une petite moustache."
  add(11.95, 15.45, 'sub', 'dusk', [[X + 1.0, 4.6, 7], [X + 0.3, 4.0, 2]], [[X + 0.6, 4.25, 4.3], [X + 0.3, 4.05, 2]], 42, 34, (lt, t) => { place(C.kid, X + 0.3, 0.35, 2, FWD); C.kid.setFace(lt > 1.6 ? 'smirk' : 'neutral'); C.kid.pose({ t }); if (lt > 2.0) { C.kid.armR.pivot.rotation.set(-2.5, 0, 0.6); C.kid.armR.knee.rotation.x = -1.4; } });
  // 15.56 "Et devinez qui d'autre ?" 16.98 "Le facteur."
  add(15.45, 16.95, 'sub', 'dusk', [[X + 0.8, 4.4, 5.2], [X + 0.3, 4.1, 2]], [[X + 0.7, 4.3, 4.8], [X + 0.3, 4.1, 2]], 36, 32, (lt, t) => { place(C.kid, X + 0.3, 0.35, 2, FWD); C.kid.setFace('smirk'); C.kid.pose({ t, headYaw: Math.sin(lt * 4) * 0.15 }); C.kid.armL.pivot.rotation.set(-0.6, 0, 0.9); C.kid.armR.pivot.rotation.set(-0.6, 0, -0.9); C.kid.armL.knee.rotation.x = -1.4; C.kid.armR.knee.rotation.x = -1.4; });
  add(16.95, 17.8, 'sub', 'dusk', [[X + 7.2, 5.0, 10], [X + 6, 4.6, 2.5]], [[X + 7.0, 4.9, 9], [X + 6, 4.7, 2.5]], 42, 38, (lt, t) => { place(C.post, X + 6, 0.35, 2.5, FWD - 0.2); C.post.setFace('smile'); wave(C.post, t); }, { impact: { at: 17.0, dur: 0.25, amt: 0.1 } });
  // 17.81 "Il passe trois fois par jour," — three quick visits to the mailbox
  add(17.8, 19.2, 'sub', 'day', [[X + 12, 6, 10], [X + 6, 2.5, 1.6]], [[X + 11, 6, 9], [X + 6, 2.5, 1.6]], 46, 46, (lt, t) => { const k = (lt * 2.2) % 1; walk(C.post, t, X + 14, 4, X + 7, 2.4, clamp(k * 1.4), 'smile'); if (k > 0.7) { C.post.armR.pivot.rotation.set(-1.6, 0, 0); } });
  // 19.28 "même le dimanche," 20.20 "même sans courrier."
  add(19.2, 20.15, 'sub', 'dusk', [[X + 4, 4, 9], [X + 3, 3, 1.5]], [[X + 4.5, 4, 8], [X + 3, 3, 1.5]], 46, 44, (lt, t) => { place(C.post, X + 4, 0.35, 3.2, FWD); C.post.setFace('smile'); wave(C.post, t); });
  add(20.15, 21.2, 'sub', 'dusk', [[X + 7.5, 4.6, 7.5], [X + 6, 3.8, 2.5]], [[X + 7.2, 4.4, 6.5], [X + 6, 3.8, 2.5]], 40, 36, (lt, t) => { place(C.post, X + 6, 0.35, 2.5, FWD - 0.3); C.post.setFace('smirk'); C.post.pose({ t }); const s = ramp(lt, 0.2, 0.5); C.post.armL.pivot.rotation.set(-0.9 * s, 0, 0.9 * s); C.post.armR.pivot.rotation.set(-0.9 * s, 0, -0.9 * s); C.post.armL.knee.rotation.x = -1.4 * s; C.post.armR.knee.rotation.x = -1.4 * s; });
  // 21.26 "Il n'oublie jamais mon anniversaire."
  add(21.2, 23.1, 'living', 'indoor2', [[L + 6, 6, -7], [L - 1, 3.6, 1]], [[L + 3, 5.4, -6], [L - 1, 3.6, 1]], 48, 44, (lt, t) => { P.cake.visible = true; place(C.kid, L - 3, 0, 2.5); faceTo(C.kid, L - 1.5, -0.6); C.kid.setFace('cheer'); C.kid.pose({ t }); place(C.post, L + 1.2, 0, 2.2); faceTo(C.post, L - 1.5, -0.6); P.hat.visible = true; C.post.setFace('cheer'); const s = Math.cos(t * 14); C.post.pose({ t }); C.post.armL.pivot.rotation.set(-1.2, 0, 0.45 + s * 0.18); C.post.armR.pivot.rotation.set(-1.2, 0, -0.45 - s * 0.18); });
  // 23.17 "L'année dernière, il m'a offert un vélo."
  add(23.1, 25.1, 'living', 'indoor2', [[L + 5, 5, -6], [L, 2.5, 2]], [[L + 3, 4, -4.5], [L, 2.5, 2]], 46, 42, (lt, t) => { P.bike.visible = true; P.bike.position.set(L, 0, 2); P.bike.rotation.y = 0.6; place(C.kid, L - 2.6, 0, 3.5); faceTo(C.kid, L, 2); C.kid.setFace(lt > 0.5 ? 'cheer' : 'shocked'); C.kid.pose({ t }); C.kid.armL.pivot.rotation.set(-2.8, 0, -0.4); C.kid.armR.pivot.rotation.set(-2.8, 0, 0.4); C.kid.root.position.y += Math.max(0, Math.sin(t * 10)) * 0.4; place(C.post, L + 2.8, 0, 4.2); faceTo(C.post, L - 2.6, 3.5); C.post.setFace('smile'); C.post.pose({ t }); });
  // 25.16 "Mon père, lui, m'a simplement donné des chaussettes."
  add(25.1, 27.7, 'living', 'indoor2', [[L - 1, 5.2, -6], [L - 1.4, 4.4, 2]], [[L - 1.2, 5.0, -4.5], [L - 1.4, 4.4, 2]], 46, 42, (lt, t) => { place(C.dad, L - 3, 0, 2.5); faceTo(C.dad, L + 0.5, 2.5); C.dad.setFace('smile'); C.dad.pose({ t }); C.dad.armR.pivot.rotation.set(-1.5, 0, 0); P.socks.visible = true; place(C.kid, L + 0.6, 0, 2.5); faceTo(C.kid, L - 3, 2.5); C.kid.setFace(lt > 1.0 ? 'sad' : 'neutral'); C.kid.pose({ t, headPitch: 0.25 * ramp(lt, 1, 1.5) }); });
  // 27.81 "Quand j'étais malade," 28.73 "il venait même m'apporter de la soupe."
  add(27.7, 30.9, 'bed', 'indoor2', [[BD + 12, 8, 11], [BD + 11, 3.2, 0]], [[BD + 11.5, 7, 9], [BD + 11, 3.2, 0]], 50, 46, (lt, t) => { place(C.kid, BD + 12, 2.7, 0.5); C.kid.root.rotation.set(-Math.PI / 2 + 0.25, Math.PI, 0, 'YXZ'); C.kid.setFace('sad'); C.kid.pose({ t }); const ent = easeOut(clamp(lt / 1.2)); place(C.post, lerp(BD + 3, BD + 8.2, ent), 0, 2.5); faceTo(C.post, BD + 12, 0.5); C.post.setFace('smile'); C.post.pose({ t, walk: ent < 1 ? 1 : 0, phase: t * 7 }); C.post.armR.pivot.rotation.set(-1.5, 0, -0.1); C.post.armR.knee.rotation.x = -0.5; P.soup.visible = true; });
  // 31.06 "Et chaque fois que papa part travailler, le facteur arrive exactement deux minutes après."
  add(30.9, 32.95, 'sub', 'dusk', [[X + 14, 5, 14], [X + 2, 2.5, 4]], [[X + 12, 5, 12], [X + 4, 2.5, 6]], 50, 50, (lt, t) => { const k = clamp(lt / 1.1); walk(C.dad, t, HX, 1.2, X + 8, 5.5, k, 'neutral'); P.brief.visible = true; const S = sets.sub; S.car.visible = true; const d = ramp(lt, 1.1, 2.0); S.car.position.set(X + 9 - d * 30, 0, 6); S.car.rotation.y = -Math.PI / 2; if (lt > 1.2) C.dad.root.visible = false; });
  add(32.95, 35.15, 'sub', 'dusk', [[X + 10, 4, 13], [X + 3, 3, 6]], [[X + 8, 4, 12], [X + 3, 3, 6]], 50, 48, (lt, t) => { const S = sets.sub; S.truck.visible = true; const k = easeOut(clamp(lt / 1.4)); S.truck.position.set(X + 40 - k * 36, 0, 6); S.truck.rotation.y = -Math.PI / 2; S.truck.position.y = Math.abs(Math.sin(t * 20)) * 0.03 * (1 - k); });
  // 35.24 "Maman dit qu'il adore simplement son travail."
  add(35.15, 37.45, 'sub', 'dusk', [[HX + 1, 5, 7.5], [HX, 4.4, 1]], [[HX + 0.8, 4.9, 6.2], [HX, 4.5, 1]], 42, 38, (lt, t) => { place(C.mom, HX, 0.35, 0.8, FWD); C.mom.setFace('smile'); wave(C.mom, t); });
  // 37.57 "Mais j'ai commencé à remarquer quelque chose d'étrange."
  add(37.45, 40.1, 'sub', 'dusk', [[X + 1.2, 4.6, 7], [X + 0.3, 4.0, 2]], [[X + 0.5, 4.15, 4.0], [X + 0.3, 4.05, 2]], 44, 34, (lt, t) => { place(C.kid, X + 0.3, 0.35, 2, FWD); C.kid.setFace(lt > 0.8 ? 'determined' : 'worried'); C.kid.pose({ t, headYaw: Math.sin(lt * 2.5) * 0.3 }); C.kid.armR.pivot.rotation.set(-2.2, 0, 0.6); C.kid.armR.knee.rotation.x = -1.8; });
  // 40.21 "Les jumeaux du voisin ont aussi les cheveux roux."
  add(40.1, 43.05, 'sub', 'dusk', [[X - 17, 4.5, 10], [X - 17, 3, 2]], [[X - 16, 4, 8], [X - 17, 3, 2]], 48, 44, (lt, t) => { place(C.nDad, X - 19.5, 0.35, 1.5, FWD); C.nDad.setFace('neutral'); C.nDad.pose({ t }); place(C.twin1, X - 16.8, 0.35, 2.2, FWD); place(C.twin2, X - 14.8, 0.35, 2.2, FWD); for (const c of [C.twin1, C.twin2]) { C.twin1.setFace('smile'); c.pose({ t: t * 1 }); wave(c, t); } });
  // 43.14 "Même chose pour le garçon d'en face."
  add(43.05, 45.0, 'sub', 'dusk', [[X + 16.8, 4.4, 8], [X + 16.8, 3.4, 15.5]], [[X + 16.8, 4.2, 9.4], [X + 16.8, 3.4, 15.5]], 46, 42, (lt, t) => { place(C.xDad, X + 15.5, 0.35, 15.5, 0); C.xDad.setFace('neutral'); C.xDad.pose({ t }); place(C.boyX, X + 18, 0.35, 15.5, 0); C.boyX.setFace('smile'); C.boyX.pose({ t }); });
  // 45.09 "Et le bébé du quartier avait déjà une moustache."
  add(45.0, 47.45, 'sub', 'dusk', [[X - 5.4, 3.4, 6.5], [X - 6, 2.5, 2.6]], [[X - 5.6, 3.1, 5.3], [X - 6, 2.5, 2.6]], 40, 34, (lt, t) => { const S = sets.sub; S.stroller.visible = true; S.stroller.position.set(X - 6, 0.35, 2.4); S.stroller.rotation.y = 0; place(C.baby, X - 6, 1.7, 2.6, FWD); C.baby.setFace(lt > 1.3 ? 'smirk' : 'baby'); C.baby.pose({ t, sit: 1 }); });
  // 47.56 "Hier," 48.36 "j'ai décidé de découvrir la vérité."
  add(47.45, 50.1, 'sub', 'dusk', [[X + 0.9, 4.3, 6.5], [X + 0.3, 4.0, 2]], [[X + 0.6, 4.2, 4.6], [X + 0.3, 4.05, 2]], 42, 36, (lt, t) => { place(C.kid, X + 0.3, 0.35, 2, FWD); C.kid.setFace('determined'); C.kid.pose({ t }); if (lt > 1.2) { P.binoc.visible = true; C.kid.armL.pivot.rotation.set(-1.7, 0, 0.5); C.kid.armR.pivot.rotation.set(-1.7, 0, -0.5); C.kid.armL.knee.rotation.x = -1.4; C.kid.armR.knee.rotation.x = -1.4; } });
  // 50.20 "Je me suis caché dans les buissons avec des jumelles."
  const hide = (t) => { place(C.kid, X + 7.2, 0.0, 2.0, FWD + 0.6); C.kid.pose({ t, crouch: 0.6 }); P.binoc.visible = true; C.kid.armL.pivot.rotation.set(-1.7, 0, 0.5); C.kid.armR.pivot.rotation.set(-1.7, 0, -0.5); C.kid.armL.knee.rotation.x = -1.4; C.kid.armR.knee.rotation.x = -1.4; };
  add(50.1, 52.4, 'sub', 'dusk', [[X + 10, 2.6, 7], [X + 7, 2.4, 2.5]], [[X + 9.2, 2.6, 6], [X + 7, 2.4, 2.5]], 42, 36, (lt, t) => { hide(t); C.kid.setFace('determined'); });
  // 52.51 "Papa est parti travailler." 54.00 "Deux minutes plus tard,"
  add(52.4, 53.9, 'sub', 'dusk', [[X + 12, 5, 13], [X + 3, 2.5, 4]], [[X + 11, 5, 12], [X + 3, 2.5, 5]], 50, 50, (lt, t) => { const k = clamp(lt / 1.0); walk(C.dad, t, HX, 1.2, X + 8, 5.5, k, 'neutral'); P.brief.visible = true; hide(t); });
  add(53.9, 55.15, 'sub', 'dusk', [[X + 8.4, 3.3, 4.2], [X + 7.2, 3.2, 2]], [[X + 8.2, 3.3, 3.8], [X + 7.2, 3.2, 2]], 36, 32, (lt, t) => { hide(t); C.kid.setFace('worried'); C.kid.root.rotation.y = FWD; });
  // 55.21 "Le camion du facteur s'est garé devant la maison."
  add(55.15, 57.35, 'sub', 'dusk', [[X - 8, 4, 14], [X + 2, 3, 6]], [[X - 6, 4, 13], [X + 3, 3, 6]], 50, 48, (lt, t) => { const S = sets.sub; S.truck.visible = true; const k = easeOut(clamp(lt / 1.6)); S.truck.position.set(X + 40 - k * 36, 0, 6); S.truck.rotation.y = -Math.PI / 2; });
  // 57.40 "Il a sonné."
  add(57.35, 58.3, 'sub', 'dusk', [[HX + 4.5, 6, 9], [HX + 0.6, 4.4, 1.5]], [[HX + 4, 5.8, 8.2], [HX + 0.6, 4.4, 1.5]], 42, 38, (lt, t) => { place(C.post, HX + 0.6, 0.35, 2.0, 0); C.post.setFace('smirk'); C.post.pose({ t }); C.post.armR.pivot.rotation.set(-1.7 + Math.sin(t * 20) * 0.05, 0, 0.2); C.post.armR.knee.rotation.x = -0.3; sets.sub.truck.visible = true; sets.sub.truck.position.set(X + 4, 0, 6); sets.sub.truck.rotation.y = -Math.PI / 2; });
  // 58.38 "Maman a ouvert la porte avec sa plus belle robe."
  add(58.3, 60.6, 'sub', 'dusk', [[HX - 2.5, 5, 8], [HX, 4.2, 0.6]], [[HX - 2, 4.8, 6.5], [HX, 4.2, 0.6]], 42, 36, (lt, t) => { place(C.mom, HX, 0.35, 0.6, FWD); C.mom.setFace('smile'); C.mom.pose({ t }); C.mom.armR.pivot.rotation.set(-2.6, 0, -0.6); C.mom.armR.knee.rotation.x = -1.6; place(C.post, HX + 2.4, 0.35, 2.6, 0.5); C.post.setFace('smile'); C.post.pose({ t }); });
  // 60.71 "Mais il n'avait aucune lettre."
  add(60.6, 62.1, 'sub', 'dusk', [[HX + 1.5, 4.8, 9.5], [HX + 0.5, 4.3, 3.2]], [[HX + 1.2, 4.7, 8.5], [HX + 0.5, 4.3, 3.2]], 40, 36, (lt, t) => { place(C.post, HX + 0.5, 0.35, 3.2, FWD); C.post.setFace('smirk'); C.post.pose({ t }); const s = ramp(lt, 0.1, 0.4); C.post.armL.pivot.rotation.set(-0.9 * s, 0, 0.9 * s); C.post.armR.pivot.rotation.set(-0.9 * s, 0, -0.9 * s); C.post.armL.knee.rotation.x = -1.4 * s; C.post.armR.knee.rotation.x = -1.4 * s; });
  // 62.18 "Il est entré." 63.12 "Puis les rideaux se sont fermés."
  add(62.1, 63.05, 'sub', 'dusk', [[HX + 4, 4.5, 9], [HX, 3.5, 1]], [[HX + 3.5, 4.5, 8.5], [HX, 3.5, 1]], 44, 44, (lt, t) => { walk(C.post, t, HX, 3.0, HX, -0.5, clamp(lt / 0.9), 'smile'); });
  add(63.05, 64.55, 'sub', 'dusk', [[X - 3, 5.6, 6.5], [X - 3, 3.8, -1]], [[X - 3, 5.2, 5.0], [X - 3, 3.8, -1]], 40, 36, (lt, t) => { const k = ramp(lt, 0.2, 0.9); sets.sub.main.curtains.forEach(([c, s]) => { c.scale.x = lerp(0.25, 1, k); c.position.x = -3 + s * lerp(1.15, 0.65, k); }); }, { after: true });
  // 64.65 "J'ai entendu leurs voix à l'intérieur :" 66.68 "HUSS ! HUSS ! HUSS !"
  const closed = () => sets.sub.main.curtains.forEach(([c, s]) => { c.scale.x = 1; c.position.x = -3 + s * 0.65; });
  add(64.55, 66.6, 'sub', 'dusk', [[X + 8.6, 3.2, 4.4], [X + 7.2, 3.1, 2]], [[X + 8.3, 3.2, 3.9], [X + 7.2, 3.1, 2]], 36, 32, (lt, t) => { closed(); hide(t); C.kid.root.rotation.y = FWD; C.kid.setFace('shocked'); C.kid.armL.pivot.rotation.set(-2.6, 0, 0.9); C.kid.armL.knee.rotation.x = -2.2; });
  const hussCut = (s, e, cam, look) => add(s, e, 'sub', 'dusk', [cam, look], [[cam[0], cam[1], cam[2] - 0.6], look], 44, 40, (lt, t) => { closed(); const h = sets.sub.main.h; h.position.x = X + Math.sin(lt * 60) * 0.06 * (1 - clamp(lt / 0.25)); }, { impact: { at: s + 0.04, dur: 0.22, amt: 0.15 } });
  hussCut(66.6, 66.95, [X - 3, 5.6, 6.2], [X - 3, 3.8, -1]); hussCut(66.95, 67.25, [X + 4, 8, 14], [X, 5, -6]); hussCut(67.25, 67.95, [X - 7, 6.5, 8], [X - 3, 4.5, -1]);
  // 68.02 "Inquiet," 68.80 "j'ai couru vers la fenêtre,"
  add(67.95, 70.05, 'sub', 'dusk', [[X + 4, 4, 10], [X - 1, 2.5, 2]], [[X + 1, 4, 9], [X - 3, 2.5, 1]], 48, 48, (lt, t) => { closed(); sets.sub.main.h.position.x = X; const k = clamp(lt / 1.6); place(C.kid, lerp(X + 7.2, X - 3, k), 0.35, lerp(2.2, 1.6, k)); faceTo(C.kid, X - 20, 1.6); C.kid.setFace('worried'); C.kid.pose({ t, run: k < 1 ? 1 : 0, phase: t * 12 }); });
  // 70.10 "grimpé sur une poubelle et collé mon visage contre la vitre."
  add(70.05, 72.9, 'sub', 'dusk', [[X - 1.5, 5.8, 6.5], [X - 3, 5.3, 1]], [[X - 2.4, 6.0, 4.6], [X - 3, 5.8, 0.6]], 44, 38, (lt, t) => { closed(); const k = easeOut(clamp(lt / 1.0)); place(C.kid, X - 3, lerp(0.35, 2.7, k), lerp(1.8, 0.7, k), 0); C.kid.setFace(lt > 1.4 ? 'shocked' : 'determined'); C.kid.pose({ t, crouch: 1 - k }); C.kid.armL.pivot.rotation.set(-2.6, 0, -0.3); C.kid.armR.pivot.rotation.set(-2.6, 0, 0.3); });
  // 72.95 "Ce que j'ai découvert m'a…" — through the window: mum and the postman doing a full-on workout
  add(72.9, 74.84, 'living', 'indoor2', [[L + 11, 6.2, 11.5], [L + 11, 3.8, 2]], [[L + 11, 5.4, 9.2], [L + 11, 3.8, 2]], 50, 46, (lt, t) => { [[C.mom, -1.4], [C.post, 1.4]].forEach(([c, dx], i) => { place(c, L + 11 + dx, 0, 2, FWD); c.setFace('determined'); const sq = Math.abs(Math.sin(t * 5 + i)); c.pose({ t, crouch: sq * 0.7 }); c.armR.pivot.rotation.set(-1.6 - sq * 1.2, 0, 0); c.armR.knee.rotation.x = -0.4; c.armL.pivot.rotation.set(-1.6 - sq * 1.2, 0, 0); P.dumb[i].visible = true; C.headbands[i].visible = true; }); });
  return sh;
}
