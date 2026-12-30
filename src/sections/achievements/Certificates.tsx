import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { certificates } from '../../content';
import { reducedMotion } from '../../lib/SectionCanvas';
import { signFor } from './symbols';
import css from './Achievements.module.css';

const LAYERS = 7; // the sign is a stack of copies, so it has real thickness when the card tilts

function Sign({ title }: { title: string }) {
  return (
    <div className={css.sign} aria-hidden="true">
      {Array.from({ length: LAYERS }, (_, i) => (
        <svg key={i} viewBox="0 0 240 206" data-side={i < LAYERS - 1} style={{ transform: `translateZ(${16 + i * 6}px)` }}>
          {signFor(title).draw}
        </svg>
      ))}
    </div>
  );
}

function Card({ title, by, image }: (typeof certificates)[number]) {
  const [turned, setTurned] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const large = useRef<HTMLDialogElement>(null);
  const sign = signFor(title);

  const turn = () => {
    setTurned(!turned);
    // The side that turns away becomes inert, so focus moves to the button on the other one.
    requestAnimationFrame(() => (turned ? front : back).current?.focus({ preventScroll: true }));
  };
  const lean = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || reducedMotion) return;
    const r = card.current!.getBoundingClientRect();
    card.current!.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 24}deg`);
    card.current!.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 20}deg`);
  };
  const rest = () => {
    card.current!.style.setProperty('--ry', '0deg');
    card.current!.style.setProperty('--rx', '0deg');
  };

  return (
    <li className={css.slot} style={{ '--cap': sign.cap, '--on': sign.on, '--side': sign.side, '--back': sign.back } as CSSProperties}>
      <div
        ref={card}
        className={css.tilt}
        onPointerMove={lean}
        onPointerLeave={rest}
        onClick={(e) => {
          if ((e.target as Element).closest('button') || window.getSelection()?.toString()) return;
          turn();
        }}
      >
        <div className={css.card} data-turned={turned}>
          <div className={css.front} inert={turned}>
            {image ? <img className={css.picture} src={image} alt={`${title}, ${by}`} loading="lazy" /> : <Sign title={title} />}
            <div className={css.caption}>
              <h4>{title}</h4>
              <div className={css.row}>
                <button ref={front} type="button" onClick={turn}>Who issued it?</button>
                {image && <button type="button" onClick={() => large.current!.showModal()}>Open large</button>}
              </div>
            </div>
          </div>
          <div className={css.back} inert={!turned}>
            <p>
              Issued by
              <strong>{by}</strong>
            </p>
            <svg className={css.stamp} viewBox="0 0 240 206" aria-hidden="true">{sign.draw}</svg>
            <div className={css.caption}>
              <p className={css.again}>{title}</p>
              <div className={css.row}>
                <button ref={back} type="button" onClick={turn}>Turn back</button>
              </div>
            </div>
          </div>
        </div>
      </div>
      {image && (
        <dialog ref={large} className={css.large} aria-label={title} onClick={(e) => e.target === large.current && large.current.close()}>
          <img src={image} alt={`${title}, ${by}`} />
          <form method="dialog"><button>Close</button></form>
        </dialog>
      )}
    </li>
  );
}

export function Certificates() {
  return (
    <div className={css.shelf}>
      <h3 className={css.title}>Certificates</h3>
      <ul className={css.cards}>
        {certificates.map((c) => <Card key={c.title} {...c} />)}
      </ul>
    </div>
  );
}
