import { useEffect, useRef, useState } from 'react';
import { cvs, person } from '../../content';
import { SectionCanvas, reducedMotion } from '../../lib/SectionCanvas';
import { lazyScene } from '../../lib/lazyScene';
import { LetterForm } from './LetterForm';
import { OVER } from './over';
import css from './Contact.module.css';

const Envelope = lazyScene(() => import('./Envelope').then((m) => m.Envelope));

const mailto = `mailto:${person.email}`;

const hasWebGL = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
})();

// The stamps next to the address label.
const stamps: { name: string; href: string; file?: boolean; color: string; ink: string; icon: string }[] = [
  { name: 'LinkedIn', href: person.linkedin, color: '#2b3fd6', ink: '#fffaf0', icon: '<path d="M4 9h4v11H4zM10 9h3.8v1.6c.7-1.2 1.9-1.9 3.4-1.9 2.6 0 3.8 1.7 3.8 4.6V20h-4v-6c0-1.4-.5-2.1-1.5-2.1s-1.5.8-1.5 2.1v6h-4z"/><circle cx="6" cy="5.4" r="2.3"/>' },
  { name: 'GitHub', href: person.github, color: '#ffb52e', ink: '#1c1a22', icon: '<path d="M4.6 3.2c1.6 0 3 .8 3.9 1.6a13 13 0 0 1 7 0c.9-.8 2.3-1.6 3.9-1.6.6 1.6.5 3 .1 4 1 1.2 1.6 2.600 1.600 4.300 0 4.700-3.300 6.200-6 6.700.5.6.8 1.400.8 2.500V22H8.100v-1.700c-2.500.5-3.500-.6-4.200-1.800-.4-.7-.9-1.100-1.600-1.500 1.900-.7 3 .6 3.700 1.500.6.8 1.300.9 2.100.6.1-.6.400-1 .7-1.300-2.700-.4-5.900-1.900-5.900-6.300 0-1.700.6-3.100 1.600-4.300-.4-1-.5-2.400.1-4z"/>' },
  { name: cvs[0].name, href: cvs[0].file, file: true, color: '#0d3b36', ink: '#fffaf0', icon: '<path d="M10 3h4v8h4.500L12 17.500 5.500 11H10zM4 19h16v2.500H4z"/>' },
  { name: cvs[1].name, href: cvs[1].file, file: true, color: '#fff0d2', ink: '#0d3b36', icon: '<path d="M10 3h4v8h4.500L12 17.500 5.500 11H10zM4 19h16v2.500H4z"/>' },
];

const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" dangerouslySetInnerHTML={{ __html: d }} />;

/** The ink stamp a post office leaves on a letter. */
const Postmark = () => (
  <svg className={css.postmark} viewBox="0 0 250 120" preserveAspectRatio="xMinYMid slice" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
    <defs><path id="postmark-ring" d="M18 60a42 42 0 0 1 84 0a42 42 0 0 1-84 0" /></defs>
    <circle cx="60" cy="60" r="56" />
    <circle cx="60" cy="60" r="35" />
    <text fill="currentColor" stroke="none" fontSize="11.500" fontWeight="800" textLength="252"><textPath href="#postmark-ring">{`${person.place.toUpperCase()} * `.repeat(2)}</textPath></text>
    <path d="M44 50h32v22H44zM44 51l16 12 16-12" strokeLinejoin="round" />
    {[30, 50, 70, 90].map((y) => <path key={y} d={`M126 ${y}q10-9 20 0t20 0t20 0t20 0t20 0t18 0`} />)}
  </svg>
);

/** The envelope without WebGL, and while the 3D one is loading. */
function FlatEnvelope({ open }: { open: boolean }) {
  return (
    <div className={css.flat} data-open={open} aria-hidden="true">
      <div className={css.back} />
      <div className={css.flap}><svg viewBox="0 0 300 120" preserveAspectRatio="none"><path d="M0 0H300L166 112Q150 124 134 112Z" /></svg></div>
      <svg className={css.pocket} viewBox="0 0 300 200">
        <path d="M0 14 150 118 300 14V184Q300 200 284 200H16Q0 200 0 184Z" fill="#fff0d2" />
        <path d="M4 194 136 100Q150 90 164 100L296 194Q291 200 284 200H16Q9 200 4 194Z" fill="#f3d9a4" />
        <g fill="#1c1a22"><ellipse cx="95" cy="146" rx="10" ry="12" /><ellipse cx="205" cy="146" rx="10" ry="12" /><path d="M133 160q17 3 34 0q-3 21-17 21t-17-21z" /></g>
        <g fill="#fffaf0"><circle cx="98" cy="141" r="3.500" /><circle cx="208" cy="141" r="3.500" /></g>
      </svg>
      <i className={css.seal} />
    </div>
  );
}

