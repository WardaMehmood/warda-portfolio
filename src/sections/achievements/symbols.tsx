import type { ReactNode } from 'react';

/** One strong sign for each certificate, picked by what its title mentions. */
type Sign = { cap: string; on: string; side: string; back: string; draw: ReactNode };

const code: Sign = {
  cap: '#d2351a', on: '#fffaf0', side: '#7d1a08', back: '#8a1f0c',
  draw: (
    <>
      <rect x="18" y="34" width="204" height="142" rx="20" fill="#1c1a22" />
      <path d="M18 54a20 20 0 0 1 20-20h164a20 20 0 0 1 20 20v12H18z" fill="#fff0d2" />
      <circle cx="40" cy="50" r="6" fill="#d2351a" /><circle cx="59" cy="50" r="6" fill="#ffb52e" /><circle cx="78" cy="50" r="6" fill="#1c8c77" />
      <g fill="none" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round">
        <path d="M84 92 54 121l30 29M156 92l30 29-30 29" stroke="#ffb52e" />
        <path d="m131 86-22 70" stroke="#9ed6c4" />
      </g>
    </>
  ),
};

const shield: Sign = {
  cap: '#2b3fd6', on: '#fffaf0', side: '#121d74', back: '#1c2ba0',
  draw: (
    <>
      <path d="M120 10c24 17 50 25 78 26 3 72-18 125-78 156C60 161 39 108 42 36c28-1 54-9 78-26z" fill="#fff0d2" />
      <path d="M120 32c18 12 38 18 59 20 0 56-17 94-59 118C78 146 61 108 61 52c21-2 41-8 59-20z" fill="#1c8c77" />
      <path d="M98 94V78a22 22 0 0 1 44 0v16" fill="none" stroke="#fffaf0" strokeWidth="13" strokeLinecap="round" />
      <rect x="82" y="88" width="76" height="58" rx="13" fill="#ffb52e" />
      <circle cx="120" cy="111" r="9" fill="#1c1a22" /><path d="M115 113h10l3 20h-16z" fill="#1c1a22" />
    </>
  ),
};

const search: Sign = {
  cap: '#ffb52e', on: '#1c1a22', side: '#9a5c00', back: '#1c1a22',
  draw: (
    <>
      <path d="m62 132-36 40" fill="none" stroke="#1c1a22" strokeWidth="24" strokeLinecap="round" />
      <circle cx="96" cy="90" r="62" fill="#d2351a" />
      <circle cx="96" cy="90" r="45" fill="#fff0d2" />
      <path d="M72 101v14M90 88v27M108 73v42" fill="none" stroke="#1c8c77" strokeWidth="12" strokeLinecap="round" />
      <g transform="translate(146 104) rotate(-14)">
        <path d="m10 50 8 30" fill="none" stroke="#1c1a22" strokeWidth="16" strokeLinecap="round" />
        <path d="M-4 20h26L68-6v76L22 46H-4a10 10 0 0 1-10-10v-6a10 10 0 0 1 10-10z" fill="#2b3fd6" />
        <rect x="62" y="-14" width="15" height="92" rx="7.5" fill="#fff0d2" />
      </g>
    </>
  ),
};

export const signFor = (title: string): Sign => (/secur/i.test(title) ? shield : /seo|marketing/i.test(title) ? search : code);
