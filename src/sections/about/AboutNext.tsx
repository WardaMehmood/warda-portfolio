import { Fragment, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { person, solvia } from '../../content';
import { SectionCanvas, reducedMotion } from '../../lib/SectionCanvas';
import { lazyScene } from '../../lib/lazyScene';
import { TALK } from './line';
import type { Shared } from './World';
import portrait from './portrait.webp';
import css from './AboutNext.module.css';

const World = lazyScene(() => import('./World').then((m) => m.default));

export default function About() {
  const section = useRef<HTMLElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<number | null>(null); // the answer on the badge, or null for the picture
  const [wave, setWave] = useState(0);
  const shared = useMemo<Shared>(() => ({
    turns: 0,
    answer: 0,
    awake: reducedMotion,
    toys: { on: false, level: 1 },
    pointer: { x: 0, y: 0, vx: 0, vy: 0, inside: false },
    held: null,
    mood: 0,
    hit: () => null,
    act: () => {},
  }), []);
  const press = useRef<{ x: number; y: number; on: NonNullable<Shared['held']> } | null>(null);
  const last = useRef({ x: 0, y: 0, t: 0 });

  // The badge drops in and the toys pop out once enough of the section is on screen.
  useEffect(() => {
    if (reducedMotion) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      shared.awake = true;
      io.disconnect();
    }, { threshold: 0.4 });
    io.observe(spot.current!);
    return () => io.disconnect();
  }, [shared]);

  // Half a turn from the picture to an answer, a whole turn from one answer to the next.
  const ask = (i: number) => {
    if (shown !== i) shared.turns += shown === null ? 1 : 2;
    shared.answer = i;
    shared.mood++;
    setShown(i);
    setWave((w) => w + 1);
  };
  const turn = () => {
    shared.turns++;
    setShown(shown === null ? shared.answer : null);
  };

  const follow = (e: PointerEvent) => {
    const r = section.current!.getBoundingClientRect();
    const p = shared.pointer, l = last.current;
    p.x = e.clientX - r.left;
    p.y = e.clientY - r.top;
    const dt = Math.max(8, e.timeStamp - l.t) / 1000;
    if (dt < 0.2) {
      p.vx += ((e.clientX - l.x) / dt - p.vx) * 0.4;
      p.vy += ((e.clientY - l.y) / dt - p.vy) * 0.4;
    }
    last.current = { x: e.clientX, y: e.clientY, t: e.timeStamp };
  };
  const down = (e: PointerEvent<HTMLElement>) => {
    follow(e);
    if (e.button !== 0 || (e.target as Element).closest('a, button, p, h2')) return;
    const on = shared.hit(shared.pointer.x, shared.pointer.y);
    if (on === null) return;
    press.current = { x: e.clientX, y: e.clientY, on };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    follow(e);
    if (e.pointerType === 'mouse') shared.pointer.inside = true;
    const p = press.current;
    if (p && shared.held === null && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6) shared.held = p.on;
  };
  const release = () => {
    press.current = null;
    shared.held = null;
  };
  const up = () => {
    const p = press.current;
    if (p && shared.held === null) {
      if (p.on === 'badge') turn();
      else shared.act(p.on);
    }
    release();
  };

  return (
    <section
      ref={section}
      id="about"
      className={css.about}
      aria-labelledby="about-title"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={release}
      onPointerLeave={() => { shared.pointer.inside = false; }}
      onMouseDown={(e) => { if (press.current) e.preventDefault(); }}
    >
      <div ref={spot} className={css.spot}>
        {wave > 0 && <i key={wave} className={css.wave} />}
      </div>
      <SectionCanvas
        className={css.canvas}
        shadows="percentage"
        flat
        camera={{ fov: 24 }}
        label={`A name badge on a strap, with a picture of Warda, the name ${person.name} and the words ${person.role}. Colourful 3D buttons, brackets and a pencil float around it.`}
        fallback={
          <div className={css.still}>
            {shown === null ? (
              <>
                <img src={portrait} alt="" />
                <strong>{person.name}</strong>
                <span>{person.role}</span>
              </>
            ) : (
              <div className={css.said}>
                <strong>{TALK[shown].ask}</strong>
                <span>{TALK[shown].answer}</span>
              </div>
            )}
          </div>
        }
      >
        <World shared={shared} spot={spot} section={section} />
      </SectionCanvas>
      <div className={css.words}>
        <h2 id="about-title">Hello, I’m Warda</h2>
        <p className={css.line}>I’m a {person.role}, and a software engineering student in {person.place}.</p>
        <div className={css.asks}>
          {TALK.map((t, i) => (
            <Fragment key={t.ask}>
              <button type="button" aria-pressed={shown === i} onClick={() => ask(i)}>{t.ask}</button>
              {i === 2 && (
                <a href={solvia.link} target="_blank" rel="noreferrer">
                  Visit {solvia.name}
                  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12 12 4M5.5 4H12v6.5" /></svg>
                </a>
              )}
            </Fragment>
          ))}
          <button type="button" className={css.turn} onClick={turn}>{shown === null ? 'Turn my badge over' : 'Back to my picture'}</button>
        </div>
        <p className={css.hint}>Grab the badge and throw it. Everything here moves.</p>
        <p className={css.quiet} role="status">{shown === null ? '' : `${TALK[shown].ask} ${TALK[shown].answer}`}</p>
      </div>
    </section>
  );
}
