import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { SectionCanvas, reducedMotion } from '../../lib/SectionCanvas';
import { TOTAL, blocks } from './blocks';
import { lazyScene } from '../../lib/lazyScene';
import type { TowerApi } from './Tower';
import css from './Experience.module.css';

const Tower = lazyScene(() => import('./Tower').then((m) => m.Tower));

const narrow = () => window.innerWidth <= 860;
const tone = (i: number) => ({ '--i': i, '--block': blocks[i].look.color, '--on': blocks[i].look.ink }) as CSSProperties;

const hasWebGL = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
})();

const Icon = ({ i }: { i: number }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: blocks[i].look.icon }} />
);

/** The tower without WebGL, and while the 3D one is loading. */
function FlatTower({ landed, active, wobble, onChoose }: { landed: number; active: number; wobble: number; onChoose: (i: number) => void }) {
  return (
    <div key={wobble} className={`${css.flat} ${wobble ? css.wobble : ''}`} aria-hidden="true">
      {blocks.map((b, i) => (
        <div
          key={b.place}
          className={css.slab}
          data-landed={i < landed}
          data-active={i === active}
          onClick={() => onChoose(i)}
          style={{ ...tone(i), height: `${(b.look.height / TOTAL) * 100}%`, aspectRatio: `${b.look.width} / ${b.look.height}` }}
        >
          <Icon i={i} />
        </div>
      ))}
    </div>
  );
}

export default function Experience() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const entries = useRef<(HTMLLIElement | null)[]>([]);

  const tower = useRef<TowerApi>(null);
  const settled = useRef(0); // blocks that have dropped, remembered while the canvas is unmounted

  const [reached, setReached] = useState(0); // the entry the scroll position points at
  const [landed, setLanded] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [wobble, setWobble] = useState(0);
  const [ready, setReady] = useState(false);
  const pick = useRef<{ y: number; there: boolean } | null>(null);
  const active = chosen ?? reached;

  const release = useCallback(() => {
    pick.current = null;
    setChosen(null);
  }, []);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const tall = window.innerHeight;
      if (section.current!.getBoundingClientRect().top > tall * 0.55) return;
      const line = tall * (narrow() ? 0.74 : 0.62);
      let at = 0;
      entries.current.forEach((li, i) => {
        if (li && li.getBoundingClientRect().top < line) at = i;
      });
      setReached(at);
      setLanded((n) => Math.max(n, at + 1));
      // A chosen block stays chosen until the visitor scrolls on.
      const p = pick.current;
      if (p) {
        const away = Math.abs(window.scrollY - p.y);
        if (away < 20) p.there = true;
        else if (p.there && away > 140) release();
      }
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(measure);
    };
    // Taking over during the glide to an entry also hands control back to the scroll position.
    const onWheel = () => pick.current && !pick.current.there && release();
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchmove', onWheel, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchmove', onWheel);
    };
  }, [release]);

  const choose = useCallback((i: number) => {
    const li = entries.current[i]!.getBoundingClientRect();
    const top = narrow() ? stage.current!.getBoundingClientRect().bottom + 8 : 96;
    const bottom = window.innerHeight - 16;
    // Bring the entry on screen only when it is not already there.
    let by = 0;
    if (li.top < top || li.bottom > bottom) by = li.top - Math.max(top, (top + bottom - li.height) / 2);
    const furthest = document.documentElement.scrollHeight - window.innerHeight;
    const y = Math.min(furthest, Math.max(0, window.scrollY + by));
    pick.current = { y, there: Math.abs(y - window.scrollY) < 20 };
    setChosen(i);
    setLanded((n) => Math.max(n, i + 1));
    if (!pick.current.there) window.scrollTo({ top: y });
  }, []);

  return (
    <section id="experience" ref={section} className={css.section} aria-labelledby="experience-title">
      <div className={css.intro}>
        <h2 id="experience-title">My experience, block by block</h2>
        <p>Every internship is a block in this tower. The newest one sits on top.</p>
      </div>

      <div ref={stage} className={css.stage} data-ready={ready}>
        {!ready && <FlatTower landed={landed} active={active} wobble={wobble} onChoose={choose} />}
        {hasWebGL && (
          <SectionCanvas className={css.canvas} shadows="percentage" flat camera={{ fov: 26, near: 1, far: 90, position: [0, 4, 24] }}>
            <Tower api={tower} landed={landed} active={active} settled={settled} onChoose={choose} onReady={setReady} />
          </SectionCanvas>
        )}
        {!reducedMotion && (
          <button className={css.shake} onClick={() => (tower.current ? tower.current.shake() : setWobble(wobble + 1))}>Shake it</button>
        )}
      </div>

      <ol className={css.list}>
        {blocks.map((b, i) => (
          <li
            key={b.place}
            ref={(el) => void (entries.current[i] = el)}
            className={css.entry}
            data-active={i === active}
            style={tone(i)}
            onClick={(e) => {
              // Selecting text or following the link is not choosing the entry.
              if ((e.target as HTMLElement).closest('a') || window.getSelection()?.toString()) return;
              choose(i);
            }}
          >
            <span className={css.tile}><Icon i={i} /></span>
            <div>
              <h3><button aria-current={i === active ? 'true' : undefined}>{b.place}</button></h3>
              <p className={css.role}>{b.role}</p>
              {b.when && <p className={css.when}>{b.when}</p>}
              {b.text && <p className={css.text}>{b.text}</p>}
              {b.link && (
                <a className={css.link} href={b.link} target="_blank" rel="noreferrer">Visit {new URL(b.link).host.replace('www.', '')}</a>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
