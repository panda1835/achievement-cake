export type CakeTheme = "vanilla" | "choco" | "matcha";
export type FrostingStyle = "smooth" | "swirl";
export type StickColor = "rose" | "sky" | "mint" | "lemon" | "lav";

export type Stick = {
  id: string;
  x: number;
  y: number;
  rot: number;
  color: StickColor;
  text: string;
  createdAt: number;
};

export type CakeState = {
  v: 1;
  cake: {
    theme: CakeTheme;
    frosting: FrostingStyle;
    sprinkles: boolean;
  };
  sticks: Stick[];
  ui?: {
    selectedId?: string | null;
    view?: "edit" | "share";
  };
};

export type SyncMode = "immediate" | "debounced";
