import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import irisUrl from './intro-iris.webp';
import lidsUrl from './intro-lids.webp';
import overUrl from './intro-over.webp';
import underUrl from './intro-under.webp';
import css from './Intro.module.css';
import { outline, START, sunAt, type Layout } from './stage';

const WAIT = 2600; // the longest wait for the files before it goes on anyway
const PLAY = 1950; // the whole little scene, with the fade

/**
 * A curtain in front of a hero that is already complete. It moves with CSS only,
 * so that it stays smooth while the 3D scene starts, and it always goes away:
 * after WAIT + PLAY at the latest, whatever has or has not loaded.
 */
export function Intro({ layout: l, drawn, onDone }: { layout: Layout; drawn: RefObject<boolean>; onDone: () => void }) {
  const [playing, setPlaying] = useState(false);
  const count = useRef<HTMLParagraphElement>(null);
  const sun = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (playing) {
      const end = window.setTimeout(onDone, PLAY);
      return () => clearTimeout(end);
    }
    let font = false;
    let shown = 0;
    let frame = 0;
    let last = performance.now();
    document.fonts.load('40px "Dela Gothic One"').catch(() => []).then(() => (font = true));
    const late = window.setTimeout(() => setPlaying(true), WAIT);
    const step = (t: number) => {
      // what has really arrived: the font, the 3D code, the first 3D frames
      const canvas = document.querySelector('#top canvas') ? 60 : 20;
      const real = drawn.current && font ? 100 : canvas + (font ? 10 : 0);
      shown = Math.min(real, shown + ((t - last) / 1000) * 220);
      last = t;
      if (count.current) count.current.textContent = `${Math.floor(shown)}%`;
      if (sun.current) sun.current.style.translate = `0 ${(1 - shown / 100) * 55}vh`;
      if (shown >= 100) setPlaying(true);
      else frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      clearTimeout(late);
      cancelAnimationFrame(frame);
    };
  }, [playing, onDone, drawn]);

  // Any sign of impatience ends it.
  useEffect(() => {
    const events = ['wheel', 'touchmove', 'keydown', 'pointerdown', 'hashchange', 'scroll'];
    events.forEach((e) => window.addEventListener(e, onDone, { passive: true }));
    return () => events.forEach((e) => window.removeEventListener(e, onDone));
  }, [onDone]);

  const s = sunAt(START, l);
  const vars = {
    '--unit': `${l.scale}px`, '--left': `${l.ax - 530 * l.scale}px`, '--top': `${l.crest - l.foot * l.scale}px`,
    '--hidden': `${(l.foot + 60) * l.scale}px`, '--peek': `${(l.foot - 355) * l.scale}px`,
  } as CSSProperties;
  return (
    <div className={css.intro} data-playing={playing} style={vars}>
      <div ref={sun} className={css.sun} style={{ left: s.x - s.r, top: s.y - s.r, width: s.r * 2, height: s.r * 2 }} />
      <div className={css.who} aria-hidden>
        <div className={css.head}>
          <img src={underUrl} alt="" className={css.under} />
          <img src={irisUrl} alt="" className={css.iris} />
          <img src={overUrl} alt="" className={css.over} />
          <img src={lidsUrl} alt="" className={css.lids} />
        </div>
      </div>
      <svg width={l.w} height={l.h} aria-hidden><path d={outline(0, l)} fill="#256a52" /></svg>
      <p ref={count} className={css.count}>0%</p>
      <button className={css.skip} onClick={onDone}>Skip</button>
    </div>
  );
}
