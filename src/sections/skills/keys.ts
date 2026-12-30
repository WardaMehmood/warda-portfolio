import { projects, skills } from '../../content';

export type Key = { name: string; group: number; seenIn: string[] };

// One entry per skill, in the order of content.ts. group is its index in `skills`.
export const keys: Key[] = skills.flatMap(({ items }, group) =>
  items.map((name) => ({
    name,
    group,
    seenIn: projects.filter((p) => p.tools.includes(name.replace(' (basic)', ''))).map((p) => p.title),
  })),
);

// Keycap colour and lettering for each group, then for the Play key.
export const PALETTE = [
  { cap: '#ffb52e', ink: '#1c1a22' },
  { cap: '#d2351a', ink: '#fffaf0' },
  { cap: '#fff0d2', ink: '#1c1a22' },
  { cap: '#14705f', ink: '#fffaf0' },
  { cap: '#4a4658', ink: '#ffb52e' },
];

export const PLAY = -1;
export type Placed = { key: number; name: string; tone: number; x: number; z: number; w: number; row: number; col: number };
export type Layout = { width: number; depth: number; pitch: number; placed: Placed[]; compact: boolean };

// Relative key widths, row by row. The keys fill these slots in order; the last slot is Play.
const WIDE = [
  [1.6, 1.8, 2.15, 1.65, 1.5, 2.5],
  [2.8, 1.65, 2.35, 2.75, 1.65],
  [2.85, 2.15, 2.5, 1.65, 2.05],
  [1.8, 2.25, 1.65, 3.25, 2.25],
];
const NARROW = [
  [1.4, 1.52, 2.08],
  [1.35, 1.25, 2.4],
  [3, 2],
  [2.2, 2.8],
  [2, 3],
  [2.4, 2.6],
  [1.35, 1.8, 1.85],
  [2.9, 2.1],
  [3.2, 1.8],
];

function build(rows: number[][], pitch: number, compact: boolean): Layout {
  const width = Math.max(...rows.map((r) => r.reduce((a, b) => a + b, 0)));
  const slots = rows.flat().length;
  const placed: Placed[] = [];
  // If a skill is added in content.ts, the extra keys form new rows of their own.
  const all = [...rows];
  for (let left = keys.length + 1 - slots; left > 0; left -= compact ? 2 : 5) all.push(Array(Math.min(left, compact ? 2 : 5)).fill(compact ? 2.5 : 2.24));
  all.forEach((row, r) => {
    const total = row.reduce((a, b) => a + b, 0);
    let x = -width / 2;
    row.forEach((raw, c) => {
      const w = (raw * width) / total;
      const n = placed.length;
      if (n > keys.length) return;
      const play = n === keys.length;
      placed.push({
        key: play ? PLAY : n,
        name: play ? 'Play' : keys[n].name,
        tone: play ? 4 : keys[n].group,
        x: x + w / 2,
        z: (r - (all.length - 1) / 2) * pitch,
        w,
        row: r,
        col: c,
      });
      x += w;
    });
  });
  return { width, depth: all.length * pitch, pitch, placed, compact };
}

export const wide = build(WIDE, 1.38, false);
export const narrow = build(NARROW, 1, true);

