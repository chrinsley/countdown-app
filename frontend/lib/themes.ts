export type ParticleMotion = "rise" | "fall" | "twinkle";

export interface ParticleConfig {
  glyphs: string[];
  /** Colours applied to text glyphs (emoji keep their own colours). */
  colors?: string[];
  motion: ParticleMotion;
  count: number;
  /** Min and max glyph size in px. */
  size: [number, number];
  opacity?: number;
  /** Duration multiplier: 2 = twice as slow. */
  speed?: number;
  /** For "twinkle": vertical band (in % of screen height) where glyphs appear. */
  yRange?: [number, number];
}

export interface Theme {
  id: string;
  name: string;
  /** Shown in the theme picker. */
  icon: string;
  /** Any CSS `background` value. */
  background: string;
  text: string;
  /** Headline shown when the countdown reaches zero. */
  doneText: string;
  /** CSS font-family for the title (see app/layout.tsx for the font variables). */
  font?: string;
  /** CSS font-family for the big numbers. Defaults to `font`. */
  numFont?: string;
  italic?: boolean;
  /** Shrinks very wide fonts so four columns of numbers still fit. */
  numScale?: number;
  /** CSS text-shadow for the big numbers. */
  glow?: string;
  particles?: ParticleConfig;
  /** Optional different look once the countdown has finished. */
  done?: { background: string; text: string };
}

const PLAYFAIR = "var(--font-playfair), Georgia, serif";
const CORMORANT = "var(--font-cormorant), Georgia, serif";
const FREDOKA = "var(--font-fredoka), system-ui, sans-serif";
const ORBITRON = "var(--font-orbitron), system-ui, sans-serif";

