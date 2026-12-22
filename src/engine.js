// Chess (দাবা): two players, full rules. Pure rules: no screen, no network.
// The same file runs in the browser (bot, offline play) and on the server (the real online game).
// Squares 0..63: file + rank * 8, a1 = 0, h8 = 63. Pieces: PNBRQK white, pnbrqk black, '' empty. Seat 0 plays white.
export const FILES = 'abcdefgh';
export const sqName = s => FILES[s & 7] + ((s >> 3) + 1);
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const white = c => c && c === c.toUpperCase(), sideOf = c => c ? (white(c) ? 0 : 1) : -1;
const START = 'RNBQKBNR' + 'P'.repeat(8) + ''.padEnd(32, '.') + 'p'.repeat(8) + 'rnbqkbnr';
const KN = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]], KG = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], LINE = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const at = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8 ? f + r * 8 : -1;
export const HILL = new Set([27, 28, 35, 36]); // d4 e4 d5 e5: a king there wins in King of the Hill
export const VALUE = { p: 100, n: 310, b: 325, r: 500, q: 900, k: 0 };

export class Game {
  // hill: King of the Hill, a king that reaches the middle four squares wins. level: how hard the bot thinks (1..3)
  constructor({ rnd = Math.random, hill = false, level = 2 } = {}) {
    Object.assign(this, { n: 2, rnd, hill, level, round: 1, over: false, winner: -1, gained: 0, prize: 0, phase: 'move', turn: 0, castle: 'KQkq', ep: -1, half: 0, moves: 1, last: null, end: '', check: false, keys: [], taken: [[], []] });
    this.board = [...START].map(c => c === '.' ? '' : c);
    this.keys.push(this.key());
  }
  key() { return this.board.map(c => c || '.').join('') + this.turn + this.castle + this.ep; }
  king(p) { return this.board.findIndex(c => c === (p ? 'k' : 'K')); }
  // is square s attacked by side p?
  attacked(s, p) {
    const B = this.board, f = s & 7, r = s >> 3, own = c => c && sideOf(c) === p, is = (c, t) => own(c) && c.toLowerCase() === t;
    const dr = p ? 1 : -1; for (const df of [-1, 1]) { const q = at(f + df, r + dr); if (q >= 0 && is(B[q], 'p')) return true; } // a pawn of p sits behind s
    for (const [a, b] of KN) { const q = at(f + a, r + b); if (q >= 0 && is(B[q], 'n')) return true; }
    for (const [a, b] of KG) { const q = at(f + a, r + b); if (q >= 0 && is(B[q], 'k')) return true; }
    for (const [dirs, t] of [[DIAG, 'b'], [LINE, 'r']]) for (const [a, b] of dirs) {
      for (let k = 1; ; k++) { const q = at(f + a * k, r + b * k); if (q < 0) break; const c = B[q]; if (!c) continue; if (own(c) && (c.toLowerCase() === t || c.toLowerCase() === 'q')) return true; break; }
    }
    return false;
  }
  inCheck(p = this.turn) { const k = this.king(p); return k >= 0 && this.attacked(k, 1 - p); }
  // every move that follows the piece rules, before checking whether it leaves the king attacked
  pseudo(p) {
    const B = this.board, out = [], add = (from, to) => {
      const c = B[from]; if (c.toLowerCase() === 'p' && (to >> 3 === 7 || to >> 3 === 0)) for (const promo of 'qrbn') out.push({ from, to, promo }); else out.push({ from, to });
    };
    for (let s = 0; s < 64; s++) {
      const c = B[s]; if (!c || sideOf(c) !== p) continue; const t = c.toLowerCase(), f = s & 7, r = s >> 3;
      if (t === 'p') {
        const d = p ? -1 : 1, one = at(f, r + d);
        if (one >= 0 && !B[one]) { add(s, one); const two = at(f, r + 2 * d); if (r === (p ? 6 : 1) && !B[two]) add(s, two); }
        for (const df of [-1, 1]) { const q = at(f + df, r + d); if (q < 0) continue; if ((B[q] && sideOf(B[q]) !== p) || q === this.ep) add(s, q); }
      } else if (t === 'n' || t === 'k') {
        for (const [a, b] of t === 'n' ? KN : KG) { const q = at(f + a, r + b); if (q >= 0 && sideOf(B[q]) !== p) add(s, q); }
        if (t === 'k' && s === (p ? 60 : 4) && !this.attacked(s, 1 - p)) { // castling: the squares between are empty and the king never crosses an attacked one
          const [K, Q] = p ? ['k', 'q'] : ['K', 'Q'];
          if (this.castle.includes(K) && !B[s + 1] && !B[s + 2] && B[s + 3] === (p ? 'r' : 'R') && !this.attacked(s + 1, 1 - p) && !this.attacked(s + 2, 1 - p)) out.push({ from: s, to: s + 2 });
          if (this.castle.includes(Q) && !B[s - 1] && !B[s - 2] && !B[s - 3] && B[s - 4] === (p ? 'r' : 'R') && !this.attacked(s - 1, 1 - p) && !this.attacked(s - 2, 1 - p)) out.push({ from: s, to: s - 2 });
        }
      } else {
        const dirs = t === 'b' ? DIAG : t === 'r' ? LINE : [...DIAG, ...LINE];
        for (const [a, b] of dirs) for (let k = 1; ; k++) { const q = at(f + a * k, r + b * k); if (q < 0) break; if (!B[q]) { add(s, q); continue; } if (sideOf(B[q]) !== p) add(s, q); break; }
      }
    }
    return out;
  }
  // play a move on the board only; returns what it takes to undo it
  make(m) {
    const B = this.board, c = B[m.from], t = c.toLowerCase(), p = sideOf(c), u = { m, c, cap: B[m.to], capAt: m.to, castle: this.castle, ep: this.ep, half: this.half, rook: null };
    if (t === 'p' && m.to === this.ep && !B[m.to]) { u.capAt = m.to + (p ? 8 : -8); u.cap = B[u.capAt]; B[u.capAt] = ''; } // en passant
    B[m.to] = m.promo ? (p ? m.promo : m.promo.toUpperCase()) : c; B[m.from] = '';
    if (t === 'k' && Math.abs(m.to - m.from) === 2) { const [a, b] = m.to > m.from ? [m.from + 3, m.from + 1] : [m.from - 4, m.from - 1]; B[b] = B[a]; B[a] = ''; u.rook = [a, b]; }
    this.ep = t === 'p' && Math.abs(m.to - m.from) === 16 ? (m.from + m.to) / 2 : -1;
    let cs = this.castle; const drop = x => { cs = cs.replace(x, ''); };
    if (c === 'K') { drop('K'); drop('Q'); } if (c === 'k') { drop('k'); drop('q'); }
    for (const [sq, x] of [[0, 'Q'], [7, 'K'], [56, 'q'], [63, 'k']]) if (m.from === sq || m.to === sq) drop(x);
    this.castle = cs; this.half = t === 'p' || u.cap ? 0 : this.half + 1; this.turn = 1 - p;
    return u;
  }
  unmake(u) {
    const B = this.board, { m } = u; B[m.from] = u.c; B[m.to] = ''; B[u.capAt] = u.cap;
    if (u.rook) { const [a, b] = u.rook; B[a] = B[b]; B[b] = ''; }
    Object.assign(this, { castle: u.castle, ep: u.ep, half: u.half, turn: sideOf(u.c) });
  }
  legal(p = this.turn) { if (this.phase !== 'move' || p !== this.turn) return []; return this.pseudo(p).filter(m => { const u = this.make(m), ok = !this.inCheck(p); this.unmake(u); return ok; }); }
  // Seat p moves from -> to (promo: q r b n, a queen if left out). Returns what happened, or false.
  move(p, from, to, promo) {
    if (this.phase !== 'move' || p !== this.turn) return false;
    const ms = this.legal(p).filter(m => m.from === from && m.to === to); if (!ms.length) return false;
    const m = ms.find(x => x.promo === (promo || 'q')) || ms[0], san = this.san(m, ms), u = this.make(m);
    const res = { from, to, promo: m.promo || null, piece: u.c, cap: u.cap || null, capAt: u.capAt, rook: u.rook, san };
    if (u.cap) this.taken[p].push(u.cap);
    if (p) this.moves++;
    this.check = this.inCheck(this.turn); this.keys.push(this.key());
    const replies = this.legal(this.turn).length;
    if (!replies) this.finish(this.check ? p : -1, this.check ? 'mate' : 'stalemate');
    else if (this.hill && HILL.has(m.to) && u.c.toLowerCase() === 'k') this.finish(p, 'hill');
    else if (this.half >= 100) this.finish(-1, 'fifty');
    else if (this.keys.filter(k => k === this.keys.at(-1)).length >= 3) this.finish(-1, 'repeat');
    else if (this.bare()) this.finish(-1, 'material');
    res.check = this.check; res.end = this.end; res.san += this.end === 'mate' ? '#' : this.check ? '+' : '';
    this.last = { p, ...res }; return res;
  }
  // nobody can ever mate: kings alone, or one knight or bishop beside them
  bare() { const left = this.board.filter(c => c && c.toLowerCase() !== 'k').map(c => c.toLowerCase()); return !left.length || (left.length === 1 && 'nb'.includes(left[0])); }
  resign(p) { if (this.phase !== 'move') return false; this.finish(1 - p, 'resign'); this.last = { p, resign: true, end: 'resign' }; return { resign: true, end: 'resign' }; }
  finish(w, why) {
    Object.assign(this, { phase: 'over', over: true, winner: w, end: why });
    const mat = side => this.board.reduce((a, c) => a + (c && sideOf(c) === side ? VALUE[c.toLowerCase()] : 0), 0);
    this.gained = w >= 0 ? Math.max(0, Math.round((mat(w) - mat(1 - w)) / 100)) : 0; this.prize = w >= 0 ? 40 + this.gained * 5 : 0;
  }
  // short algebraic notation for the record: Nf3, exd5, O-O, e8=Q
  san(m, same) {
    const c = this.board[m.from], t = c.toLowerCase(), cap = !!this.board[m.to] || (t === 'p' && m.to === this.ep);
    if (t === 'k' && Math.abs(m.to - m.from) === 2) return m.to > m.from ? 'O-O' : 'O-O-O';
    if (t === 'p') return (cap ? FILES[m.from & 7] + 'x' : '') + sqName(m.to) + (m.promo ? '=' + m.promo.toUpperCase() : '');
    const rivals = this.legal(this.turn).filter(x => x.to === m.to && x.from !== m.from && this.board[x.from] === c);
    let dis = ''; if (rivals.length) dis = rivals.some(x => (x.from & 7) === (m.from & 7)) ? rivals.some(x => x.from >> 3 === m.from >> 3) ? sqName(m.from) : String((m.from >> 3) + 1) : FILES[m.from & 7];
    void same; return t.toUpperCase() + dis + (cap ? 'x' : '') + sqName(m.to);
  }
  snapshot() { const { rnd, ...s } = this; return JSON.parse(JSON.stringify(s)); }
  static fromSnapshot(s, rnd = Math.random) { const g = Object.create(Game.prototype); Object.assign(g, JSON.parse(JSON.stringify(s)), { rnd }); return g; }
}

