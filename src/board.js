// The chessboard on the table: a painted board, turned pieces with a comic outline, moves that slide or hop.
// Squares 0..63: file + rank * 8, a1 = 0. Seat 0 plays white from the near side; seat 1 sees the board turned round.
import * as THREE from 'three';
import { toTexture } from './cards.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
export const CELL = .66, SIZE = CELL * 8, RIM = .42;
const LIGHT = '#f0d9b5', DARK = '#b58863';

function paintBoard() {
  const S = 1600, pad = S * RIM / (SIZE + RIM * 2), c = (S - pad * 2) / 8, k = Object.assign(document.createElement('canvas'), { width: S, height: S }), g = k.getContext('2d');
  const wood = g.createLinearGradient(0, 0, S, S); wood.addColorStop(0, '#5a3720'); wood.addColorStop(.5, '#3d2414'); wood.addColorStop(1, '#2a180c');
  g.fillStyle = wood; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(0,0,0,${.05 + Math.random() * .08})`; g.lineWidth = 1 + Math.random() * 3; g.beginPath(); const y = Math.random() * S; g.moveTo(0, y); g.bezierCurveTo(S * .3, y + 20, S * .6, y - 20, S, y + 8); g.stroke(); }
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { g.fillStyle = (r + f) % 2 ? DARK : LIGHT; g.fillRect(pad + f * c, pad + r * c, c, c); }
  g.lineWidth = 10; g.strokeStyle = '#17161a'; g.strokeRect(pad, pad, c * 8, c * 8);
  g.fillStyle = '#f4e3c2'; g.font = `700 ${pad * .45}px Rajdhani, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 8; i++) { // letters along the near and far edges, numbers down the sides (rank 1 at the bottom of the picture)
    g.fillText('abcdefgh'[i], pad + (i + .5) * c, S - pad / 2); g.fillText(String(8 - i), pad / 2, pad + (i + .5) * c);
    g.save(); g.translate(pad + (i + .5) * c, pad / 2); g.rotate(PI); g.fillText('abcdefgh'[i], 0, 0); g.restore();
    g.save(); g.translate(S - pad / 2, pad + (i + .5) * c); g.rotate(PI); g.fillText(String(8 - i), 0, 0); g.restore();
  }
  return k;
}

// ---- pieces: turned profiles (x = radius, y = height) plus a few extra parts
const prof = pts => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 32);
const BASE = [[0, 0], [.24, 0], [.25, .035], [.22, .065], [.17, .09]];
function shapes() {
  const S = {};
  S.p = [prof([...BASE, [.12, .12], [.085, .27], [.125, .3], [.07, .32], [0, .32]]), new THREE.SphereGeometry(.105, 24, 16).translate(0, .4, 0)];
  S.r = [prof([...BASE, [.15, .12], [.145, .42], [.19, .45], [.19, .56], [0, .56]])];
  for (let i = 0; i < 4; i++) { const b = new THREE.BoxGeometry(.075, .07, .12); b.translate(0, .595, .145); b.rotateY(i * PI / 2 + PI / 4); S.r.push(b); }
  S.b = [prof([...BASE, [.13, .12], [.09, .4], [.15, .43], [.09, .46], [0, .46]]), new THREE.SphereGeometry(.12, 24, 16).scale(1, 1.45, 1).translate(0, .58, 0), new THREE.SphereGeometry(.045, 12, 8).translate(0, .78, 0)];
  S.q = [prof([...BASE, [.14, .12], [.095, .48], [.17, .52], [.1, .56], [.16, .66], [.19, .7], [0, .7]]), new THREE.SphereGeometry(.07, 16, 10).translate(0, .75, 0)];
  for (let i = 0; i < 8; i++) { const b = new THREE.SphereGeometry(.035, 10, 8); b.translate(Math.cos(i / 8 * PI * 2) * .17, .71, Math.sin(i / 8 * PI * 2) * .17); S.q.push(b); }
  S.k = [prof([...BASE, [.15, .12], [.1, .52], [.18, .56], [.11, .6], [.17, .74], [.12, .78], [0, .78]]), new THREE.BoxGeometry(.06, .22, .06).translate(0, .88, 0), new THREE.BoxGeometry(.18, .06, .06).translate(0, .9, 0)];
  // the knight: a horse head cut from a side outline, on the usual base
  const h = new THREE.Shape(); [[-.12, .1], [.13, .1], [.12, .3], [.2, .44], [.22, .54], [.17, .58], [.05, .56], [.07, .68], [0, .74], [-.06, .7], [-.15, .58], [-.16, .4]].forEach(([x, y], i) => h[i ? 'lineTo' : 'moveTo'](x, y));
  const head = new THREE.ExtrudeGeometry(h, { depth: .14, bevelEnabled: true, bevelSize: .025, bevelThickness: .03, bevelSegments: 2, curveSegments: 4 }); head.translate(0, 0, -.07); head.rotateY(-PI / 2);
  S.n = [prof([...BASE, [.15, .12], [0, .12]]), head];
  return S;
}

