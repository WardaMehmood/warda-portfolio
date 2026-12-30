import { lazy, type ComponentType } from 'react';

/**
 * 3D code is most of the site's weight, so it arrives after the text. Each part
 * loads when its section comes near, or earlier, once the page is quiet.
 */
export function lazyScene<T extends ComponentType<any>>(load: () => Promise<T>) {
  const get = () => load().then((c) => ({ default: c }));
  const ahead = () => window.setTimeout(() => void get().catch(() => {}), 4000); // a failure is handled where the part is used
  if (document.readyState === 'complete') ahead();
  else window.addEventListener('load', ahead, { once: true });
  return lazy(get);
}
