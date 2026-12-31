import { useEffect, useState, type CSSProperties, type RefObject } from 'react';
import css from './Intro.module.css';

const WAIT = 2600; // the longest wait for the files before it goes on anyway
const ROLL = 850; // the last block turning over, and a moment to read the name
const LEAVE = 1050; // the five strips going up

// Five toy blocks: a sign of something in the portfolio in front, a letter of the name on top.
const BLOCKS = [
  { letter: 'W', color: 'var(--tomato)', mark: 'var(--cream)', sign: 'M5 2.5 20 11l-6.6 1.7L17 19.6l-3.4 1.9-3.7-6.9L5 19.5z' },
  { letter: 'A', color: 'var(--cobalt)', mark: 'var(--cream)', sign: 'M8 5 10 7 5 12l5 5-2 2-7-7zM16 5l-2 2 5 5-5 5 2 2 7-7z' },
  { letter: 'R', color: 'var(--cream)', mark: 'var(--ink)', sign: 'M3 5h16l3 7v6h-2a2.6 2.6 0 0 1-5.2 0H9.2a2.6 2.6 0 0 1-5.2 0H2V6zM5 8v4h4V8zM11 8v4h4V8zM17 8v4h2.7L18 8z' },
  { letter: 'D', color: 'var(--green)', mark: 'var(--cream)', sign: 'M7 3h10v2h4v3a5 5 0 0 1-4.7 5A5.5 5.5 0 0 1 13.5 15.3V18H17v3H7v-3h3.5v-2.7A5.5 5.5 0 0 1 7.7 13 5 5 0 0 1 3 8V5h4zM5 7v1a3 3 0 0 0 2 2.8V7zM17 7v3.8A3 3 0 0 0 19 8V7z' },
  { letter: 'A', color: 'var(--deep)', mark: 'var(--sun)', sign: 'M2 5h20l-10 8zM2 7.6 12 15.6 22 7.6V19H2z' },
];

/**
 * A curtain in front of a hero that is already complete. Each block turns over
 * when more of the page has arrived. The movement is CSS only, so that it stays
 * smooth while the 3D scene starts, and the curtain always goes away.
 */
export function Intro({ drawn, onDone }: { drawn: RefObject<boolean>; onDone: () => void }) {
  const [turned, setTurned] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const all = turned === BLOCKS.length;

  useEffect(() => {
    let font = false;
    let late = false;
    let shown = 0;
    let frame = 0;
    let last = performance.now();
    document.fonts.load('40px "Dela Gothic One"', 'WARD').catch(() => []).then(() => (font = true));
    const timer = window.setTimeout(() => (late = true), WAIT);
    const step = (t: number) => {
      // what has really arrived: the font for the letters, the 3D code, the first 3D frames
      const real = late || (font && drawn.current) ? 5 : !font ? 0 : document.querySelector('#top canvas') ? 3 : 1;
      shown = Math.min(real, shown + (Math.min(t - last, 100) / 1000) * 6);
      last = t;
      setTurned(Math.floor(shown + 0.001));
      if (shown < 5) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [drawn]);

  useEffect(() => {
    if (!all) return;
    const timer = window.setTimeout(() => setLeaving(true), ROLL);
    return () => clearTimeout(timer);
  }, [all]);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(onDone, LEAVE);
    return () => clearTimeout(timer);
  }, [leaving, onDone]);

  // Any sign of impatience opens the curtain at once.
  useEffect(() => {
    const go = () => setLeaving(true);
    const events = ['wheel', 'touchmove', 'keydown', 'pointerdown', 'hashchange', 'scroll'];
    events.forEach((e) => window.addEventListener(e, go, { passive: true }));
    return () => events.forEach((e) => window.removeEventListener(e, go));
  }, []);

  return (
    <div className={css.intro} data-leaving={leaving}>
      <div className={css.scene} aria-hidden>
        {BLOCKS.map((b, i) => (
          <div
            key={i}
            className={css.strip}
            data-state={i < turned ? 'turned' : i === turned ? 'next' : 'waiting'}
            style={{ '--i': i, '--color': b.color, '--mark': b.mark } as CSSProperties}
          >
            <div className={css.place}>
              <div className={css.shadow} />
              <div className={css.jump}>
                <div className={css.block}>
                  <div className={css.front}><svg viewBox="0 0 24 24"><path fillRule="evenodd" d={b.sign} /></svg></div>
                  <div className={css.top}><span>{b.letter}</span></div>
                  <div className={css.back} />
                  <div className={css.left} />
                  <div className={css.right} />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      <button className={css.skip} onClick={() => setLeaving(true)}>Skip</button>
    </div>
  );
}