export function createBoard({ scene, camera }) {
  scene.add(new THREE.HemisphereLight('#fff6e8', '#3d3550', 2.1)); const sun = new THREE.DirectionalLight('#ffffff', 2.4); sun.position.set(-4, 10, 6); scene.add(sun);
  const root = new THREE.Group(); root.position.set(0, .02, .45); scene.add(root);
  const full = SIZE + RIM * 2, tex = toTexture(paintBoard()); tex.anisotropy = 4;
  const top = new THREE.Mesh(new THREE.PlaneGeometry(full, full), new THREE.MeshBasicMaterial({ map: tex })); top.rotation.x = -PI / 2; top.position.y = .143; root.add(top);
  const base = new THREE.Mesh(new THREE.BoxGeometry(full + .08, .14, full + .08), new THREE.MeshLambertMaterial({ color: '#24150b' })); base.position.y = .07; root.add(base);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(full + 1, full + 1), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .35, depthWrite: false })); shadow.rotation.x = -PI / 2; shadow.position.set(.18, .005, .25); root.add(shadow);
  const pos = s => V(((s & 7) - 3.5) * CELL, .14, (3.5 - (s >> 3)) * CELL);

  // square marks: the chosen piece, the last move, the check, and where the chosen piece may go
  const markGeo = new THREE.PlaneGeometry(CELL, CELL).rotateX(-PI / 2), dotGeo = new THREE.CircleGeometry(CELL * .17, 24).rotateX(-PI / 2), ringGeo = new THREE.RingGeometry(CELL * .36, CELL * .46, 32).rotateX(-PI / 2);
  const mat = (color, o) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, depthWrite: false });
  const M = { sel: mat('#ffe14a', .6), last: mat('#f6f669', .42), check: mat('#ff2a2a', .6), dot: mat('#17161a', .38), ring: mat('#17161a', .38) };
  const marks = new THREE.Group(); marks.position.y = .147; root.add(marks);
  const mark = (s, m, geo = markGeo) => { const o = new THREE.Mesh(geo, m); o.position.copy(pos(s)); o.position.y = 0; o.renderOrder = 2; marks.add(o); };

  const geos = shapes(), ink = new THREE.MeshBasicMaterial({ color: '#17161a', side: THREE.BackSide });
  const body = { w: new THREE.MeshLambertMaterial({ color: '#f3e4c4' }), b: new THREE.MeshLambertMaterial({ color: '#2e2420' }) };
  function makePiece(c) {
    const g = new THREE.Group(), side = c === c.toUpperCase() ? 'w' : 'b';
    for (const geo of geos[c.toLowerCase()]) { const a = new THREE.Mesh(geo, body[side]), o = new THREE.Mesh(geo, ink); o.scale.setScalar(1.07); o.position.y = -.008; g.add(o, a); }
    if (c.toLowerCase() === 'n') g.rotation.y = side === 'w' ? -PI / 2 : PI / 2; // knights show their profile to the players
    g.userData.c = c; root.add(g); return g;
  }
  let pieces = new Map(); // square -> piece group
  const tray = []; // captured pieces beside the board
  const jobs = new Set(); let now = 0;
  const tween = (dur, f) => new Promise(done => jobs.add({ t0: now, dur, f, done }));
  function place(board, taken) { // put every piece where the board says, at once
    for (const g of pieces.values()) root.remove(g); pieces = new Map();
    board.forEach((c, s) => { if (c) { const g = makePiece(c); g.position.copy(pos(s)); pieces.set(s, g); } });
    for (const g of tray.splice(0)) root.remove(g);
    (taken || [[], []]).forEach((list, p) => list.forEach((c, i) => { const g = makePiece(c); g.scale.setScalar(.62); g.position.copy(trayPos(p, i)); tray.push(g); }));
  }
  // what seat p has taken stands at that seat's right-hand side of the board
  const trayPos = (p, i) => { const side = p ? -1 : 1, row = Math.floor(i / 8); return V(side * (SIZE / 2 + RIM + .32 + row * .34), .0, side * (((i % 8) - 3.5) * .4)); };
  const same = (board) => board.every((c, s) => (pieces.get(s)?.userData.c || '') === c) && pieces.size === board.filter(Boolean).length;
  async function slide(g, to, hop) {
    const a = g.position.clone(), b = pos(to), h = hop ? .55 : .12 + a.distanceTo(b) * .04;
    await tween(hop ? .42 : .3 + a.distanceTo(b) * .03, e => { g.position.lerpVectors(a, b, e); g.position.y += Math.sin(PI * e) * h; });
  }
  return {
    root,
    orient(me) { root.rotation.y = me ? PI : 0; },
    // game: { board, last, taken }; animate: show the last move happening, then make sure everything matches
    async sync(game, { animate = false } = {}) {
      const L = game.last;
      if (animate && L && L.from !== undefined && pieces.get(L.from)) {
        const g = pieces.get(L.from), cap = pieces.get(L.capAt), runs = [];
        pieces.delete(L.from); if (cap && L.capAt !== L.from) pieces.delete(L.capAt);
        if (L.rook) { const r = pieces.get(L.rook[0]); if (r) { pieces.delete(L.rook[0]); pieces.set(L.rook[1], r); runs.push(slide(r, L.rook[1])); } }
        pieces.set(L.to, g); runs.push(slide(g, L.to, (L.piece || '').toLowerCase() === 'n'));
        if (cap && L.cap) { // the taken piece leaves the board for the tray
          const p = L.p, i = (game.taken?.[p]?.length || 1) - 1, a = cap.position.clone(), b = trayPos(p, i).applyEuler(new THREE.Euler()), s0 = cap.scale.x;
          tray.push(cap); runs.push(new Promise(r => setTimeout(r, 180)).then(() => tween(.5, e => { cap.position.lerpVectors(a, b, e); cap.position.y += Math.sin(PI * e) * 1.1; cap.scale.setScalar(s0 + (.62 - s0) * e); })));
        }
        await Promise.all(runs);
        if (L.promo) { root.remove(g); const q = makePiece(game.board[L.to]); q.position.copy(pos(L.to)); pieces.set(L.to, q); }
      }
      if (!same(game.board) || tray.length !== (game.taken || [[], []]).flat().length) place(game.board, game.taken);
    },
    // marks: { sel, targets: [squares], last: [from, to], check: square }
    marks({ sel = -1, targets = [], last = [], check = -1, board = [] } = {}) {
      marks.clear();
      for (const s of last) if (s >= 0) mark(s, M.last);
      if (check >= 0) mark(check, M.check);
      if (sel >= 0) mark(sel, M.sel);
      for (const s of targets) board[s] ? mark(s, M.ring, ringGeo) : mark(s, M.dot, dotGeo);
    },
    // the square under a window point, or -1
    pick(cx, cy) {
      const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1), camera);
      const hit = r.intersectObject(top)[0]; if (!hit) return -1;
      const p = root.worldToLocal(hit.point.clone()), f = Math.floor(p.x / CELL + 4), rk = Math.floor(4 - p.z / CELL);
      return f >= 0 && f < 8 && rk >= 0 && rk < 8 ? f + rk * 8 : -1;
    },
    // where a square shows in the window (for tests and hints)
    screen(s) { const w = root.localToWorld(pos(s)).project(camera); return [(w.x + 1) / 2 * innerWidth, (1 - w.y) / 2 * innerHeight]; },
    update(dt) { now += dt; for (const j of [...jobs]) { const k = Math.min(1, (now - j.t0) / j.dur), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; j.f(e); if (k === 1) { jobs.delete(j); j.done(); } } },
    clear() { for (const g of pieces.values()) root.remove(g); pieces = new Map(); for (const g of tray.splice(0)) root.remove(g); marks.clear(); },
  };
}
