import { person, solvia } from '../../content';

/** The questions beside the badge, and the answers it turns over to show. */
export const TALK = [
  { ask: 'What do you do?', answer: `I’m a ${person.role}. I design in Figma and build with React and Next.js.` },
  { ask: 'Where are you?', answer: `I’m a software engineering student in ${person.place}.` },
  { ask: `What is ${solvia.name}?`, answer: `I’m a ${solvia.role.toLowerCase()} at ${solvia.name}. ${solvia.text}` },
  { ask: 'What’s next?', answer: 'I’m looking for remote work, and I’m preparing for a master’s in software engineering.' },
];
