import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { person } from '../../content';
import { reducedMotion, SectionCanvas } from '../../lib/SectionCanvas';
import type { Mood } from '../../avatar/Avatar';
import flatUrl from './avatar-flat.webp';
import css from './Hero.module.css';
import { Intro } from './Intro';
import { lazyScene } from '../../lib/lazyScene';
import { toCss, DISTANCE, FOV, getLayout, now, outline, START, sunAt, tones, type Layout, type Stage } from './stage';

const Scene = lazyScene(() => import('./Scene').then((m) => m.Scene));

// The intro belongs to the front door only, not to links into the page.
const withIntro = () => !reducedMotion && ['', '#', '#top'].includes(window.location.hash) && window.scrollY < 40;
const LINES = ['Hi, I’m Warda.', 'Nice to meet you!', 'Come and see what I make.'];

function Words({ copy }: { copy?: boolean }) {
  const Name = copy ? 'p' : 'h1';
  return (
    <>
      <Name className={css.name}>
        {person.name.split(' ').map((word) => <span key={word}>{word} </span>)}
      </Name>
      <p className={css.role}>{person.role}</p>
      <p className={css.links}>
        <a className={css.main} href="#projects">See my work</a>
        <a className={css.second} href="#contact">Get in touch</a>
      </p>
    </>
  );
}

/** The same picture without WebGL. It is there until the 3D scene has drawn itself. */
function Flat({ layout: l }: { layout: Layout }) {
  return (
    <div className={css.flat} aria-hidden>
      <svg width={l.w} height={l.h}><path d={outline(2, l)} fill="#f0a02c" /><path d={outline(1, l)} fill="#2a9c7e" /></svg>
      <img src={flatUrl} alt="" style={{ left: l.ax - 530 * l.scale, top: l.crest - l.foot * l.scale, width: 1088 * l.scale }} />
      <svg width={l.w} height={l.h}><path d={outline(0, l)} fill="#256a52" /></svg>
    </div>
  );
}

