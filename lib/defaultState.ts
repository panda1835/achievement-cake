import { CakeState, Stick } from "./types";

const STICK_COLORS = ["rose", "sky", "mint", "lemon", "lav"] as const;

function randomColor() {
  return STICK_COLORS[Math.floor(Math.random() * STICK_COLORS.length)];
}

export function createStick(partial?: Partial<Stick>): Stick {
  return {
    id: partial?.id ?? createId(),
    x: partial?.x ?? 0.5,
    y: partial?.y ?? 0.5,
    rot: partial?.rot ?? 0,
    color: partial?.color ?? randomColor(),
    text: (partial?.text ?? "Small win").slice(0, 60),
    createdAt: partial?.createdAt ?? Date.now(),
  };
}

export function defaultCakeState(): CakeState {
  return {
    v: 1,
    cake: {
      theme: "vanilla",
      frosting: "smooth",
      sprinkles: true,
    },
    sticks: [],
    ui: {
      view: "edit",
    },
  };
}

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `stick-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}
