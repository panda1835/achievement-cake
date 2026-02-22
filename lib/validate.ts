import { createStick } from "./defaultState";
import { CakeState, CakeTheme, FrostingStyle, Stick, StickColor } from "./types";

const THEMES: CakeTheme[] = ["vanilla", "choco", "matcha"];
const FROSTINGS: FrostingStyle[] = ["smooth", "swirl"];
const COLORS: StickColor[] = ["rose", "sky", "mint", "lemon", "lav"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function asNumber(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function normalizeStick(input: unknown): Stick | null {
  if (!isRecord(input)) return null;

  const stick = createStick({
    id: typeof input.id === "string" && input.id.trim() ? input.id : undefined,
    x: clamp(asNumber(input.x, 0.5), 0, 1),
    y: clamp(asNumber(input.y, 0.5), 0, 1),
    rot: clamp(asNumber(input.rot, 0), -20, 20),
    color: COLORS.includes(input.color as StickColor)
      ? (input.color as StickColor)
      : "rose",
    text:
      typeof input.text === "string"
        ? input.text.slice(0, 60)
        : "Small win",
    createdAt: asNumber(input.createdAt, Date.now()),
  });

  return stick;
}

export function validateCakeState(input: unknown): CakeState | null {
  if (!isRecord(input)) return null;
  if (input.v !== 1) return null;
  if (!isRecord(input.cake) || !Array.isArray(input.sticks)) return null;

  const theme = THEMES.includes(input.cake.theme as CakeTheme)
    ? (input.cake.theme as CakeTheme)
    : "vanilla";
  const frosting = FROSTINGS.includes(input.cake.frosting as FrostingStyle)
    ? (input.cake.frosting as FrostingStyle)
    : "smooth";
  const sprinkles = Boolean(input.cake.sprinkles);

  const sticks = input.sticks
    .map(normalizeStick)
    .filter((value): value is Stick => value !== null)
    .slice(0, 30);

  return {
    v: 1,
    cake: {
      theme,
      frosting,
      sprinkles,
    },
    sticks,
    ui: {
      view: isRecord(input.ui) && input.ui.view === "share" ? "share" : "edit",
    },
  };
}