export default function Hero() {
  const section = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const disc = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);

  const [intro, setIntro] = useState(withIntro);
  const [drawn, setDrawn] = useState(false);
  const drawnRef = useRef(false);
  const [mood, setMood] = useState<Mood>('idle');
  const [layout, setLayout] = useState<Layout | null>(null);
  const [line, setLine] = useState(-1);
  const [saying, setSaying] = useState(false);
  const [stage] = useState<Stage>(() => ({ sun: START, goal: START, look: { x: 0, y: 0, at: -10 }, tapAt: -10 }));

  useLayoutEffect(() => {
    const el = view.current!;
    const measure = () => {
      const l = getLayout(el.clientWidth, el.clientHeight, words.current!.offsetTop + words.current!.offsetHeight);
      setLayout((old) => (old && old.w === l.w && old.h === l.h && old.scale === l.scale ? old : l));
    };
    measure();
    const seen = new ResizeObserver(measure);
    seen.observe(el);
    seen.observe(words.current!);
    return () => seen.disconnect();
  }, []);

  // Paints the sky and sun, and cuts the dark copy of the text to the shape of the sun.
  const paint = useMemo(() => {
    const a = { r: 0, g: 0, b: 0 };
    const b = { r: 0, g: 0, b: 0 };
    return (l: Layout) => {
      const s = sunAt(stage.sun, l);
      disc.current!.style.transform = `translate(${s.x - s.r}px, ${s.y - s.r}px) scale(${(s.r * 2) / 100})`;
      disc.current!.style.background = toCss(tones.disc(stage.sun, a));
      sky.current!.style.background = `linear-gradient(${toCss(tones.sky(stage.sun, a))} 52%, ${toCss(tones.horizon(stage.sun, b))} 84%)`;
      const w = words.current!;
      const lift = l.narrow ? 0 : w.offsetHeight / 2; // the block is centred with translate
      copy.current!.style.clipPath = `circle(${s.r}px at ${s.x - w.offsetLeft}px ${s.y - w.offsetTop + lift}px)`;
    };
  }, [stage]);

  // Scrolling through the section moves the sun; it glides after, and stops when it is there.
  useLayoutEffect(() => {
    if (!layout) return;
    let frame = 0;
    let last = 0;
    const aim = () => {
      const box = section.current!.getBoundingClientRect();
      const way = box.height - window.innerHeight;
      stage.goal = reducedMotion || way < 50 ? START : START + (1 - START) * Math.min(1, Math.max(0, -box.top / way));
    };
    const step = () => {
      const t = now();
      stage.sun += (stage.goal - stage.sun) * (1 - Math.exp(-6 * Math.min(t - last, 0.1)));
      last = t;
      if (Math.abs(stage.goal - stage.sun) < 0.0005) stage.sun = stage.goal;
      paint(layout);
      frame = stage.sun === stage.goal ? 0 : requestAnimationFrame(step);
    };
    const scrolled = () => {
      aim();
      if (frame || stage.sun === stage.goal) return;
      last = now();
      frame = requestAnimationFrame(step);
    };
    aim();
    stage.sun = stage.goal;
    paint(layout);
    window.addEventListener('scroll', scrolled, { passive: true });
    return () => {
      window.removeEventListener('scroll', scrolled);
      cancelAnimationFrame(frame);
    };
  }, [layout, paint, stage]);

  useEffect(() => {
    const move = (e: PointerEvent) => void (stage.look = { x: e.clientX, y: e.clientY, at: now() });
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [stage]);

  const endIntro = useCallback(() => setIntro(false), []);
  // index.html paints the page in the colour of the intro until the intro itself is there.
  useLayoutEffect(() => document.documentElement.classList.remove('opening'), []);
  // The scene reports its first frames, and also when its canvas goes away.
  const report = useCallback((on: boolean) => {
    drawnRef.current = on;
    setDrawn(on);
  }, []);

  const timers = useRef({ calm: 0, hush: 0 });
  useEffect(() => () => {
    clearTimeout(timers.current.calm);
    clearTimeout(timers.current.hush);
  }, []);
  const greet = () => {
    clearTimeout(timers.current.calm);
    clearTimeout(timers.current.hush);
    stage.tapAt = now();
    setMood('idle'); // so that a second tap starts again
    requestAnimationFrame(() => setMood('happy'));
    setLine((n) => n + 1);
    setSaying(true);
    timers.current.calm = window.setTimeout(() => setMood('idle'), 1500);
    timers.current.hush = window.setTimeout(() => setSaying(false), 3200);
  };

  const l = layout;
  const vars = l
    ? ({ '--ax': `${l.ax}px`, '--head': `${l.crest - (l.foot - 35) * l.scale}px`, '--crest': `${l.crest}px`, '--unit': `${l.scale}px` } as CSSProperties)
    : undefined;

  return (
    <section id="top" ref={section} className={css.hero} data-still={reducedMotion}>
      <div ref={view} className={css.view} style={vars}>
        <div ref={sky} className={css.sky} />
        <div ref={disc} className={css.sun} />
        {l && !drawn && <Flat layout={l} />}
        {l && (
          <SectionCanvas
            className={css.canvas}
            label="Warda as a 3D character, standing among low hills with a big sun behind"
            flat
            shadows="percentage"
            camera={{ fov: FOV, position: [0, 0, DISTANCE], near: 1, far: 60 }}
          >
            <Scene stage={stage} layout={l} mood={mood} onDrawn={report} />
          </SectionCanvas>
        )}

        <button className={css.avatar} onClick={greet} aria-label="Say hi to Warda" />
        <p className={css.bubble} data-shown={saying} role="status">{line < 0 ? '' : LINES[line % LINES.length]}</p>

        <div ref={words} className={css.words}>
          <Words />
          <div ref={copy} className={css.copy} aria-hidden inert><Words copy /></div>
        </div>
      </div>
      {intro && <Intro drawn={drawnRef} onDone={endIntro} />}
    </section>
  );
}
