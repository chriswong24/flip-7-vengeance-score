import { roundTouched, score, starter, toEntry, total, unscored, winner } from './game.js';

export default function Game({ game, view, go, onScore, onFinish, onAgain, onReset, onStarter }) {
  const win = winner(game);
  const round = game.rounds.length + 1;
  const [first] = unscored(game);
  const tab = (id, label) => <button aria-pressed={view === id} onClick={() => go(id)}>{label}</button>;

  return (
    <>
      <header>
        <h1>{win ? 'Final scores' : `Round ${round}`}</h1>
        <button className="link" onClick={() => go('setup')}>Players</button>
      </header>
      <nav className="tabs">{tab('round', 'Scores')}{tab('history', 'History')}</nav>
      <main>
        {view === 'history'
          ? <History game={game} onScore={onScore} />
          : <Scores game={game} win={win} onScore={onScore} onReset={onReset} onStarter={onStarter} />}
      </main>
      <footer>
        {win ? <button className="btn" onClick={onAgain}>Play again</button>
          : first ? <button className="btn" onClick={() => onScore(first.id)}>Score {first.name}</button>
          : <button className="btn" onClick={onFinish}>Finish round {round}</button>}
      </footer>
    </>
  );
}

function Scores({ game, win, onScore, onReset, onStarter }) {
  const first = starter(game);
  const players = game.players.map(p => ({ ...p, sum: total(game, p.id) }));
  const best = Math.max(...players.map(p => p.sum));
  if (win) players.sort((a, b) => b.sum - a.sum);

  return (
    <>
      {win && <p className="winner"><strong>{win.name}</strong> wins with {best}</p>}
      {!win && best >= game.target && <p className="winner">Tied at {best}. Play another round.</p>}
      {!win && (
        <div className="round-bar">
          <label>First card
            <select value={first.id} onChange={e => onStarter(e.target.value)}>
              {game.players.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <button className="reset" disabled={!roundTouched(game)} onClick={onReset}>Reset round</button>
        </div>
      )}
      <ul className="list">
        {players.map(p => {
          const body = (
            <>
              <span className="who">{p.name}
                {!win && <em>{[p.id === first.id && 'First card', best > 0 && p.sum === best && 'Leading'].filter(Boolean).join(' · ')}</em>}
              </span>
              {!win && <Chip entry={game.current[p.id]} draft={game.drafts[p.id]} />}
              <span className="sum">{p.sum}</span>
              <span className="bar"><i style={{ width: `${Math.min(100, p.sum / game.target * 100)}%` }} /></span>
            </>
          );
          return (
            <li key={p.id}>
              {win
                ? <div className={`row player${p.id === win.id ? ' won' : ''}`}>{body}</div>
                : <button className="row player" onClick={() => onScore(p.id)}>{body}</button>}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Chip({ entry, draft }) {
  if (entry?.bust) return <span className="chip bust">Bust</span>;
  if (entry) return <span className="chip done">+{score(entry)}</span>;
  if (draft) return <span className="chip draft">+{score(toEntry(draft))}</span>;
  return <span className="chip">Score</span>;
}

function History({ game, onScore }) {
  const { players, rounds } = game;
  if (!rounds.length) return <p className="hint">Finished rounds show up here.</p>;
  return (
    <>
      <div className="scroll">
        <table>
          <thead>
            <tr><th scope="col">Rd</th>{players.map(p => <th scope="col" key={p.id}><span>{p.name}</span></th>)}</tr>
          </thead>
          <tbody>
            {rounds.map((r, i) => (
              <tr key={i}>
                <th scope="row">{i + 1}</th>
                {players.map(p => (
                  <td key={p.id}>
                    <button className={r[p.id]?.bust ? 'bust' : undefined} onClick={() => onScore(p.id, i)}
                      aria-label={`${p.name}, round ${i + 1}: edit score`}>
                      {!r[p.id] ? '–' : r[p.id].bust ? 'Bust' : score(r[p.id])}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr><th scope="row">Sum</th>{players.map(p => <td key={p.id}>{total(game, p.id)}</td>)}</tr>
          </tfoot>
        </table>
      </div>
      <p className="hint">Tap a score to correct it.</p>
    </>
  );
}
