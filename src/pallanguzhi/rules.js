// Pallanguzhi (simplified): 2 rows of 7 cups, 5 seeds each. Cups 0-6 are the player's row (left to right),
// 7-13 the opponent's row (right to left), so sowing runs counter-clockwise round the board.
// Pick a cup of your own, sow its seeds one by one. If the last seed lands in a cup that already had seeds,
// pick that cup up and keep sowing. If it lands in an empty cup, you capture the cup after it (if it has seeds) and the turn ends.
// The game ends when the player to move has no seeds; the other side keeps what is left on the board. Most seeds wins.
export const CUPS = 14, START = 5, TOTAL = CUPS * START;
export const newGame = () => ({ board: Array(CUPS).fill(START), stores: [0, 0], turn: 0, moves: 0 });
export const legalMoves = (board, side) => { const out = []; for (let i = side * 7; i < side * 7 + 7; i++) if (board[i] > 0) out.push(i); return out; };
// One move on a board. Returns the new board, the captured seed count and the animation steps.
export function play(board, cup) {
  const b = board.slice(), steps = [{ type: 'pick', cup }]; let hand = b[cup], pos = cup, captured = 0, relays = 0; b[cup] = 0;
  for (;;) {
    while (hand > 0) { pos = (pos + 1) % CUPS; b[pos]++; hand--; steps.push({ type: 'sow', cup: pos }); }
    if (b[pos] > 1 && relays < 40) { relays++; hand = b[pos]; b[pos] = 0; steps.push({ type: 'pick', cup: pos }); continue; }
    const next = (pos + 1) % CUPS;
    if (b[pos] === 1 && b[next] > 0) { captured = b[next]; steps.push({ type: 'capture', cup: next, n: captured }); b[next] = 0; }
    break;
  }
  return { board: b, captured, steps };
}
export function applyMove(state, cup) {
  const r = play(state.board, cup), stores = state.stores.slice(); stores[state.turn] += r.captured;
  return { state: { board: r.board, stores, turn: 1 - state.turn, moves: state.moves + 1 }, steps: r.steps, captured: r.captured };
}
// The game is over when the side to move has nothing to play (or after a very long game); leftovers go to the other side.
export function finish(state) {
  const over = legalMoves(state.board, state.turn).length === 0 || state.moves > 400;
  if (!over) return null;
  const stores = state.stores.slice(); for (let i = 0; i < CUPS; i++) stores[i < 7 ? 0 : 1] += state.board[i];
  return { stores, winner: stores[0] === stores[1] ? -1 : stores[0] > stores[1] ? 0 : 1 };
}
// AI. Level 1: random. Level 2: biggest capture now. Level 3: biggest capture minus the opponent's best reply.
// With chance `lapse` the champion slips and plays a random move, so strong champions can still be beaten.
export function chooseMove(state, level, rand = Math.random, lapse = 0) {
  const moves = legalMoves(state.board, state.turn); if (level <= 1 || (lapse && rand() < lapse)) return moves[Math.floor(rand() * moves.length)];
  let best = -1e9, picks = [];
  for (const m of moves) {
    const r = applyMove(state, m); let score = r.captured;
    if (level >= 3) { const replies = legalMoves(r.state.board, r.state.turn); score -= 0.8 * Math.max(0, ...replies.map(q => play(r.state.board, q).captured)); }
    if (score > best + 1e-9) { best = score; picks = [m]; } else if (Math.abs(score - best) < 1e-9) picks.push(m);
  }
  return picks[Math.floor(rand() * picks.length)];
}
export const LEVELS = [1, 2, 2, 3, 3]; // champion strength per land
export const LAPSE = [0, 0.9, 0.75, 0.8, 0.6]; // how often each champion slips into a random move. Tuned so a casual player wins roughly 58/50/35/35/23% and one who uses the capture preview wins most games
