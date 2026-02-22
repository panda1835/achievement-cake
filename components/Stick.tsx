import { memo } from "react";
import { Stick as StickType } from "@/lib/types";

type StickProps = {
  stick: StickType;
  selected: boolean;
  x: number;
  y: number;
  onPointerDown: (event: React.PointerEvent<SVGGElement>) => void;
  onSelect: () => void;
};

const flagColors: Record<StickType["color"], string> = {
  rose: "#f0aab8",
  sky: "#edb6c2",
  mint: "#f4bcc9",
  lemon: "#ebb0bf",
  lav: "#f2bfd1",
};

function wrapStickText(text: string) {
  const source = text.trim().replace(/\s+/g, " ");
  if (!source) return [""];

  const maxCharsPerLine = 13;
  const maxLines = 4;
  const words = source.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const pieces: string[] = [];
    if (word.length <= maxCharsPerLine) {
      pieces.push(word);
    } else {
      for (let index = 0; index < word.length; index += maxCharsPerLine) {
        pieces.push(word.slice(index, index + maxCharsPerLine));
      }
    }

    for (const piece of pieces) {
      const candidate = current ? `${current} ${piece}` : piece;
      if (candidate.length <= maxCharsPerLine) {
        current = candidate;
        continue;
      }
      if (current) {
        lines.push(current);
      }
      current = piece;
      if (lines.length >= maxLines) break;
    }
    if (lines.length >= maxLines) break;
  }

  if (lines.length < maxLines && current) {
    lines.push(current);
  }

  if (lines.length > maxLines) {
    lines.length = maxLines;
  }

  if (lines.length === maxLines) {
    const last = lines[maxLines - 1];
    if (last.length >= maxCharsPerLine) {
      lines[maxLines - 1] = `${last.slice(0, maxCharsPerLine - 1)}...`;
    } else if (source.length > lines.join(" ").length) {
      lines[maxLines - 1] = `${last}...`;
    }
  }

  return lines;
}

function StickInner({ stick, selected, x, y, onPointerDown, onSelect }: StickProps) {
  const heartFill = flagColors[stick.color];
  const outline = selected ? "#2d4850" : "#d8899f";
  const lines = wrapStickText(stick.text);
  const lineHeight = 12.5;
  const startY = -56 - ((lines.length - 1) * lineHeight) / 2;
  const clipId = `heart-clip-${stick.id}`;

  return (
    <g
      transform={`translate(${x} ${y}) rotate(${stick.rot})`}
      className={`stick ${selected ? "selected" : ""}`}
      onPointerDown={onPointerDown}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      aria-label={stick.text || "achievement stick"}
    >
      <rect x={-2.5} y={0} width={5} height={188} rx={2.5} fill="#bf9465" />
      <rect x={-1.2} y={6} width={2.3} height={175} rx={1.15} fill="#d6b183" opacity={0.55} />
      <path
        d="M0,-98 C-23,-129 -74,-118 -74,-72 C-74,-34 -42,-10 0,18 C42,-10 74,-34 74,-72 C74,-118 23,-129 0,-98 Z"
        fill={heartFill}
        stroke={outline}
        strokeWidth={selected ? 4 : 2}
      />
      <defs>
        <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
          <path d="M0,-98 C-23,-129 -74,-118 -74,-72 C-74,-34 -42,-10 0,18 C42,-10 74,-34 74,-72 C74,-118 23,-129 0,-98 Z" />
        </clipPath>
      </defs>
      <text
        x={0}
        y={startY}
        textAnchor="middle"
        fontSize={11.5}
        fill="#3d1f2e"
        fontWeight={700}
        clipPath={`url(#${clipId})`}
        style={{ paintOrder: "stroke", stroke: "rgba(255,255,255,0.25)", strokeWidth: 0.7 }}
      >
        {lines.map((line, index) => (
          <tspan key={`${stick.id}-${index}`} x={0} dy={index === 0 ? 0 : lineHeight}>
            {line}
          </tspan>
        ))}
      </text>
      <circle cx={0} cy={188} r={5} fill="#9a754e" />
    </g>
  );
}

export const Stick = memo(StickInner);
