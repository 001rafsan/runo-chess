// node src/engine.test.js — move counts against known perft numbers, then many bot games checked move by move
import { Game, think, applyMove, sanitize, adopt, viewFor, seeded, HILL } from './engine.js';
const fail = m => { console.error('FAIL', m); process.exit(1); };
function fen(f) {
  const [rows, side, castle, ep] = f.split(' '), g = new Game(); g.board = Array(64).fill('');
  rows.split('/').forEach((row, i) => { let file = 0; for (const c of row) { if (/\d/.test(c)) file += +c; else g.board[(7 - i) * 8 + file++] = c; } });
  g.turn = side === 'w' ? 0 : 1; g.castle = castle === '-' ? '' : castle; g.ep = ep === '-' ? -1 : 'abcdefgh'.indexOf(ep[0]) + (+ep[1] - 1) * 8; return g;
}
function perft(g, d) { if (!d) return 1; let n = 0; for (const m of g.legal()) { const u = g.make(m); n += d === 1 ? 1 : perft(g, d - 1); g.unmake(u); } return n; }
for (const [f, d, want] of [
  ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -', 4, 197281],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -', 3, 97862],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -', 4, 43238],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -', 3, 9467],
]) { const n = perft(fen(f), d); if (n !== want) fail(`perft ${f} depth ${d}: ${n}, want ${want}`); }

let games = 0, plies = 0; const ends = {};
for (let i = 0; i < 24; i++) {
  const rnd = seeded(i + 1), g = new Game({ rnd, hill: i % 3 === 0, level: 1 + (i % 2) });
  while (!g.over && plies < 1e7) {
    const a = sanitize(think(g, rnd)); if (!a) fail('no move in a live game');
    const before = g.snapshot(); if (applyMove(g, 1 - g.turn, a)) fail('moved out of turn');
    if (JSON.stringify(g.snapshot()) !== JSON.stringify(before)) fail('a refused move changed the game');
    const res = applyMove(g, g.turn, a); if (!res) fail('bot move refused ' + JSON.stringify(a)); plies++;
    if (!g.over && g.inCheck(1 - g.turn)) fail('left own king in check');
    if (g.king(0) < 0 || g.king(1) < 0) fail('a king vanished');
    if (g.moves > 400) { g.finish(-1, 'long'); }
    const v = adopt(viewFor(g)); if (v.key() !== g.key()) fail('view lost the position');
  }
  if (g.end === 'hill' && !HILL.has(g.king(g.winner))) fail('hill win without a king on the hill');
  ends[g.end] = (ends[g.end] || 0) + 1; games++;
}
// a quick mate is found: fool's mate pattern for black after 1.f3 e5 2.g4
{ const g = new Game({ level: 2 }); for (const [a, b] of [[13, 21], [52, 36], [14, 30]]) g.move(g.turn, a, b); const m = think(g, () => .5); if (!(m.from === 59 && m.to === 31)) fail('missed mate in one ' + JSON.stringify(m)); g.move(1, m.from, m.to); if (g.end !== 'mate' || g.winner !== 1) fail('mate not scored'); }
// promotion and resign
{ const g = fen('8/P6k/8/8/8/8/7P/K7 w - -'); g.phase = 'move'; g.keys = []; g.taken = [[], []]; const r = g.move(0, 48, 56, 'n'); if (!r || g.board[56] !== 'N') fail('under-promotion'); if (!applyMove(g, 1, { t: 'resign' }) || g.winner !== 0) fail('resign'); }
console.log(`OK perft, ${games} games, ${plies} moves, ends ${JSON.stringify(ends)}`);
