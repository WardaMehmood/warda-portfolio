import { person } from '../../content';

export type Letter = { name: string; email: string; message: string };

/** What is written in the email, also used by "Copy message". */
export const compose = ({ name, email, message }: Letter) => `${message.trim()}\n\n${name.trim()}\n${email.trim()}`;

// Windows drops longer mail links without a word.
const LONGEST = 1900;

export const direct = person.formKey !== '';

/** Sends the letter from the page. It arrives in Warda's inbox, and her reply goes to the visitor. */
export async function post(letter: Letter, trap: boolean) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 15000);
  try {
    const answer = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: person.formKey,
        subject: `Portfolio message from ${letter.name.trim()}`,
        from_name: 'Portfolio',
        name: letter.name.trim(),
        email: letter.email.trim(),
        message: letter.message.trim(),
        botcheck: trap,
      }),
      signal: stop.signal,
    });
    return answer.ok && (await answer.json()).success === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Hands the letter to the visitor's own email app; the visitor presses send there.
 * 'long' means the app opens without the message, which then has to be pasted in.
 */
export function mail(letter: Letter): 'opened' | 'long' {
  const link = (body: string) =>
    `mailto:${person.email}?subject=${encodeURIComponent(`Message from ${letter.name.trim()}`)}${body && `&body=${encodeURIComponent(body.replace(/\r?\n/g, '\r\n'))}`}`;
  const full = link(compose(letter));
  const fits = full.length <= LONGEST;
  const a = document.createElement('a');
  a.href = fits ? full : link('');
  a.click();
  return fits ? 'opened' : 'long';
}