const line = (d: string, w = 2) => `<g fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;
const shield = '<path d="M3.5 2.5h17l-1.6 16L12 21.5l-6.9-3z"/>';
const snake = '<path fill-rule="evenodd" d="M12 1.8c-3.9 0-4.8 1.4-4.8 3v2.5H12v1.1H5.2C3 8.4 1.8 10 1.8 12.200s1.1 3.6 3 3.600h1.400v-1.900c0-1.7 1.2-2.8 2.9-2.800h5.100c1.4 0 2.4-1 2.4-2.400V4.800c0-1.8-1.6-3-4.6-3zM9.5 3.700a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/>';

// Simple line symbols on a 24 by 24 grid, drawn for this keyboard.
const SYMBOLS: Record<string, string> = {
  React: line('<ellipse cx="12" cy="12" rx="10.5" ry="4.2"/><ellipse cx="12" cy="12" rx="10.5" ry="4.2" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10.5" ry="4.2" transform="rotate(120 12 12)"/>', 1.6) + '<circle cx="12" cy="12" r="2.2" fill="currentColor"/>',
  'Next.js': line('<circle cx="12" cy="12" r="10.5"/><path d="M8.5 16.500v-9l8 10.500M15.7 7.500v5"/>'),
  JavaScript: line('<rect x="1.8" y="1.8" width="20.4" height="20.4" rx="3"/><path d="M10 10v6.300a2.2 2.2 0 0 1-4.3.4M18.3 11.300c-.6-.9-1.3-1.3-2.3-1.3-1.3 0-2.2.7-2.2 1.9 0 2.6 4.8 1.5 4.8 4.3 0 1.4-1 2.3-2.5 2.3-1.3 0-2.2-.6-2.7-1.6"/>'),
  HTML: line(shield + '<path d="M15.8 7H8.300l.4 4.600h6.700l-.5 4.3-2.9 1.1-2.9-1.1"/>'),
  CSS: line(shield + '<path d="M8.2 7h7.600l-.8 8.9-3 1.1-3-1.100M9 11.600h6.2"/>'),
  'Tailwind CSS': '<path fill="currentColor" d="M6 9.600C6.8 6.4 8.8 4.8 12 4.800c4.8 0 5.4 3.6 7.8 4.2 1.6.4 3-.2 4.2-1.8-.8 3.2-2.8 4.8-6 4.8-4.8 0-5.4-3.6-7.8-4.2-1.6-.4-3 .2-4.2 1.800zM0 16.800C.8 13.6 2.8 12 6 12c4.8 0 5.4 3.6 7.8 4.2 1.6.4 3-.2 4.2-1.8-.8 3.2-2.8 4.8-6 4.8-4.8 0-5.4-3.6-7.8-4.2-1.6-.4-3 .2-4.2 1.800z"/>',
  'Framer Motion': '<path fill="currentColor" d="M4.5 1.500h15v7h-7.500zM4.5 8.500H12l7.5 7H12v7l-7.5-7z"/>',
  Figma: line('<path d="M12 1.500H8.700a3.5 3.5 0 0 0 0 7H12zM12 1.500h3.300a3.5 3.5 0 0 1 0 7H12zM12 8.500H8.700a3.5 3.5 0 0 0 0 7H12zM12 15.500H8.700a3.5 3.5 0 1 0 3.3 3.500z"/><circle cx="15.5" cy="12" r="3.5"/>', 1.8),
  Prototyping: line('<rect x="1.8" y="2.8" width="8" height="12" rx="2"/><rect x="14.2" y="13" width="8" height="8.5" rx="2"/><path d="M9.8 6h5.700a2.7 2.7 0 0 1 2.7 2.700V13M15.7 7.900M15.6 10.300l2.6 2.6 2.6-2.6"/>'),
  'Interface design': line('<rect x="1.8" y="3" width="20.4" height="18" rx="3"/><path d="M1.8 8.500h20.400M8.5 8.500V21M12.5 13h5.800M12.5 17h3"/>'),
  MySQL: line('<ellipse cx="12" cy="5.3" rx="9" ry="3.5"/><path d="M3 5.300v13.400c0 1.9 4 3.5 9 3.500s9-1.6 9-3.500V5.300M3 12c0 1.9 4 3.5 9 3.500s9-1.6 9-3.5"/>'),
  'Database design': line('<rect x="1.8" y="2" width="9" height="9" rx="1.5"/><rect x="13.2" y="13" width="9" height="9" rx="1.5"/><path d="M1.8 5.500h9M13.2 16.500h9M10.8 7.500h4.700a2.2 2.2 0 0 1 2.2 2.200V13"/>'),
  'PHP (basic)': line('<ellipse cx="12" cy="12" rx="11" ry="7.5"/>', 1.8) + line('<path d="M5.2 15.800l1.2-6h1.700c2.5 0 2.2 3.7-.4 3.700H5.700M11.5 7.500l-1.2 6M11 10c2.2-.8 3.1 0 2.8 1.200l-.5 2.300M14.8 15.800l1.2-6h1.700c2.5 0 2.2 3.7-.4 3.700h-2"/>', 1.4),
  'Python (basic)': `<g fill="currentColor">${snake}<g transform="rotate(180 12 12)">${snake}</g></g>`,
  Git: line('<rect x="4.3" y="4.3" width="15.4" height="15.4" rx="2.5" transform="rotate(45 12 12)"/><path d="M12 7.500v9M12 9l3.5 3"/>', 1.8) + '<g fill="currentColor"><circle cx="12" cy="7.3" r="1.7"/><circle cx="12" cy="16.7" r="1.7"/><circle cx="15.8" cy="12.3" r="1.7"/></g>',
  GitHub: '<path fill="currentColor" fill-rule="evenodd" d="M3.6 2.500c2.2.1 4 .9 5.2 1.800a14 14 0 0 1 6.4 0c1.2-.9 3-1.7 5.2-1.8.7 2 .6 3.7.2 4.900A7.5 7.5 0 0 1 22.5 12.500c0 5.7-4.2 8.5-10.5 8.500S1.5 18.2 1.5 12.500c0-2 .7-3.7 1.9-5.1-.4-1.2-.5-2.9.2-4.900zM7.5 11C5.3 11 4.2 12.4 4.2 14.300c0 3 2.8 4.2 7.8 4.200s7.8-1.2 7.8-4.200c0-1.9-1.1-3.3-3.3-3.3-1.5 0-2.7.4-4.5.4S9 11 7.5 11z"/><g fill="currentColor"><ellipse cx="8.3" cy="14.6" rx="1.3" ry="1.9"/><ellipse cx="15.7" cy="14.6" rx="1.3" ry="1.9"/></g>',
  Vercel: '<path fill="currentColor" d="M12 2.500l11 19H1z"/>',
  WordPress: line('<circle cx="12" cy="12" r="10.5"/><path d="M6 8l3.3 9L12 9.500l2.7 7.500L18 8"/>'),
  SEO: line('<circle cx="10" cy="10" r="8"/><path d="M16 16l6 6M6.8 12.500v-1.500M10 12.500v-4M13.2 12.500V7"/>', 2.2),
  'Digital marketing': line('<path d="M2 9v6h4.500L16 20V4L6.5 9zM6.5 15l1.5 6.500h3L9.7 17M19.5 9a4.5 4.5 0 0 1 0 6"/>'),
  Play: '<path fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round" d="M6 4l13 8-13 8z"/>',
};
export const symbol = (name: string) => SYMBOLS[name] ?? line('<circle cx="12" cy="12" r="8"/>');
