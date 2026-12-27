import { useRef, useState } from 'react';
import { addPlayer, movePlayerUp, renamePlayer } from './game.js';

export default function Setup({ game, setGame, onStart, onBack, onRestart, onRemove }) {
  const [name, setName] = useState('');
  const input = useRef(null);
  const { players, started, target } = game;
  const tooFew = players.length < 2;

  function add(e) {
    e.preventDefault();
    if (name.trim()) setGame(addPlayer(game, name.trim()));
    setName('');
    input.current.focus();
  }

  function rename(e, player) {
    const value = e.target.value.trim() || player.name;
    e.target.value = value;
    if (value !== player.name) setGame(g => renamePlayer(g, player.id, value));
  }

  function changeTarget(e) {
    const n = Math.floor(Number(e.target.value));
    const value = n >= 1 && n <= 9999 ? n : target;
    e.target.value = value;
    if (value !== target) setGame(g => ({ ...g, target: value }));
  }

  return (
    <>
      <header><h1>{started ? 'Players' : 'Flip 7 Scores'}</h1></header>
      <main>
        <form className="add" onSubmit={add}>
          <input ref={input} value={name} onChange={e => setName(e.target.value)} aria-label="Player name"
            placeholder="Player name" maxLength={20} autoComplete="off" autoCapitalize="words" enterKeyHint="done" />
          <button className="btn small">Add</button>
        </form>

        {players.length === 0 && <p className="hint">Add everyone at the table, in seating order.</p>}
        <ul className="list">
          {players.map((p, i) => (
            <li className="row edit" key={p.id}>
              <input defaultValue={p.name} onBlur={e => rename(e, p)} aria-label={`Rename ${p.name}`}
                maxLength={20} autoComplete="off" />
              <button className="icon" disabled={i === 0} aria-label={`Move ${p.name} up`}
                onClick={() => setGame(g => movePlayerUp(g, p.id))}>↑</button>
              <button className="icon" aria-label={`Remove ${p.name}`} onClick={() => onRemove(p)}>✕</button>
            </li>
          ))}
        </ul>

        <label className="target">Play to
          <input type="number" inputMode="numeric" min="1" max="9999" defaultValue={target} onBlur={changeTarget} />
        </label>
      </main>
      <footer>
        {started ? (
          <>
            <button className="btn ghost" onClick={onRestart}>New game</button>
            <button className="btn" disabled={tooFew} onClick={onBack}>Back to game</button>
          </>
        ) : (
          <button className="btn" disabled={tooFew} onClick={onStart}>
            {tooFew ? 'Add at least 2 players' : 'Start game'}
          </button>
        )}
      </footer>
    </>
  );
}
