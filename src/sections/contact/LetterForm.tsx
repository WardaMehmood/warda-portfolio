import { useId, useRef, useState, type ReactNode, type RefObject, type SubmitEvent } from 'react';
import { person } from '../../content';
import { compose, direct, mail, post, type Letter } from './send';
import css from './LetterForm.module.css';

type Field = keyof Letter;
const ORDER: Field[] = ['name', 'email', 'message'];

function check(letter: Letter) {
  const wrong: Partial<Letter> = {};
  if (!letter.name.trim()) wrong.name = 'Please add your name.';
  if (!letter.email.trim()) wrong.email = 'Please add your email.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(letter.email.trim())) wrong.email = 'This email looks incomplete.';
  if (!letter.message.trim()) wrong.message = 'Please write a message.';
  return wrong;
}

type Props = { id: string; open: boolean; sheet: RefObject<HTMLFormElement | null> };

/** The letter from the envelope. It stays mounted, so a closed letter keeps what was typed. */
export function LetterForm({ id, open, sheet }: Props) {
  const uid = useId();
  const inputs = useRef<Partial<Record<Field, HTMLInputElement | HTMLTextAreaElement | null>>>({});
  const [letter, setLetter] = useState<Letter>({ name: '', email: '', message: '' });
  const [wrong, setWrong] = useState<Partial<Letter>>({});
  const [result, setResult] = useState<'' | 'sending' | 'sent' | 'failed' | 'opened' | 'long'>('');
  const trap = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState<'' | 'yes' | 'no'>('');

  const submit = async (e: SubmitEvent) => {
    e.preventDefault();
    if (result === 'sending') return;
    const found = check(letter);
    setWrong(found);
    setCopied('');
    const first = ORDER.find((f) => found[f]);
    if (first) {
      setResult('');
      inputs.current[first]!.focus();
    } else if (direct) {
      setResult('sending');
      const sent = await post(letter, trap.current!.checked);
      setResult(sent ? 'sent' : 'failed');
      if (sent) setLetter((now) => ({ ...now, message: '' }));
    } else setResult(mail(letter));
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(compose(letter));
      setCopied('yes');
    } catch {
      // No clipboard permission: select the message so it can be copied by hand.
      inputs.current.message!.focus();
      inputs.current.message!.select();
      setCopied('no');
    }
  };

  const bind = (field: Field) => ({
    id: `${uid}${field}`,
    name: field,
    required: true,
    value: letter[field],
    readOnly: result === 'sending',
    ref: (el: HTMLInputElement | HTMLTextAreaElement | null) => void (inputs.current[field] = el),
    'aria-invalid': wrong[field] ? true : undefined,
    'aria-describedby': wrong[field] ? `${uid}${field}-error` : undefined,
    onChange: (e: { target: { value: string } }) => {
      setLetter({ ...letter, [field]: e.target.value });
      setWrong({ ...wrong, [field]: undefined });
      setResult('');
      setCopied('');
    },
  });
  const row = (field: Field, label: string, control: ReactNode) => (
    <div className={css[field]}>
      <div className={css.top}>
        <label htmlFor={`${uid}${field}`}>{label}</label>
        {wrong[field] && <span id={`${uid}${field}-error`} className={css.error}>{wrong[field]}</span>}
      </div>
      {control}
    </div>
  );

  return (
    <form id={id} ref={sheet} className={css.sheet} data-open={open} inert={!open} noValidate onSubmit={submit} aria-labelledby={`${uid}title`}>
      <h3 id={`${uid}title`} tabIndex={-1}>Dear Warda,</h3>
      <svg className={css.stamp} viewBox="0 0 46 54" aria-hidden="true">
        <rect width="46" height="54" rx="4" fill="#ffb52e" />
        <rect x="4" y="4" width="38" height="46" rx="2" fill="none" stroke="#1c1a22" strokeWidth="1.500" strokeDasharray="3 2.500" />
        <path d="M10 18h26v18H10z" fill="#fff0d2" />
        <path d="M10 18h26L23 28z" fill="#d2351a" />
        <path d="M17 29.500v1.500M29 29.500v1.500M20.500 31.500q2.500 2.500 5 0" fill="none" stroke="#1c1a22" strokeWidth="1.800" strokeLinecap="round" />
      </svg>
      <div className={css.fields}>
        {row('name', 'Your name', <input type="text" autoComplete="name" {...bind('name')} />)}
        {row('email', 'Your email', <input type="email" autoComplete="email" spellCheck={false} {...bind('email')} />)}
        {row('message', 'Your message', <textarea {...bind('message')} />)}
      </div>
      <div className={css.end}>
        {/* Only robots fill this in. */}
        <input ref={trap} type="checkbox" name="botcheck" className={css.trap} tabIndex={-1} aria-hidden="true" />
        <button type="submit" className={css.go} aria-disabled={result === 'sending' || undefined}>
          {!direct ? 'Open in my email app' : result === 'sending' ? 'Sending…' : 'Send message'}
        </button>
        <div className={css.note}>
          <p role="status">
            {copied === 'yes' ? <>Copied. Paste it into an email to <b>{person.email}</b></>
              : copied === 'no' ? 'Copying is blocked, so I selected your message for you.'
              : result === 'opened' ? 'Your email app should have opened. Press send there, or copy the message.'
              : result === 'long' ? 'Your message is too long to fill in for you. Copy it, then paste it into the email.'
              : result === 'sending' ? 'Your letter is on its way.'
              : result === 'sent' ? <b>Sent. Thank you! I’ll reply to your email.</b>
              : result === 'failed' ? 'That did not go through. Try again, or send it from your email app.'
              : direct ? 'It comes straight to my inbox. I’ll reply to your email.'
              : 'This writes the email for you. You press send in your own app.'}
          </p>
          {result === 'failed' && <button type="button" className={css.copy} onClick={() => setResult(mail(letter))}>Open email app</button>}
          {(result === 'opened' || result === 'long') && <button type="button" className={css.copy} onClick={copy}>{copied === 'yes' ? 'Copied' : 'Copy message'}</button>}
        </div>
      </div>
    </form>
  );
}
