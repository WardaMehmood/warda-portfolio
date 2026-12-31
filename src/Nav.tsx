import { useEffect, useRef, useState } from 'react';
import { cvs } from './content';
import css from './Nav.module.css';

const LINKS = [
  ['about', 'About'],
  ['skills', 'Skills'],
  ['projects', 'Projects'],
  ['experience', 'Experience'],
  ['achievements', 'Awards'],
  ['contact', 'Contact'],
];

export function Nav() {
  const [current, setCurrent] = useState('');
  const [open, setOpen] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const cv = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setCurrent(e.target.id)),
      { rootMargin: '-45% 0px -50%' },
    );
    document.querySelectorAll('main > section').forEach((s) => seen.observe(s));
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      setChoosing(false);
    };
    const away = (e: Event) => !cv.current!.contains(e.target as Node) && setChoosing(false);
    window.addEventListener('keydown', esc);
    window.addEventListener('pointerdown', away);
    window.addEventListener('focusin', away);
    return () => {
      seen.disconnect();
      window.removeEventListener('keydown', esc);
      window.removeEventListener('pointerdown', away);
      window.removeEventListener('focusin', away);
    };
  }, []);

  return (
    <header className={css.bar}>
      <a className={css.name} href="#top">Warda</a>
      <button className={css.toggle} aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
        {open ? 'Close' : 'Menu'}
      </button>
      <nav id="menu" className={css.links} data-open={open} aria-label="Sections">
        {LINKS.map(([id, label]) => (
          <a key={id} href={`#${id}`} aria-current={current === id ? 'true' : undefined} onClick={() => setOpen(false)}>{label}</a>
        ))}
        <div ref={cv} className={css.cv}>
          <button className={css.pick} aria-expanded={choosing} aria-controls="cvs" onClick={() => setChoosing(!choosing)}>Download CV</button>
          <ul id="cvs" className={css.cvs} data-open={choosing}>
            {cvs.map((c) => (
              <li key={c.name}>
                <a href={c.file} download onClick={() => { setChoosing(false); setOpen(false); }}>
                  <b>{c.name}</b><span>{c.note}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </header>
  );
}