// nothing is hidden in chess
export const viewFor = g => g.snapshot();
export const adopt = s => Game.fromSnapshot(s);

// ---- the bot: material and piece squares, searched a few moves deep with alpha-beta
const PST = { // bonus for a white piece on a square (rank 1 first); black reads it mirrored
  p: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, -20, -20, 10, 10, 5, 5, -5, -10, 0, 0, -10, -5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, 5, 10, 25, 25, 10, 5, 5, 10, 10, 20, 30, 30, 20, 10, 10, 50, 50, 50, 50, 50, 50, 50, 50, 0, 0, 0, 0, 0, 0, 0, 0],
  n: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 5, 5, 0, -20, -40, -30, 5, 10, 15, 15, 10, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 10, 15, 15, 10, 0, -30, -40, -20, 0, 0, 0, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
  b: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 5, 0, 0, 0, 0, 5, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 0, 0, 0, 0, 0, 0, -10, -20, -10, -10, -10, -10, -10, -10, -20],
  r: [0, 0, 0, 5, 5, 0, 0, 0, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 5, 10, 10, 10, 10, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 5, 0, 0, 0, 0, -10, -10, 5, 5, 5, 5, 5, 0, -10, 0, 0, 5, 5, 5, 5, 0, -5, -5, 0, 5, 5, 5, 5, 0, -5, -10, 0, 5, 5, 5, 5, 0, -10, -10, 0, 0, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  k: [20, 30, 10, 0, 0, 10, 30, 20, 20, 20, 0, 0, 0, 0, 20, 20, -10, -20, -20, -20, -20, -20, -20, -10, -20, -30, -30, -40, -40, -30, -30, -20, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30],
};
function evaluate(g, p) { // from p's side
  let s = 0; const B = g.board;
  for (let q = 0; q < 64; q++) { const c = B[q]; if (!c) continue; const t = c.toLowerCase(), w = white(c), v = VALUE[t] + PST[t][w ? q : (7 - (q >> 3)) * 8 + (q & 7)]; s += w ? v : -v; }
  if (g.hill) for (const side of [0, 1]) { const k = g.king(side), d = Math.max(Math.abs((k & 7) - 3.5), Math.abs((k >> 3) - 3.5)); s += (side ? 1 : -1) * -(d * 18); }
  return p ? -s : s;
}
function search(g, depth, a, b, p, nodes) {
  nodes.n++;
  const ms = g.pseudo(p); let any = false, best = -1e9;
  ms.sort((x, y) => (VALUE[(g.board[y.to] || 'k').toLowerCase()] || 0) - (VALUE[(g.board[x.to] || 'k').toLowerCase()] || 0) + (y.promo ? 800 : 0) - (x.promo ? 800 : 0));
  for (const m of ms) {
    if (depth <= 0 && !g.board[m.to] && !m.promo) continue; // at the horizon only captures are looked at
    const u = g.make(m); if (g.inCheck(p)) { g.unmake(u); continue; } any = true;
    let v;
    if (g.hill && u.c.toLowerCase() === 'k' && HILL.has(m.to)) v = 1e5 + depth;
    else v = depth <= 0 || nodes.n > nodes.max ? -quiet(g, 1 - p, -b, -a, 2) : -search(g, depth - 1, -b, -a, 1 - p, nodes);
    g.unmake(u);
    if (v > best) best = v; if (v > a) a = v; if (a >= b) break;
  }
  if (!any) return depth <= 0 ? evaluate(g, p) : g.inCheck(p) ? -1e5 - depth : 0; // mate or stalemate
  return best;
}
function quiet(g, p, a, b, left) { // follow the captures a little so the bot does not hang its pieces
  const stand = evaluate(g, p); if (stand >= b || !left) return stand; if (stand > a) a = stand;
  for (const m of g.pseudo(p)) {
    if (!g.board[m.to]) continue; const u = g.make(m); if (g.inCheck(p)) { g.unmake(u); continue; }
    const v = -quiet(g, 1 - p, -b, -a, left - 1); g.unmake(u); if (v >= b) return v; if (v > a) a = v;
  }
  return a;
}
// level 1: a beginner, 2: club player, 3: careful
export function think(g, rnd = Math.random, level = g.level || 1) {
  if (g.phase !== 'move') return null;
  const p = g.turn, ms = g.legal(p); if (!ms.length) return null;
  const w = Game.fromSnapshot(g.snapshot()), depth = Math.max(1, Math.min(3, level)), nodes = { n: 0, max: [0, 2500, 12000, 20000][depth] };
  let best = ms[0], score = -1e9;
  for (const m of ms) {
    const u = w.make(m), v = (w.hill && u.c.toLowerCase() === 'k' && HILL.has(m.to)) ? 1e5 : -search(w, depth - 1, -1e9, 1e9, 1 - p, nodes); w.unmake(u);
    const noisy = v + (rnd() - .5) * (level <= 1 ? 120 : level === 2 ? 24 : 6);
    if (noisy > score) { score = noisy; best = m; }
  }
  return { t: 'move', from: best.from, to: best.to, promo: best.promo };
}

// One move by seat p; false if not allowed
export function applyMove(g, p, a) {
  if (!a || typeof a.t !== 'string') return false;
  if (a.t === 'move') return g.move(p, a.from, a.to, a.promo);
  if (a.t === 'resign') return g.resign(p);
  return false;
}
export function sanitize(m) {
  const t = String(m?.t || ''); if (t === 'resign') return { t };
  if (t !== 'move') return null; const sq = x => Math.max(0, Math.min(63, x | 0));
  return { t, from: sq(m.from), to: sq(m.to), promo: 'qrbn'.includes(m.promo) && m.promo ? String(m.promo) : undefined };
}
// how long a move takes to watch before the next player's clock starts
export function waitFor(g, a, res) { if (a.t === 'deal') return 1200; return 700 + (res?.cap ? 300 : 0) + (res?.end ? 1200 : 0); }
export const GAME = { id: 'chess', min: 2, max: 2, modes: [1, 2, 3], mode: 2 };
export const VARIANTS = ['classic', 'hill'];
// online the server's bot stays quick (level 1), the clock is the human's
export const create = ({ rnd, rules }) => new Game({ rnd, hill: rules === 'hill', level: 1 });
