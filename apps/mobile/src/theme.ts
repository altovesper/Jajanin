import type { StatusTone } from "@jajanin/domain";

// Hex values for places that cannot take a className (icon colors, shadows,
// placeholder text). Keep in step with global.css and the web tokens.
export const color = {
  ink: "#141F38",
  inkSoft: "#2A3553",
  muted: "#5B6579",
  faint: "#7A8396",
  line: "#D9CFBB",
  paper: "#F6F0E4",
  paperDeep: "#ECE3D1",
  sheet: "#FFFDF8",
  chili: "#E4572E",
  chiliDeep: "#B83D19",
  chiliSoft: "#FBE1D6",
  sun: "#FFC000",
  sunSoft: "#FFF1C2",
  sky: "#1F8FB0",
  skyDeep: "#156A83",
  skySoft: "#D8EEF4",
  leaf: "#2C9A55",
  leafDeep: "#1F7A42",
  leafSoft: "#DCF0E2",
  brick: "#CF3B2B",
  brickSoft: "#F8DCD8",
  white: "#FFFFFF",
} as const;

/** Same tone mapping as the web StatusTag. */
export const TONE: Record<StatusTone, { fg: string; bg: string }> = {
  new: { fg: color.chiliDeep, bg: color.sunSoft },
  progress: { fg: color.ink, bg: color.paperDeep },
  ready: { fg: color.leafDeep, bg: color.leafSoft },
  moving: { fg: color.skyDeep, bg: color.skySoft },
  done: { fg: color.muted, bg: color.sheet },
  refunded: { fg: color.brick, bg: color.brickSoft },
};
