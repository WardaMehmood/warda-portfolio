import { person } from '../../content';

export type Letter = { name: string; email: string; message: string };

/** What is written in the email, also used by "Copy message". */
export const compose = ({ name, email, message }: Letter) => `${message.trim()}\n\n${name.trim()}\n${email.trim()}`;

// Windows drops longer mail links without a word.
const LONGEST = 1900;

/**
 * Hands the letter to the visitor's own email app; the visitor presses send there.
 * This is the only place to change if a real form service is added later.
 * 'long' means the app opens without the message, which then has to be pasted in.
 */
export function send(letter: Letter): 'opened' | 'long' {
  const link = (body: string) =>
    `mailto:${person.email}?subject=${encodeURIComponent(`Message from ${letter.name.trim()}`)}${body && `&body=${encodeURIComponent(body.replace(/\r?\n/g, '\r\n'))}`}`;
  const full = link(compose(letter));
  const fits = full.length <= LONGEST;
  const a = document.createElement('a');
  a.href = fits ? full : link('');
  a.click();
  return fits ? 'opened' : 'long';
}
