import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { projects } from '../../content';
import { SectionCanvas } from '../../lib/SectionCanvas';
import { Picture, StillPlanet } from './Art';
import { useRide, wrap } from './useRide';
import { lazyScene } from '../../lib/lazyScene';
import s from './Projects.module.css';

const World = lazyScene(() => import('./World').then((m) => m.World));

const N = projects.length;

const Arrow = ({ back = false }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" style={back ? { transform: 'scaleX(-1)' } : undefined}>
    <path d="M4 12h15M13 5.5 19.5 12 13 18.5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Turn = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5M19.8 3v4.6h-4.6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function Projects() {
  const cards = useRef<(HTMLElement | null)[]>([]);
  const [flipped, setFlipped] = useState(false);

  const paint = (pos: number) => {
    cards.current.forEach((el, i) => {
      if (!el) return;
      const d = wrap(i - pos, N);
      const a = Math.abs(d);
      const side = Math.sign(d);
      // Between two stops the front pair swing apart, so they never cut through each other.
      const apart = a < 1 ? Math.sin(Math.PI * a) * 40 : 0;
      const fan = Math.min(a, 1) * 15 + Math.max(0, a - 1) * 11;
      el.style.transform = `translate(${side * (fan + apart)}%, ${Math.min(a, 3) * 1.6}%) rotate(${side * Math.min(a, 3) * 5}deg) scale(${1 - Math.min(a, 3) * 0.07})`;
      el.style.zIndex = String(20 - Math.round(a * 2));
      el.style.opacity = String(Math.max(0, Math.min(1, (2.9 - a) * 2.5)));
      el.style.visibility = a > 2.9 ? 'hidden' : 'visible';
    });
  };
  const { ride, active, step, goTo, dragProps } = useRide(N, paint);

  useEffect(() => setFlipped(false), [active]);

  const pick = (i: number) => (i === active ? setFlipped((f) => !f) : goTo(i));

  const flip = (to: boolean) => {
    setFlipped(to);
    const card = cards.current[active];
    // Keep keyboard focus on the side that is now showing.
    if (card?.contains(document.activeElement)) requestAnimationFrame(() => card.querySelector<HTMLElement>(`[data-side="${to ? 'back' : 'front'}"] button`)?.focus({ preventScroll: true }));
  };

  const keys = (e: KeyboardEvent<HTMLElement>) => {
    const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!by || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    // The card that holds focus is about to leave, so keep focus on the stage.
    if ((e.target as HTMLElement).closest('article')) e.currentTarget.focus({ preventScroll: true });
    step(by);
  };

  const tilt = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    const st = e.currentTarget.style;
    st.setProperty('--rx', `${(0.5 - y) * 14}deg`);
    st.setProperty('--ry', `${(x - 0.5) * 18}deg`);
    st.setProperty('--mx', `${x * 100}%`);
    st.setProperty('--my', `${y * 100}%`);
    st.setProperty('--shine', '1');
  };
  const level = (e: PointerEvent<HTMLElement>) => ['--rx', '--ry', '--shine'].forEach((v) => e.currentTarget.style.removeProperty(v));

  return (
    <section id="projects" className={s.section} aria-labelledby="projects-title">
      <div className={s.stage} role="group" aria-roledescription="carousel" aria-label="Projects. Use the left and right arrow keys to travel between them." tabIndex={0} onKeyDown={keys}>
        <header className={s.head}>
          <h2 id="projects-title">Projects</h2>
          <p>Every stop on this planet is something I made. Drag it, or take the bus.</p>
        </header>

        <div className={s.planet} {...dragProps}>
          <SectionCanvas className={s.canvas} label="A small green planet with a yellow bus driving between project stops" shadows="percentage" flat camera={{ fov: 24, position: [0, 4, 20] }} fallback={<StillPlanet className={s.still} />}>
            <World ride={ride} onPick={pick} />
          </SectionCanvas>
        </div>

        <div className={s.side}>
          <div className={s.deck} {...dragProps}>
            {projects.map((p, i) => {
              const on = i === active;
              const turned = on && flipped;
              return (
                <article
                  key={p.id}
                  ref={(el) => void (cards.current[i] = el)}
                  className={s.card}
                  data-id={p.id}
                  data-on={on}
                  aria-label={p.title}
                  aria-hidden={!on}
                  onClick={() => !on && !ride.moved && goTo(i)}
                  onPointerMove={on ? tilt : undefined}
                  onPointerLeave={level}
                >
                  <div className={s.tilt}>
                    <div className={s.flip} data-turned={turned}>
                      <div className={s.shadow} />
                      <div className={`${s.face} ${s.front}`} data-side="front" inert={!on || turned} onClick={() => !ride.moved && flip(true)}>
                        <Picture id={p.id} className={s.picture} />
                        <div className={s.stub}>
                          <div>
                            <h3>{p.title}</h3>
                            <p>{p.tools.join(', ')}</p>
                          </div>
                          <button type="button" className={s.pill} aria-label={`Details of ${p.title}`}>
                            Details <Turn />
                          </button>
                        </div>
                        <span className={s.shine} />
                      </div>
                      <div className={`${s.face} ${s.back}`} data-side="back" inert={!turned}>
                        <div className={s.about}>
                          <Picture id={p.id} className={s.banner} />
                          <h3>{p.title}</h3>
                          <p>{p.text}</p>
                          {p.role && <p className={s.role}>{p.role}.</p>}
                          <ul className={s.tools} aria-label="Tools">
                            {p.tools.map((t) => <li key={t}>{t}</li>)}
                          </ul>
                        </div>
                        <div className={s.actions}>
                          <button type="button" className={s.pill} aria-label="Turn back" onClick={() => flip(false)}>
                            {p.repo && p.link ? 'Back' : 'Turn back'} <Turn />
                          </button>
                          {p.repo && (
                            <a className={s.code} href={p.repo} target="_blank" rel="noreferrer" draggable={false} aria-label={`Code of ${p.title} on GitHub, opens in a new tab`}>Code</a>
                          )}
                          {p.link && (
                            <a className={s.visit} href={p.link} target="_blank" rel="noreferrer" draggable={false} aria-label={`Visit ${p.title}, opens in a new tab`}>
                              Visit <Arrow />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className={s.controls}>
            <button type="button" onClick={() => step(-1)} aria-label="Previous stop"><Arrow back /></button>
            <p aria-live="polite">
              Stop {active + 1} of {N}
              <span className={s.hidden}>: {projects[active].title}</span>
            </p>
            <button type="button" className={s.next} onClick={() => step(1)}>Next stop <Arrow /></button>
          </div>

          <ol className={s.route} aria-label="Go to a project">
            {projects.map((p, i) => (
              <li key={p.id}>
                <button type="button" onClick={() => goTo(i)} aria-label={p.title} aria-current={i === active || undefined} title={p.title}>{i + 1}</button>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* The same facts in reading order, for screen readers. */}
      <ul className={s.hidden} aria-label="All projects">
        {projects.map((p) => (
          <li key={p.id}>
            {p.title}. {p.text} {p.role && `${p.role}.`} Tools: {p.tools.join(', ')}.
          </li>
        ))}
      </ul>
    </section>
  );
}
