import css from './Achievements.module.css';

/** The stage as a plain drawing. It needs no WebGL, so there is always something to see. */
export function Still({ pick }: { pick: number }) {
  const medal = (x: number, enamel: string, ribbon: string, sign: string, n: number) => (
    <g>
      <path d={`M${x - 82} 560V346q0-34 34-34h96q34 0 34 34v214`} fill="none" stroke="#fffaf0" strokeWidth="13" strokeLinecap="round" />
      <g className={css.piece} data-on={pick === n}>
        <path d={`m${x - 44} 312 44 88 44-88`} fill="none" stroke={ribbon} strokeWidth="27" />
        <path d={`m${x - 44} 312 44 88 44-88`} fill="none" stroke="#fff0d2" strokeWidth="7" />
        <circle cx={x} cy="469" r="70" fill="#b8700a" /><circle cx={x} cy="463" r="70" fill="#ffb52e" /><circle cx={x} cy="463" r="53" fill={enamel} />
        <path d={sign} transform={`translate(${x} 463)`} fill="none" stroke="#fffaf0" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  );
  return (
    <svg className={css.still} viewBox="0 0 800 780" aria-hidden="true">
      <path d="M250-40h300l190 700H60z" fill="#ffe2ae" opacity="0.13" />
      <path d="M10 664v34a390 82 0 0 0 780 0v-34z" fill="#d9b27a" />
      <ellipse cx="400" cy="664" rx="390" ry="82" fill="#fff0d2" /><ellipse cx="400" cy="658" rx="362" ry="70" fill="#1c8c77" />
      {[-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map((i) => (
        <circle key={i} cx={400 + Math.sin(i * 0.225) * 386} cy={682 + Math.cos(i * 0.225) * 82} r="8.5" fill={i % 2 ? '#a5641c' : '#fffaf0'} />
      ))}
      <rect x="62" y="575" width="230" height="86" rx="10" fill="#2b3fd6" /><rect x="508" y="575" width="230" height="86" rx="10" fill="#ffb52e" />
      <rect x="52" y="553" width="245" height="32" rx="15" fill="#fff0d2" /><rect x="503" y="553" width="245" height="32" rx="15" fill="#fff0d2" />
      <rect x="288" y="510" width="224" height="160" rx="10" fill="#d2351a" /><path d="M288 566h224M288 598h224M288 630h224" stroke="#ec5a3a" strokeWidth="8" />
      <rect x="278" y="488" width="244" height="36" rx="17" fill="#fff0d2" />
      {medal(172, '#d2351a', '#2b3fd6', 'M-18-15q2-19 20-19 19 0 19 18 0 11-13 18-8 5-8 14M0 33v.1', 1)}
      {medal(628, '#2b3fd6', '#d2351a', 'm-17-17-18 17 18 17M17-17 35 0 17 17M7-24-7 24', 2)}
      <g className={css.piece} data-on={pick === 0}>
        <rect x="322" y="462" width="156" height="29" rx="10" fill="#1c1a22" /><path d="M342 452h116l12 14H330z" fill="#fffaf0" />
        <path d="M400 458c26-14 44 6 26 2s20-14 32-2" fill="none" stroke="#2b3fd6" strokeWidth="4" strokeLinecap="round" />
        <path d="m373 396 27 62 27-62z" fill="#f0c27c" /><path d="m392 440 8 18 8-18z" fill="#1c1a22" />
        <path d="M372 318h56v80h-56z" fill="#d2351a" /><path d="M390 318h20v80h-20z" fill="#ec5a3a" />
        <path d="M306 162c-88-20-88 84 20 92M494 162c88-20 88 84-20 92" fill="none" stroke="#e8960f" strokeWidth="21" strokeLinecap="round" />
        <path d="M298 134h204c2 90-30 148-78 160v28h-48v-28c-48-12-80-70-78-160z" fill="#ffb52e" />
        <path d="M322 146c0 62 16 106 40 126" fill="none" stroke="#ffe0a0" strokeWidth="13" strokeLinecap="round" />
        <rect x="286" y="120" width="228" height="24" rx="12" fill="#ffcf6b" /><rect x="364" y="306" width="72" height="16" rx="8" fill="#e8960f" />
        <path d="m400 158 14 32 35 3-27 23 8 34-30-18-30 18 8-34-27-23 35-3z" fill="none" stroke="#d2351a" strokeWidth="9" strokeLinejoin="round" />
      </g>
      {[[90, 120, 20, '#d2351a'], [180, 210, -30, '#9ed6c4'], [230, 90, 50, '#ffb52e'], [590, 100, -20, '#2b3fd6'], [650, 215, 35, '#fff0d2'], [725, 130, 10, '#d2351a'], [560, 235, 60, '#ffb52e'], [120, 270, 70, '#2b3fd6'], [255, 250, 15, '#fff0d2'], [700, 285, -50, '#9ed6c4']].map(([x, y, a, c]) => (
        <rect key={`${x}`} x={x} y={y} width="15" height="21" rx="2" fill={`${c}`} transform={`rotate(${a} ${x} ${y})`} />
      ))}
    </svg>
  );
}
