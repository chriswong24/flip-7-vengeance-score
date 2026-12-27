import { useEffect, useState } from 'react';
import * as G from './game.js';
import Dialog from './Dialog.jsx';
import Setup from './Setup.jsx';
import Game from './Game.jsx';
import ScoreSheet from './ScoreSheet.jsx';

export default function App() {
  const [game, setGame] = useState(G.load);
  const [view, setView] = useState(game.started ? 'round' : 'setup');   // setup | round | history
  const [sheet, setSheet] = useState(null);       // {id, round, hand} while scoring
  const [confirm, setConfirm] = useState(null);   // {text, yes, action}

  useEffect(() => G.save(game), [game]);

  const go = v => { setView(v); scrollTo(0, 0); };
  const start = () => { setGame(G.reset(game, true)); go('round'); };
  const openSheet = (id, round = null, from = game) => setSheet({ id, round, hand: G.handFor(from, id, round) });

  function restart() {
    setConfirm({
      text: 'Start a new game? This clears all scores and keeps the players.',
      yes: 'Clear scores',
      action: () => { setGame(G.reset(game, false)); go('setup'); },
    });
  }

  function restartRound() {
    setConfirm({
      text: `Restart round ${game.rounds.length + 1}? This clears everyone's cards and scores for this round only.`,
      yes: 'Reset round',
      action: () => setGame(G.resetRound(game)),
    });
  }

  function remove(player) {
    const action = () => setGame(G.removePlayer(game, player.id));
    if (!G.hasScores(game, player.id)) return action();
    setConfirm({ text: `Remove ${player.name}? Their scores go too.`, yes: 'Remove', action });
  }

  /* ---------- Score sheet ---------- */
  const at = sheet ? game.players.findIndex(p => p.id === sheet.id) : -1;
  // Who still needs a score after this player, going round the table.
  const next = sheet && sheet.round === null
    ? [...game.players.slice(at + 1), ...game.players.slice(0, at)].find(p => !game.current[p.id])
    : null;

  function commit(entry) {
    const updated = G.setEntry(game, sheet.id, sheet.round, entry);
    setGame(updated);
    if (next) openSheet(next.id, null, updated);
    else setSheet(null);
  }

  // Move to the player before (-1) or after (1) this one, keeping what was entered.
  function swipe(step) {
    const n = game.players.length;
    if (n < 2) return;
    const { id, round, hand } = sheet;
    const correcting = G.getEntry(game, id, round) && !G.isEmpty(hand);
    const updated = correcting
      ? G.setEntry(game, id, round, G.toEntry(hand))
      : G.keepDraft(game, id, round, hand);
    setGame(updated);
    openSheet(game.players[(at + step + n) % n].id, round, updated);
  }

  function closeSheet() {
    setGame(G.keepDraft(game, sheet.id, sheet.round, sheet.hand));
    setSheet(null);
  }

  return (
    <>
      <div className="app">
        {view === 'setup'
          ? <Setup game={game} setGame={setGame} onStart={start} onBack={() => go('round')}
              onRestart={restart} onRemove={remove} />
          : <Game game={game} view={view} go={go} onScore={openSheet} onAgain={start}
              onReset={restartRound} onStarter={id => setGame({ ...game, starter: id })}
              onFinish={() => { setGame(G.finishRound(game)); go('round'); }} />}
      </div>

      {sheet && (
        <ScoreSheet
          player={game.players[at]} position={`${at + 1} of ${game.players.length}`}
          round={(sheet.round ?? game.rounds.length) + 1} hasNext={!!next}
          hand={sheet.hand} setHand={hand => setSheet({ ...sheet, hand })}
          onCommit={commit} onSwipe={swipe} onClose={closeSheet} />
      )}

      {confirm && (
        <Dialog className="ask" aria-labelledby="ask-text" onClose={() => setConfirm(null)}>
          <p id="ask-text">{confirm.text}</p>
          <div className="actions">
            <button className="btn ghost" onClick={() => setConfirm(null)}>Cancel</button>
            <button className="btn danger" onClick={() => { setConfirm(null); confirm.action(); }}>{confirm.yes}</button>
          </div>
        </Dialog>
      )}
    </>
  );
}
