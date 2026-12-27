/* Game data and rules for Flip 7: With a Vengeance (standard rules, not Brutal Mode). No React here; every function returns new objects.

   players: [{id, name}]   rounds: finished rounds, each {playerId: entry}
   current: the round being scored, {playerId: entry}
   drafts:  hands entered but not saved yet, {playerId: hand}
   starter: id of the player dealt the first card this round (null: first seat)
   entry:   {bust:true} | {cards:[0-14], minus:[2,4..], half:bool} | {total:n}
   hand:    {mode:'cards'|'total', cards, minus, half, typed}
   Card 14 is the Lucky 13: worth 13, and may be held beside a normal 13. */
const KEY = 'flip7-state';
export const MINUS = [2, 4, 6, 8, 10];
export const LUCKY_13 = 14;

const fresh = { players: [], rounds: [], current: {}, drafts: {}, starter: null, target: 200, started: false };

// Games saved before the switch to With a Vengeance used the original rules (+ and x2 cards).
// Freeze those scores as plain totals so they don't change.
function fromClassic(e) {
  if (!e?.cards || e.minus) return e;
  const points = sum(e.cards) * (e.x2 ? 2 : 1) + sum(e.mods || []) + (e.cards.length === 7 ? 15 : 0);
  return { total: points };
}
const mapValues = (obj, fn) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, fn(v)]));

function upgrade(game) {
  return {
    ...game,
    rounds: game.rounds.map(r => mapValues(r, fromClassic)),
    current: mapValues(game.current, fromClassic),
    drafts: mapValues(game.drafts, h => h.minus ? h
      : { mode: h.mode, cards: h.cards, minus: [], half: false, typed: h.typed }),
  };
}

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.players) && Array.isArray(s.rounds)) return upgrade({ ...fresh, ...s });
  } catch { /* unreadable: start clean */ }
  return fresh;
}

export function save(game) {
  try { localStorage.setItem(KEY, JSON.stringify(game)); } catch { /* storage blocked */ }
}

/* ---------- Scoring ---------- */
const sum = list => list.reduce((a, b) => a + b, 0);

export function score(e) {
  if (!e || e.bust) return 0;
  if (e.total !== undefined) return e.total;
  const flip7 = e.cards.length === 7;
  if (e.cards.includes(0) && !flip7) return 0;   // The Zero
  // Halve the number cards (rounding down), subtract, stop at 0, then add the bonus.
  const numbers = sum(e.cards.map(c => c === LUCKY_13 ? 13 : c));
  const points = (e.half ? Math.floor(numbers / 2) : numbers) - sum(e.minus);
  return Math.max(0, points) + (flip7 ? 15 : 0);
}

export const total = (game, id) => sum(game.rounds.map(r => score(r[id])));

// Who gets the first card this round, and the table in dealing order from there.
export const starter = game => game.players.find(p => p.id === game.starter) || game.players[0];
export function dealOrder(game) {
  const i = game.players.indexOf(starter(game));
  return [...game.players.slice(i), ...game.players.slice(0, i)];
}
export const unscored = game => dealOrder(game).filter(p => !game.current[p.id]);

// A game ends once a finished round leaves one clear leader at or over the target.
export function winner(game) {
  if (!game.rounds.length || !game.players.length) return null;
  const totals = game.players.map(p => total(game, p.id));
  const best = Math.max(...totals);
  if (best < game.target || totals.filter(t => t === best).length > 1) return null;
  return game.players[totals.indexOf(best)];
}

/* ---------- Hands ---------- */
export const toEntry = h => h.mode === 'total'
  ? { total: Number(h.typed) }
  : { cards: h.cards, minus: h.minus, half: h.half };

export const isEmpty = h => h.mode === 'total'
  ? h.typed === ''
  : !h.cards.length && !h.minus.length && !h.half;

// round is null for the round being scored, or the index of a finished one.
export const getEntry = (game, id, round) => (round === null ? game.current : game.rounds[round])[id];

export function handFor(game, id, round) {
  const e = getEntry(game, id, round);
  if (round === null && !e && game.drafts[id]) return game.drafts[id];
  const manual = e?.total !== undefined;
  return {
    mode: manual ? 'total' : 'cards',
    cards: e?.cards || [], minus: e?.minus || [], half: !!e?.half,
    typed: manual ? String(e.total) : '',
  };
}

const omit = (obj, key) => { const { [key]: _, ...rest } = obj; return rest; };

export function setEntry(game, id, round, entry) {
  if (round !== null) {
    return { ...game, rounds: game.rounds.map((r, i) => i === round ? { ...r, [id]: entry } : r) };
  }
  return { ...game, current: { ...game.current, [id]: entry }, drafts: omit(game.drafts, id) };
}

// Hold on to an unsaved hand. It stays a draft until the player is saved or bust.
export function keepDraft(game, id, round, hand) {
  if (round !== null || game.current[id]) return game;
  const drafts = omit(game.drafts, id);
  return { ...game, drafts: isEmpty(hand) ? drafts : { ...drafts, [id]: hand } };
}

/* ---------- Game flow ---------- */
// The deal passes to the next seat each round.
const nextStarter = game => (dealOrder(game)[1] || game.players[0])?.id ?? null;

export const finishRound = game => ({
  ...game, rounds: [...game.rounds, game.current], current: {}, drafts: {}, starter: nextStarter(game),
});

export const resetRound = game => ({ ...game, current: {}, drafts: {} });
export const roundTouched = game => [game.current, game.drafts].some(r => Object.keys(r).length > 0);

export const reset = (game, started) => ({ ...game, rounds: [], current: {}, drafts: {}, starter: null, started });

export const hasScores = (game, id) => [...game.rounds, game.current, game.drafts].some(r => r[id]);

export const addPlayer = (game, name) => ({
  ...game,
  players: [...game.players, { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name }],
});

export const renamePlayer = (game, id, name) =>
  ({ ...game, players: game.players.map(p => p.id === id ? { ...p, name } : p) });

export const removePlayer = (game, id) => ({
  ...game,
  players: game.players.filter(p => p.id !== id),
  starter: starter(game).id === id ? nextStarter(game) : game.starter,
  rounds: game.rounds.map(r => omit(r, id)),
  current: omit(game.current, id),
  drafts: omit(game.drafts, id),
});

export function movePlayerUp(game, id) {
  const players = [...game.players];
  const i = players.findIndex(p => p.id === id);
  if (i > 0) [players[i - 1], players[i]] = [players[i], players[i - 1]];
  return { ...game, players };
}