export const THEMES: Theme[] = [
  {
    id: "classic",
    name: "Classic",
    icon: "◷",
    background: "#2540ff",
    text: "#ffffff",
    doneText: "Time’s up.",
    done: { background: "#ffb000", text: "#101b33" },
  },
  {
    id: "love",
    name: "Love",
    icon: "♥",
    background:
      "radial-gradient(ellipse at 18% 8%, rgba(255,120,150,.75) 0%, transparent 55%), radial-gradient(ellipse at 92% 92%, rgba(90,5,40,.9) 0%, transparent 60%), linear-gradient(160deg, #c2185b 0%, #8e0e3d 55%, #4a0a26 100%)",
    text: "#fff1f4",
    doneText: "It’s time, my love.",
    font: PLAYFAIR,
    italic: true,
    glow: "0 4px 30px rgba(255,120,160,.45)",
    particles: {
      glyphs: ["♥", "❤", "♡"],
      colors: ["#ff9db5", "#ffd1dc", "#ff5c85"],
      motion: "rise",
      count: 24,
      size: [16, 46],
      opacity: 0.75,
    },
  },
  {
    id: "wedding",
    name: "Wedding",
    icon: "💍",
    background:
      "radial-gradient(ellipse at 50% 0%, #fffaf0 0%, transparent 60%), linear-gradient(180deg, #f6ead6 0%, #e9d3ae 100%)",
    text: "#4a3a24",
    doneText: "The big day is here.",
    font: CORMORANT,
    numScale: 0.95,
    particles: {
      glyphs: ["❀", "✿", "❁"],
      colors: ["#e8b4b8", "#f3c9cc", "#d9a441"],
      motion: "fall",
      count: 20,
      size: [16, 34],
      opacity: 0.8,
      speed: 1.3,
    },
  },
  {
    id: "birthday",
    name: "Birthday",
    icon: "🎂",
    background: "linear-gradient(145deg, #ff3d81 0%, #ff7a3d 48%, #ffc83d 100%)",
    text: "#ffffff",
    doneText: "Happy birthday! 🎉",
    font: FREDOKA,
    numScale: 0.9,
    glow: "0 4px 24px rgba(130,20,50,.35)",
    particles: {
      glyphs: ["🎈", "🎉", "★", "✦"],
      colors: ["#ffffff", "#fff0a8"],
      motion: "rise",
      count: 20,
      size: [20, 48],
      opacity: 0.9,
    },
  },
  {
    id: "newyear",
    name: "New Year",
    icon: "🥂",
    background:
      "radial-gradient(ellipse at 50% 120%, rgba(190,130,20,.55) 0%, transparent 60%), linear-gradient(180deg, #05060f 0%, #0d1230 100%)",
    text: "#fbe9b0",
    doneText: "Happy New Year!",
    font: PLAYFAIR,
    glow: "0 0 40px rgba(255,200,80,.4)",
    particles: {
      glyphs: ["✦", "✧", "★", "✺"],
      colors: ["#ffd76a", "#fff2c4", "#e8b13c"],
      motion: "twinkle",
      count: 44,
      size: [10, 30],
    },
  },
  {
    id: "christmas",
    name: "Christmas",
    icon: "🎄",
    background:
      "radial-gradient(ellipse at 50% 0%, rgba(60,170,110,.6) 0%, transparent 62%), linear-gradient(170deg, #0f5a3a 0%, #0a3a26 70%, #5c0c16 100%)",
    text: "#fff6e5",
    doneText: "Merry Christmas!",
    font: "var(--font-xmas), Georgia, serif",
    numScale: 0.95,
    particles: {
      glyphs: ["❄", "❅", "❆"],
      colors: ["#ffffff", "#e7f4ff"],
      motion: "fall",
      count: 38,
      size: [12, 34],
      opacity: 0.85,
    },
  },
  {
    id: "winter",
    name: "Winter",
    icon: "❄",
    background:
      "radial-gradient(ellipse at 70% 0%, rgba(190,227,255,.65) 0%, transparent 55%), linear-gradient(180deg, #2b5d95 0%, #123a66 60%, #0a2442 100%)",
    text: "#f2f9ff",
    doneText: "Winter is here.",
    particles: {
      glyphs: ["❄", "❅", "❆"],
      colors: ["#ffffff", "#cfe8ff"],
      motion: "fall",
      count: 44,
      size: [10, 30],
      opacity: 0.8,
      speed: 1.2,
    },
  },
  {
    id: "halloween",
    name: "Halloween",
    icon: "🎃",
    background:
      "radial-gradient(circle at 82% 18%, rgba(255,205,110,.95) 0, rgba(255,205,110,.95) 6%, rgba(255,140,40,.28) 7%, transparent 24%), linear-gradient(180deg, #1a0b2e 0%, #2a0f3d 60%, #3d1405 100%)",
    text: "#ffd9a0",
    doneText: "Boo! Time’s up.",
    font: "var(--font-creepster), Impact, sans-serif",
    numScale: 0.9,
    glow: "0 0 30px rgba(255,122,26,.5)",
    particles: {
      glyphs: ["🦇", "🎃", "👻", "✦"],
      colors: ["#ffb347"],
      motion: "rise",
      count: 14,
      size: [22, 48],
      opacity: 0.85,
      speed: 1.2,
    },
  },
  {
    id: "summer",
    name: "Summer",
    icon: "🏖",
    background:
      "radial-gradient(circle at 85% 12%, #fff7b0 0, #fff7b0 5%, rgba(255,220,100,.55) 6%, transparent 26%), linear-gradient(180deg, #38bdf8 0%, #14b8c4 55%, #f6d58e 100%)",
    text: "#ffffff",
    doneText: "Summer starts now!",
    font: "var(--font-pacifico), cursive",
    numFont: FREDOKA,
    numScale: 0.9,
    glow: "0 3px 22px rgba(0,70,100,.35)",
    particles: {
      glyphs: ["○", "◯", "◦"],
      colors: ["#ffffff"],
      motion: "rise",
      count: 22,
      size: [14, 44],
      opacity: 0.6,
    },
  },
  {
    id: "ocean",
    name: "Ocean",
    icon: "🌊",
    background:
      "radial-gradient(ellipse at 50% 0%, rgba(47,183,201,.8) 0%, transparent 60%), linear-gradient(180deg, #0e6f93 0%, #07405f 55%, #031c33 100%)",
    text: "#e6fbff",
    doneText: "Time to dive in.",
    particles: {
      glyphs: ["○", "◯", "●"],
      colors: ["#bff3ff", "#ffffff"],
      motion: "rise",
      count: 28,
      size: [10, 38],
      opacity: 0.5,
      speed: 1.2,
    },
  },
  {
    id: "sunset",
    name: "Sunset",
    icon: "🌅",
    background:
      "linear-gradient(180deg, #2b1055 0%, #7b2f8e 30%, #e0518a 60%, #ff9a4d 85%, #ffd27a 100%)",
    text: "#ffffff",
    doneText: "Golden hour is here.",
    glow: "0 4px 26px rgba(80,10,70,.35)",
    particles: {
      glyphs: ["✦", "✧"],
      colors: ["#ffffff", "#ffe4f2"],
      motion: "twinkle",
      count: 26,
      size: [8, 20],
      yRange: [0, 50],
    },
  },
  {
    id: "forest",
    name: "Forest",
    icon: "🌲",
    background:
      "radial-gradient(ellipse at 50% 0%, rgba(76,143,90,.7) 0%, transparent 60%), linear-gradient(180deg, #17402a 0%, #0d2a1d 60%, #07170f 100%)",
    text: "#e9f6e4",
    doneText: "Time to head out.",
    particles: {
      glyphs: ["●"],
      colors: ["#e8ff7a", "#fff7a8"],
      motion: "twinkle",
      count: 24,
      size: [5, 11],
      yRange: [15, 100],
    },
  },
  {
    id: "space",
    name: "Space",
    icon: "🚀",
    background:
      "radial-gradient(ellipse at 20% 20%, rgba(124,58,237,.55) 0%, transparent 50%), radial-gradient(ellipse at 85% 75%, rgba(14,165,233,.35) 0%, transparent 50%), linear-gradient(180deg, #05030f 0%, #0b0a24 100%)",
    text: "#eaeaff",
    doneText: "Liftoff!",
    font: ORBITRON,
    numScale: 0.72,
    glow: "0 0 30px rgba(140,120,255,.6)",
    particles: {
      glyphs: ["✦", "✧", "★", "·"],
      colors: ["#ffffff", "#c4b5fd", "#a5d8ff"],
      motion: "twinkle",
      count: 54,
      size: [8, 24],
    },
  },
  {
    id: "blossom",
    name: "Blossom",
    icon: "🌸",
    background: "linear-gradient(180deg, #fde2ea 0%, #fbd0dd 45%, #d9f0d3 100%)",
    text: "#4a2a36",
    doneText: "Spring has arrived.",
    particles: {
      glyphs: ["🌸", "✿", "❀"],
      colors: ["#f48fb1", "#f8bbd0", "#e57fa0"],
      motion: "fall",
      count: 26,
      size: [16, 36],
      opacity: 0.85,
      speed: 1.2,
    },
  },
  {
    id: "autumn",
    name: "Autumn",
    icon: "🍂",
    background: "linear-gradient(170deg, #f59e0b 0%, #c2410c 45%, #5b210e 100%)",
    text: "#fff4e0",
    doneText: "Fall is here.",
    glow: "0 4px 24px rgba(60,20,0,.35)",
    particles: {
      glyphs: ["🍂", "🍁", "🍃"],
      motion: "fall",
      count: 22,
      size: [20, 42],
      opacity: 0.9,
      speed: 1.2,
    },
  },
  {
    id: "baby",
    name: "Baby",
    icon: "🍼",
    background: "linear-gradient(160deg, #cfe9ff 0%, #f6dff0 55%, #fff1cf 100%)",
    text: "#3a4a6b",
    doneText: "Welcome, little one!",
    font: FREDOKA,
    numScale: 0.9,
    particles: {
      glyphs: ["★", "♡", "☁"],
      colors: ["#ffc2d6", "#b5d8ff", "#ffe29a"],
      motion: "rise",
      count: 16,
      size: [20, 46],
      opacity: 0.8,
      speed: 1.5,
    },
  },
  {
    id: "graduation",
    name: "Graduation",
    icon: "🎓",
    background:
      "radial-gradient(ellipse at 50% 0%, rgba(42,63,138,.9) 0%, transparent 60%), linear-gradient(180deg, #0d1b4a 0%, #08122f 100%)",
    text: "#fff6dc",
    doneText: "Congratulations, graduate!",
    font: PLAYFAIR,
    glow: "0 0 30px rgba(242,193,78,.35)",
    particles: {
      glyphs: ["🎓", "✦", "★", "■"],
      colors: ["#f2c14e", "#fff1b8", "#ffffff"],
      motion: "fall",
      count: 28,
      size: [12, 32],
      opacity: 0.9,
    },
  },
  {
    id: "neon",
    name: "Neon party",
    icon: "🪩",
    background:
      "radial-gradient(ellipse at 15% 85%, rgba(255,0,170,.5) 0%, transparent 50%), radial-gradient(ellipse at 85% 15%, rgba(0,229,255,.45) 0%, transparent 50%), #0a0614",
    text: "#ffffff",
    doneText: "Party time!",
    font: ORBITRON,
    numScale: 0.72,
    glow: "0 0 12px #ff3dcb, 0 0 42px rgba(255,61,203,.65)",
    particles: {
      glyphs: ["▲", "●", "■", "✦"],
      colors: ["#ff3dcb", "#00e5ff", "#ffe14a", "#9d6bff"],
      motion: "fall",
      count: 30,
      size: [10, 24],
      opacity: 0.85,
    },
  },
  {
    id: "calm",
    name: "Calm",
    icon: "🍃",
    background:
      "radial-gradient(circle at 30% 20%, #e8f1ea 0%, transparent 55%), linear-gradient(180deg, #cfdccf 0%, #a9c1b0 100%)",
    text: "#20362b",
    doneText: "Take a breath. It’s time.",
    particles: {
      glyphs: ["●"],
      colors: ["#ffffff", "#e6f0e8"],
      motion: "rise",
      count: 12,
      size: [30, 90],
      opacity: 0.22,
      speed: 2.2,
    },
  },
  {
    id: "diwali",
    name: "Diwali",
    icon: "🪔",
    background:
      "radial-gradient(ellipse at 50% 100%, rgba(255,150,30,.55) 0%, transparent 55%), linear-gradient(180deg, #2a0a4a 0%, #4a1060 55%, #8a2a1a 100%)",
    text: "#fff0c8",
    doneText: "Happy Diwali!",
    font: PLAYFAIR,
    glow: "0 0 30px rgba(255,170,50,.5)",
    particles: {
      glyphs: ["✦", "✧", "✺", "🪔"],
      colors: ["#ffd76a", "#ffb347", "#fff0c8"],
      motion: "twinkle",
      count: 38,
      size: [10, 28],
    },
  },
  {
    id: "eid",
    name: "Eid",
    icon: "🌙",
    background:
      "radial-gradient(ellipse at 85% 12%, rgba(255,226,140,.5) 0%, transparent 40%), linear-gradient(180deg, #05302a 0%, #0a4a3e 60%, #0b2f35 100%)",
    text: "#fff4d0",
    doneText: "Eid Mubarak!",
    font: CORMORANT,
    numScale: 0.95,
    glow: "0 0 28px rgba(255,214,120,.35)",
    particles: {
      glyphs: ["✦", "✧", "☪", "★"],
      colors: ["#ffd76a", "#fff0c0"],
      motion: "twinkle",
      count: 34,
      size: [10, 28],
      yRange: [0, 70],
    },
  },
];

export const DEFAULT_THEME = THEMES[0];

export function getTheme(id: string | undefined | null): Theme {
  return THEMES.find((t) => t.id === id) ?? DEFAULT_THEME;
}
