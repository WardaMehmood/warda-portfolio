import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { skills } from '../../content';
import { SectionCanvas, reducedMotion } from '../../lib/SectionCanvas';
import { lazyScene } from '../../lib/lazyScene';
import type { KeyboardApi } from './Keyboard';
import { PALETTE, PLAY, keys, narrow, symbol, wide } from './keys';
import css from './Skills.module.css';

const Keyboard = lazyScene(() => import('./Keyboard').then((m) => m.Keyboard));

const ROUNDS = 5;
const tone = (n: number) => ({ '--cap': PALETTE[n].cap, '--on': PALETTE[n].ink }) as CSSProperties;
const list = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

const hasWebGL = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
})();

const Symbol = ({ name }: { name: string }) => (
  <svg className={css.symbol} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: symbol(name) }} />
);

function useMatch(query: string) {
  const [on, setOn] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const update = () => setOn(m.matches);
    update();
    m.addEventListener('change', update);
    return () => m.removeEventListener('change', update);
  }, [query]);
  return on;
}

type Game = { order: number[]; at: number; missed: number | null; started: number; seconds: number };

export default function Skills() {
  const stage = useRef<HTMLDivElement>(null);
  const api = useRef<KeyboardApi>(null);
  const audio = useRef<AudioContext>(null);
  const typed = useRef({ text: '', at: 0 });
  const small = useMatch('(max-width: 760px)');
  const layout = small ? narrow : wide;

  const [ready, setReady] = useState(false); // the 3D keyboard is on screen; until then the flat one is
  const [arrived, setArrived] = useState(false);
  const [last, setLast] = useState<number | null>(null);
  const [group, setGroup] = useState<number | null>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [sound, setSound] = useState(false);

  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => e.isIntersecting && setArrived(true), { threshold: 0.25 });
    seen.observe(stage.current!);
    return () => seen.disconnect();
  }, []);

  const click = useCallback((pitch: number) => {
    const ctx = audio.current;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch * 2, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(pitch, ctx.currentTime + 0.05);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  }, []);

  const toggleSound = () => {
    if (sound) {
      audio.current?.close();
      audio.current = null;
    } else {
      audio.current = new AudioContext();
      click(420);
    }
    setSound(!sound);
  };
  useEffect(() => () => void audio.current?.close(), []);

  const play = useCallback(() => {
    const order = keys.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, ROUNDS);
    setGroup(null);
    setLast(null);
    setGame({ order, at: 0, missed: null, started: performance.now(), seconds: 0 });
  }, []);

  const press = useCallback(
    (k: number) => {
      api.current?.press(k);
      click(k === PLAY ? 300 : 320 + keys[k].group * 60);
      if (k === PLAY) return play();
      setLast(k);
      if (!game || game.at >= ROUNDS) return setGame(null);
      if (game.order[game.at] !== k) return setGame({ ...game, missed: k });
      const at = game.at + 1;
      setGame({ ...game, at, missed: null, seconds: Math.round((performance.now() - game.started) / 1000) });
      if (at === ROUNDS) api.current?.wave(null);
    },
    [click, game, play],
  );

  const show = (g: number | null) => {
    setGroup(g);
    setGame(null);
    setLast(null);
    api.current?.wave(g);
    click(g === null ? 280 : 320 + g * 60);
  };

  // Letters press keys only while focus is inside this section. Everything else is left to the page.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !/^[a-z]$/i.test(e.key)) return;
    const now = performance.now();
    const letter = e.key.toLowerCase();
    const word = now - typed.current.at < 1200 ? typed.current.text + letter : letter;
    const starts = (s: string) => keys.flatMap((k, i) => (k.name.toLowerCase().startsWith(s) ? [i] : []));
    let hits = starts(word);
    typed.current = { text: hits.length ? word : letter, at: now };
    if (!hits.length) hits = starts(letter);
    if (!hits.length) return;
    // The same letter again moves on to the next match, a longer word narrows it down.
    const here = last === null ? -1 : hits.indexOf(last);
    const exact = keys.findIndex((k) => k.name.toLowerCase() === typed.current.text);
    if (exact >= 0 && exact !== last) return press(exact);
    // Finishing a word that already found its key presses it again, but does not count as a new answer.
    if (typed.current.text.length > 1 && here >= 0) return api.current?.press(last!);
    press(hits[(here + 1) % hits.length]);
  };

  const target = game && game.at < ROUNDS ? keys[game.order[game.at]] : null;
  const readout = useMemo(() => {
    if (game && !target) return { tone: 0, icon: 'Play', name: 'All found!', note: `You found ${ROUNDS} keys in ${game.seconds} seconds.` };
    if (game && target) {
      const count = `${game.at + 1} of ${ROUNDS}.`;
      const note = game.missed !== null ? `That was ${keys[game.missed].name}. Keep looking.` : game.at ? 'Found it! Now this one.' : 'Press it on the keyboard.';
      return { tone: 4, icon: 'SEO', name: `Find ${target.name.replace(' (basic)', '')}`, note: `${count} ${note}` };
    }
    if (last !== null) {
      const k = keys[last];
      return { tone: k.group, icon: k.name, name: k.name, note: `${skills[k.group].group}.${k.seenIn.length ? ` Used in ${list(k.seenIn)}.` : ''}` };
    }
    if (group !== null) return { tone: group, icon: skills[group].items[0], name: skills[group].group, note: `${list(skills[group].items)}.` };
    return null;
  }, [game, target, last, group]);

  return (
    <section id="skills" className={css.section} onKeyDown={onKeyDown}>
      <div className={css.top}>
        <div className={css.intro}>
          <h2>Skills you can press</h2>
          <p>
            Press any key. Some of them show the projects I used them in.
            <span className={css.typing}> You can also click the keyboard and type.</span>
          </p>
          <div className={css.groups} role="group" aria-label="Show a group of skills">
            {skills.map((s, i) => (
              <button key={s.group} type="button" className={css.button} style={tone(i)} aria-pressed={group === i} onClick={() => show(i)}>
                {s.group}
              </button>
            ))}
            <button type="button" className={css.button} style={tone(4)} onClick={() => show(null)}>All</button>
          </div>
        </div>
      </div>

      <div className={css.play}>
        <div className={css.readout} style={readout ? tone(readout.tone) : undefined} data-on={!!readout}>
          <span key={readout?.name} className={css.cap}><Symbol name={readout?.icon ?? 'Interface design'} /></span>
          <p aria-live="polite" className={css.said}>
            <strong>{readout?.name ?? 'Press any key'}</strong>
            <span>{readout?.note ?? `${keys.length} skills, one colour per group.`}</span>
          </p>
        </div>

        <div
          ref={stage}
          className={css.stage}
          data-ready={ready}
          tabIndex={0}
          role="group"
          aria-label="Skills keyboard. Type the first letters of a skill to press its key."
          style={{ '--rows': layout.depth / layout.pitch } as CSSProperties}
        >
          {hasWebGL && (
            <SectionCanvas
              className={css.canvas}
              shadows="percentage"
              flat
              camera={{ fov: 15, near: 2, far: 160, position: [0, 30, 20] }}
              style={{ touchAction: 'pan-y' }}
            >
              <Keyboard layout={layout} headroom={small ? 130 : 300} api={api} arrived={arrived || reducedMotion} group={group} onPress={press} onReady={setReady} />
            </SectionCanvas>
          )}
          {!ready && (
            <div className={css.flat} data-compact={small}>
              {Array.from({ length: Math.round(layout.depth / layout.pitch) }, (_, row) => (
                <div key={row} className={css.row}>
                  {layout.placed.filter((p) => p.row === row).map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      className={css.key}
                      style={{ ...tone(p.tone), flex: `${p.w} 1 0` }}
                      data-up={group === p.tone}
                      onClick={() => press(p.key)}
                    >
                      <Symbol name={p.name} />
                      <span>{p.name}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className={css.extras}>
        <button type="button" className={css.quiet} onClick={game && target ? () => setGame(null) : play}>
          {game && target ? 'Stop the game' : 'Play: find 5 keys'}
        </button>
        <button type="button" className={css.quiet} aria-pressed={sound} onClick={toggleSound}>
          {sound ? 'Turn key sounds off' : 'Turn key sounds on'}
        </button>
      </div>

      {/* The 3D keys are pixels, so screen readers and search engines get the same skills as text. The flat keys are real buttons. */}
      {ready && (
        <ul className={css.hidden}>
          {skills.map((s) => (
            <li key={s.group}>{s.group}: {s.items.join(', ')}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
