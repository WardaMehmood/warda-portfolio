import { useEffect, type ComponentType } from 'react';
import { SectionGuard } from './lib/SectionGuard';
import { Nav } from './Nav';
import Hero from './sections/hero/Hero';
import About from './sections/about/About';
import Projects from './sections/projects/Projects';
import Experience from './sections/experience/Experience';
import Skills from './sections/skills/Skills';
import Achievements from './sections/achievements/Achievements';
import Contact from './sections/contact/Contact';

const SECTIONS: Record<string, ComponentType> = {
  hero: Hero,
  about: About,
  skills: Skills,
  projects: Projects,
  experience: Experience,
  achievements: Achievements,
  contact: Contact,
};

// In development, /?only=about shows a single section.
const only = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('only') : null;

export default function App() {
  const shown = only && SECTIONS[only] ? [only] : Object.keys(SECTIONS);

  // The browser looks for #projects before the sections exist, so go there once they do.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
  }, []);

  return (
    <>
      {!only && <Nav />}
      <main>
        {shown.map((name) => {
          const Section = SECTIONS[name];
          return (
            <SectionGuard key={name} name={name}>
              <Section />
            </SectionGuard>
          );
        })}
      </main>
    </>
  );
}
