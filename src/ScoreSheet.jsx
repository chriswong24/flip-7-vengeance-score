import { useLayoutEffect, useRef } from 'react';
import { LUCKY_13, MINUS, isEmpty, score, toEntry } from './game.js';
import Dialog from './Dialog.jsx';

const NUMBERS = Array.from({ length: 15 }, (_, i) => i);   // 0-13 and the Lucky 13
const KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '⌫'];
const toggle = (list, v) => list.includes(v) ? list.filter(x => x !== v) : [...list, v];

export default function ScoreSheet({ player, position, round, hasNext, hand, setHand, onCommit, onSwipe, onClose }) {
  const touch = useRef(null);
  const slide = useRef(0);
  const top = useRef(null);
  const byCards = hand.mode === 'cards';
  const flip7 = byCards && hand.cards.length === 7;

  // After a swipe, slide the new player's content in from that side.
  useLayoutEffect(() => {
    const step = slide.current;
    slide.current = 0;
    if (!step || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const el of top.current.parentElement.children) {
      el.animate([{ transform: `translateX(${step * 60}px)`, opacity: 0 }, {}], { duration: 160, easing: 'ease-out' });
    }
  }, [player.id]);

  const swipe = step => { slide.current = step; onSwipe(step); };

  function touchStart(e) {
    const [t] = e.touches;
    touch.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
  }
  function touchEnd(e) {
    if (!touch.current) return;
    const dx = e.changedTouches[0].clientX - touch.current.x;
    const dy = e.changedTouches[0].clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    e.preventDefault();   // a swipe that starts on a card must not tap it
    swipe(dx < 0 ? 1 : -1);
  }
  function keyDown(e) {
    if (e.key === 'ArrowRight') swipe(1);
    if (e.key === 'ArrowLeft') swipe(-1);
  }

  function press(key) {
    let { typed } = hand;
    if (key === 'C') typed = '';
    else if (key === '⌫') typed = typed.slice(0, -1);
    else if (typed.length < 3) typed = String(Number(typed + key));
    setHand({ ...hand, typed });
  }

  const note = !byCards ? 'Type the round score'
    : flip7 ? 'Flip 7! +15 bonus'
    : hand.cards.includes(0) ? `The Zero: scores 0 without a Flip 7 (${hand.cards.length} of 7)`
    : `${hand.cards.length} of 7 number cards`;
  const modeTab = (mode, label) =>
    <button aria-pressed={hand.mode === mode} onClick={() => setHand({ ...hand, mode })}>{label}</button>;

  return (
    <Dialog className="sheet" aria-labelledby="sheet-name" onClose={onClose} onKeyDown={keyDown}
      onTouchStart={touchStart} onTouchEnd={touchEnd} onTouchCancel={() => { touch.current = null; }}>
      <div className="sheet-top" ref={top}>
        <div>
          <h2 id="sheet-name">{player.name}</h2>
          <p>Round {round} · ‹ {position} ›</p>
        </div>
        <output className={`big${flip7 ? ' flip7' : ''}`}>{score(toEntry(hand))}</output>
        <button className="icon" aria-label="Close" onClick={onClose}>✕</button>
      </div>
      <nav className="tabs">{modeTab('cards', 'Tap cards')}{modeTab('total', 'Type total')}</nav>
      <p className={`note${flip7 ? ' flip7' : ''}`} aria-live="polite">{note}</p>

      {byCards && (
        <div className="grid nums">
          {NUMBERS.map(v => {
            const on = hand.cards.includes(v);
            return (
              <button key={v} className="card num" style={{ '--h': (v * 47 + 10) % 360 }} aria-pressed={on}
                disabled={flip7 && !on} onClick={() => setHand({ ...hand, cards: toggle(hand.cards, v) })}
                aria-label={v === LUCKY_13 ? 'Lucky 13' : undefined}>
                {v === LUCKY_13 ? <>13<small>Lucky</small></> : v}
              </button>
            );
          })}
        </div>
      )}
      {byCards && (
        <div className="grid mods">
          {MINUS.map(v => (
            <button key={v} className="card mod" aria-pressed={hand.minus.includes(v)}
              onClick={() => setHand({ ...hand, minus: toggle(hand.minus, v) })}>−{v}</button>
          ))}
          <button className="card half" aria-pressed={hand.half} onClick={() => setHand({ ...hand, half: !hand.half })}>÷2</button>
        </div>
      )}
      {!byCards && (
        <div className="grid pad">
          {KEYS.map(k => (
            <button key={k} className="card key" onClick={() => press(k)}
              aria-label={k === 'C' ? 'Clear' : k === '⌫' ? 'Delete' : undefined}>{k}</button>
          ))}
        </div>
      )}

      <div className="actions">
        <button className="btn danger" onClick={() => onCommit({ bust: true })}>Bust</button>
        <button className="btn" disabled={isEmpty(hand)} onClick={() => onCommit(toEntry(hand))}>
          {hasNext ? 'Save, next player' : 'Save'}
        </button>
      </div>
    </Dialog>
  );
}
