// Gloamvale tuning: five descents, each wider, hungrier and darker than the last.
export const DESCENTS = [
  { name: "The Shallow Roots", cols: 15, rows: 9,  braid: 0.10, keys: 0, gems: 3,  oil: 2, thorns: 0, par: 45,  drain: 0.55 },
  { name: "Mosslight Hollow",  cols: 19, rows: 11, braid: 0.08, keys: 1, gems: 5,  oil: 3, thorns: 2, par: 70,  drain: 0.65 },
  { name: "The Bramble Choir", cols: 23, rows: 13, braid: 0.07, keys: 1, gems: 7,  oil: 4, thorns: 4, par: 95,  drain: 0.75 },
  { name: "Ironroot Deep",     cols: 27, rows: 15, braid: 0.05, keys: 2, gems: 9,  oil: 5, thorns: 6, par: 125, drain: 0.85 },
  { name: "The Gloam Heart",   cols: 31, rows: 17, braid: 0.04, keys: 2, gems: 12, oil: 6, thorns: 9, par: 160, drain: 0.95 },
];
export const SCORE = { gem: 150, key: 60, oil: 25, gate: 40, stepCost: 1, descent: 500, parBonusPerSecond: 8, chartBonusPerPct: 4 };
export const START_OIL = 100;
export const OIL_FLASK = 38;
export const THORN_OIL_COST = 9;
export const THORN_TIME_COST = 4;
export const START_PULSES = 3;
export const PULSE_SECONDS = 2.6;
export const MOVE_MS = 118;
export const BOARD_W = 780;
export const BOARD_H = 368;
