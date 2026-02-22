import { Stick as StickModel, CakeTheme } from "@/lib/types";
import { Stick } from "./Stick";

type CakeCanvasProps = {
  sticks: StickModel[];
  selectedId: string | null;
  theme: CakeTheme;
  frosting: "smooth" | "swirl";
  sprinkles: boolean;
  onSelect: (id: string | null) => void;
  onMoveStick: (id: string, x: number, y: number) => void;
  onDragStart: (id: string) => void;
  onDragEnd: (id: string, x: number, y: number) => void;
};

const LAYER = {
  x: 285,
  y: 110,
  width: 430,
  height: 270,
};

const themes = {
  vanilla: { tint: "#f9e8cc", plate: "#eee9df" },
  choco: { tint: "#cba07f", plate: "#e0d8cf" },
  matcha: { tint: "#c6d8b8", plate: "#dce1da" },
};

export function CakeCanvas({
  sticks,
  selectedId,
  theme,
  frosting,
  sprinkles,
  onSelect,
  onMoveStick,
  onDragStart,
  onDragEnd,
}: CakeCanvasProps) {
  return (
    <div className="cake-canvas-wrap" onPointerDown={() => onSelect(null)}>
      <svg
        viewBox="0 0 1000 700"
        className="cake-canvas"
        aria-label="Cake canvas"
      >
        <ellipse
          cx={500}
          cy={654}
          rx={338}
          ry={42}
          fill={themes[theme].plate}
          opacity={0.54}
        />
        <ellipse
          cx={500}
          cy={658}
          rx={360}
          ry={33}
          fill="#f8f5ee"
          opacity={0.65}
        />
        <image
          href="/cake.svg"
          x={120}
          y={210}
          width={760}
          height={520}
          preserveAspectRatio="xMidYMid slice"
        />
        <rect
          x={120}
          y={210}
          width={760}
          height={520}
          fill={themes[theme].tint}
          opacity={0.08}
        />

        {frosting === "swirl" ? (
          <path
            d="M258,204 C305,170 350,238 396,204 C440,170 485,237 530,204 C575,169 620,239 666,205 C698,181 727,202 740,213"
            fill="none"
            stroke="rgba(255,255,255,0.55)"
            strokeWidth={5}
            strokeLinecap="round"
          />
        ) : null}

        {sprinkles
          ? Array.from({ length: 22 }).map((_, index) => {
              const x = 256 + ((index * 39) % 488);
              const y = 178 + ((index * 29) % 45);
              return (
                <circle
                  key={`sprinkle-${index}`}
                  cx={x}
                  cy={y}
                  r={2.1}
                  fill={
                    index % 3 === 0
                      ? "#dca9a8"
                      : index % 3 === 1
                        ? "#f3d4a1"
                        : "#aac9de"
                  }
                />
              );
            })
          : null}

        <g>
          {sticks.map((stick) => {
            const x = LAYER.x + stick.x * LAYER.width;
            const y = LAYER.y + stick.y * LAYER.height;

            return (
              <DraggableStick
                key={stick.id}
                stick={stick}
                selected={selectedId === stick.id}
                x={x}
                y={y}
                onSelect={onSelect}
                onMove={onMoveStick}
                onDragStart={onDragStart}
                onDragEnd={onDragEnd}
              />
            );
          })}
        </g>
      </svg>

      <p className="hint">Drag sticks onto the cake. Share the link.</p>
    </div>
  );
}

type DraggableStickProps = {
  stick: StickModel;
  x: number;
  y: number;
  selected: boolean;
  onSelect: (id: string | null) => void;
  onMove: (id: string, x: number, y: number) => void;
  onDragStart: (id: string) => void;
  onDragEnd: (id: string, x: number, y: number) => void;
};

function DraggableStick({
  stick,
  x,
  y,
  selected,
  onSelect,
  onMove,
  onDragStart,
  onDragEnd,
}: DraggableStickProps) {
  const onPointerDown = (event: React.PointerEvent<SVGGElement>) => {
    event.stopPropagation();
    const target = event.currentTarget;
    target.setPointerCapture(event.pointerId);

    const startX = event.clientX;
    const startY = event.clientY;
    const originalX = stick.x;
    const originalY = stick.y;
    let latestX = originalX;
    let latestY = originalY;

    onSelect(stick.id);
    onDragStart(stick.id);

    const handleMove = (moveEvent: PointerEvent) => {
      const dx = (moveEvent.clientX - startX) / LAYER.width;
      const dy = (moveEvent.clientY - startY) / LAYER.height;
      const nextX = Math.min(1, Math.max(0, originalX + dx));
      const nextY = Math.min(1, Math.max(0, originalY + dy));
      latestX = nextX;
      latestY = nextY;
      onMove(stick.id, nextX, nextY);
    };

    const handleUp = () => {
      target.releasePointerCapture(event.pointerId);
      target.removeEventListener("pointermove", handleMove);
      target.removeEventListener("pointerup", handleUp);
      target.removeEventListener("pointercancel", handleUp);
      onDragEnd(stick.id, latestX, latestY);
    };

    target.addEventListener("pointermove", handleMove);
    target.addEventListener("pointerup", handleUp);
    target.addEventListener("pointercancel", handleUp);
  };

  return (
    <Stick
      stick={stick}
      selected={selected}
      x={x}
      y={y}
      onPointerDown={onPointerDown}
      onSelect={() => onSelect(stick.id)}
    />
  );
}
