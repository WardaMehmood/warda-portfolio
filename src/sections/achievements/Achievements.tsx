import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { achievements } from '../../content';
import { SectionCanvas } from '../../lib/SectionCanvas';
import { Certificates } from './Certificates';
import { lazyScene } from '../../lib/lazyScene';
import type { StageApi } from './Stage';
import { Still } from './Still';
import css from './Achievements.module.css';

const Stage = lazyScene(() => import('./Stage').then((m) => m.Stage));

// The winning entry owns the trophy, so it comes first whatever its place in content.ts.
const entries = [...achievements].sort((a, b) => Number(!!b.win) - Number(!!a.win));
const TONES = [['#ffb52e', '#1c1a22'], ['#d2351a', '#fffaf0'], ['#2b3fd6', '#fffaf0']];

const hasWebGL = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
})();

export default function Achievements() {
  const [pick, setPick] = useState(0);
  const [ready, setReady] = useState(false); // the 3D stage has drawn a frame; until then, and without WebGL, the drawing is shown
  const stage = useRef<StageApi>(null);
  const show = useRef<HTMLDivElement>(null);

  // One burst of confetti as a welcome, the first time the stage is properly in view.
  useEffect(() => {
    let timer = 0;
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      timer = window.setTimeout(() => stage.current?.burst(), 900);
    }, { threshold: 0.45 });
    seen.observe(show.current!);
    return () => {
      seen.disconnect();
      clearTimeout(timer);
    };
  }, []);

  const cheer = () => {
    setPick(0);
    stage.current?.burst();
  };
  const flip = (medal: number) => {
    setPick(medal + 1);
    stage.current?.flip(medal);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') stage.current?.spin(-4);
    else if (e.key === 'ArrowRight') stage.current?.spin(4);
  };

  return (
    <section id="achievements" className={css.section}>
      <div ref={show} className={css.show} data-ready={ready}>
        <Still pick={pick} />
        {hasWebGL && (
          <SectionCanvas className={css.canvas} shadows="percentage" flat camera={{ fov: 28, near: 1, far: 60, position: [0, 3.75, 14] }} style={{ touchAction: 'pan-y' }}>
            <Stage pick={pick} api={stage} onTrophy={cheer} onMedal={flip} onReady={setReady} />
          </SectionCanvas>
        )}
        <div className={css.words}>
          <h2>Achievements worth confetti</h2>
          <ul className={css.list}>
            {entries.map((a, i) => (
              <li
                key={a.title}
                data-on={pick === i}
                style={{ '--cap': TONES[i % 3][0], '--on': TONES[i % 3][1] } as CSSProperties}
                onClick={() => !window.getSelection()?.toString() && setPick(i)}
              >
                <h3><button type="button" aria-pressed={pick === i} onClick={() => setPick(i)}>{a.title}</button></h3>
                <p className={css.event}>{a.event}</p>
                <p>{a.text}</p>
              </li>
            ))}
          </ul>
          {hasWebGL && (
            <div className={css.play}>
              <button type="button" className={css.act} onKeyDown={onKeyDown} onClick={() => (pick === 0 ? cheer() : flip(pick - 1))}>
                {pick === 0 ? 'Throw confetti' : 'Flip the medal'}
              </button>
              <p>Drag the trophy, tap a medal.</p>
            </div>
          )}
        </div>
      </div>
      <Certificates />
    </section>
  );
}