export default function Contact() {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false); // the 3D envelope is on screen
  const [copied, setCopied] = useState<'' | 'yes' | 'no'>('');
  const [tall, setTall] = useState<number | null>(null); // height the canvas keeps while the page makes room for the sheet
  const address = useRef<HTMLAnchorElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLFormElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const writer = useRef<HTMLButtonElement>(null);
  const used = useRef(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(''), 4000);
    return () => clearTimeout(t);
  }, [copied]);

  const toggle = () => {
    used.current = true;
    if (!open) setTall((t) => t ?? stage.current!.offsetHeight);
    setOpen(!open);
  };

  // From the label below: bring out the letter, or go to it when it is already out.
  const write = () => {
    if (!open) return toggle();
    sheet.current!.scrollIntoView({ block: 'center' });
    sheet.current!.querySelector<HTMLElement>('h3')!.focus({ preventScroll: true });
  };

  // The keyboard follows the letter: into the form when it is out, back to the button when it is gone.
  useEffect(() => {
    if (!used.current) return;
    if (!open) {
      button.current!.focus({ preventScroll: true });
      const t = setTimeout(() => setTall(null), 700);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      const paper = sheet.current!;
      const at = document.activeElement;
      // On a touch screen the first field would pull up the keyboard over the letter, so the title gets the focus there.
      const first = paper.querySelector<HTMLElement>(matchMedia('(pointer: coarse)').matches ? 'h3' : 'input');
      if (!at || at === document.body || at === button.current || at === writer.current) first?.focus({ preventScroll: true });
      const r = paper.getBoundingClientRect();
      if (r.top < 84 || r.bottom > window.innerHeight) window.scrollBy({ top: r.top - 100 });
    }, reducedMotion ? 0 : 1150);
    const resize = () => setTall(null);
    window.addEventListener('resize', resize);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', resize);
    };
  }, [open]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(person.email);
      setCopied('yes');
    } catch {
      // No clipboard permission: select the address so it can be copied by hand.
      window.getSelection()?.selectAllChildren(address.current!);
      setCopied('no');
    }
  };

  return (
    <section id="contact" className={css.section} aria-labelledby="contact-title">
      <div className={css.intro}>
        <h2 id="contact-title">Write to me</h2>
      </div>

      <div
        ref={stage}
        className={css.stage}
        data-open={open}
        onKeyDown={(e) => {
          if (open && e.key === 'Escape' && !e.nativeEvent.isComposing) toggle();
        }}
      >
        <div className={css.room}><LetterForm id="letter" open={open} sheet={sheet} /></div>
        {!ready && <div className={css.press} onClick={toggle}><FlatEnvelope open={open} /></div>}
        {hasWebGL && (
          <div className={css.reach} data-ready={ready} style={tall ? { height: tall + OVER.top + OVER.bottom, bottom: -OVER.bottom } : { top: -OVER.top, bottom: -OVER.bottom }}>
            <SectionCanvas className={css.canvas} shadows="percentage" flat camera={{ fov: 24, near: 1, far: 90, position: [0, 3, 20] }}>
              <Envelope open={open} sheet={sheet} onToggle={toggle} onReady={setReady} />
            </SectionCanvas>
          </div>
        )}
        {open && <div className={css.face} onClick={toggle} />}
        <button ref={button} className={css.toggle} aria-controls="letter" onClick={toggle}>{open ? 'Close the envelope' : 'Open the envelope'}</button>
      </div>

      <div className={css.desk}>
        <div className={css.label}>
          <Postmark />
          <p className={css.text} role="status">
            {copied === 'yes' ? 'Copied. My address is on your clipboard.' : copied === 'no' ? 'Copying is blocked, so I selected it for you.' : 'Write to me right here, or find me on LinkedIn and GitHub.'}
          </p>
          <a ref={address} className={css.address} href={mailto}>{person.email}</a>
          <div className={css.actions}>
            <button ref={writer} className={css.send} aria-controls="letter" onClick={write}>Write a message</button>
            <button className={css.copy} onClick={copy}>{copied === 'yes' ? 'Copied' : 'Copy address'}</button>
          </div>
        </div>
        <ul className={css.stamps}>
          {stamps.map((s) => (
            <li key={s.name}>
              <a className={css.stamp} href={s.href} {...(s.file ? { download: true } : { target: '_blank', rel: 'noreferrer' })}>
                <span className={css.paper}>
                  <span className={css.picture} style={{ background: s.color, color: s.ink }}><Icon d={s.icon} /></span>
                  <span className={css.name}>{s.name}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      <footer className={css.footer}>
        <p>{person.name}, {person.place}</p>
        <a href="#top">Back to the top</a>
      </footer>
    </section>
  );
}
