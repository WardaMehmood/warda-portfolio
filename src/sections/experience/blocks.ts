import { experience } from '../../content';

export type Look = { color: string; ink: string; height: number; width: number; icon: string };

// Icons are drawn in a 24 by 24 box. They label the entries and the flat tower.
const line = 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
const LOOKS: Record<string, Look> = {
  Alkhidmat: {
    color: '#25a58c', ink: '#1c1a22', height: 1.7, width: 4.4,
    icon: '<path fill="currentColor" d="M12 21C5 15.5 2 12 2 8.2A5.2 5.2 0 0 1 12 6a5.2 5.2 0 0 1 10 2.2C22 12 19 15.5 12 21z"/>',
  },
  FlyRank: {
    color: '#8ccbd6', ink: '#1c1a22', height: 1.05, width: 3.2,
    icon: '<path fill="currentColor" d="M1.5 11.2 22.5 2 17 20.5l-6-4.7L18 7 8 14.2zM8.5 16l3 2.4L8.5 22z"/>',
  },
  ISPR: {
    color: '#0d3b36', ink: '#fffaf0', height: 1.75, width: 2.8,
    icon: `<path ${line} d="M12 9 7.5 22M12 9l4.5 13M9.5 17h5M7 4.5a6 6 0 0 0 0 7M17 4.5a6 6 0 0 1 0 7M3.5 2a10 10 0 0 0 0 12M20.5 2a10 10 0 0 1 0 12"/><circle cx="12" cy="8" r="2.4" fill="currentColor"/>`,
  },
  Zynvex: {
    color: '#2b3fd6', ink: '#fffaf0', height: 1.5, width: 4.2,
    icon: '<path fill="currentColor" fill-rule="evenodd" d="M6 5h12c3.5 0 5 6 5 11 0 4-4 4-5.5 1L16 15H8l-1.5 2C5 20 1 20 1 16 1 11 2.5 5 6 5zm1 2.5V9H5.5v2H7v1.5h2V11h1.5V9H9V7.5zm8 3.5a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zm3-3.5a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8z"/>',
  },
  'Apex IT Solution': {
    color: '#ffb52e', ink: '#1c1a22', height: 2.3, width: 3.5,
    icon: '<path fill="currentColor" fill-rule="evenodd" d="M4 3h16a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zm0 6.5V18h7V9.5zm9.5 0V12H20V9.5zm0 5V17H18v-2.5z"/>',
  },
};
const SPARE: Look = {
  color: '#8ccbd6', ink: '#1c1a22', height: 1.4, width: 3,
  icon: '<rect x="3" y="6" width="18" height="12" rx="3" fill="currentColor"/>',
};

// The newest entry comes first in content.ts; a tower is built from the bottom up, so it lands last.
export const blocks = [...experience].reverse().map((job) => ({ ...job, look: LOOKS[job.place] ?? SPARE }));
export const HEIGHTS = blocks.map((b) => b.look.height);
export const TOTAL = HEIGHTS.reduce((a, b) => a + b, 0);
