export const SETS = {
  Detailed: " .'`,:;i!l+_-?][1)(|tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
  Classic: ' .:-=+*#%@', Dotty: ' .·:oO08@', Blocks: ' ░▒▓█', Binary: ' 01',
};
export type SetName = keyof typeof SETS;
export type Settings = {
  mode: number; ink: string; bg: string; inv: number; set: SetName;
  cols: number; con: number; bri: number; sharp: number; smooth: number;
};
export const DEFAULTS: Settings = { mode: 1, ink: '#ffffff', bg: '#000000', inv: 0, set: 'Detailed', cols: 150, con: 1, bri: 0, sharp: 0.4, smooth: 0.2 };
const base = { cols: 150, sharp: 0.4, inv: 0 };
export const LOOKS = {
  'True color': { ...base, mode: 1, bg: '#000000' },
  White: { ...base, mode: 0, ink: '#ffffff', bg: '#000000' },
  Terminal: { ...base, mode: 0, ink: '#5dff8a', bg: '#02150b' },
  Newsprint: { ...base, mode: 0, ink: '#17181c', bg: '#f1f1ec', inv: 1 },
  'Mono HD': { mode: 2, ink: '#ffffff', bg: '#000000', inv: 0, set: 'Detailed' as SetName, cols: 240, sharp: 1.1 },
};
export type LookName = keyof typeof LOOKS;
