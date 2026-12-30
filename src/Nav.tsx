import { useEffect, useState } from 'react';
import { person } from './content';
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

  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setCurrent(e.target.id)),
      { rootMargin: '-45% 0px -50%' },
    );
    document.querySelectorAll('main > section').forEach((s) => seen.observe(s));
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', esc);
    return () => {
      seen.disconnect();
      window.removeEventListener('keydown', esc);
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
        <a className={css.cv} href={person.cv} target="_blank" rel="noreferrer">CV</a>
      </nav>
    </header>
  );
}
