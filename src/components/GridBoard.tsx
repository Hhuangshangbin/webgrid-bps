import { useMemo } from "react";
import { cn } from "@/lib/utils";

export type GridBoardProps = {
  size: number;
  disabled?: boolean;

  targetIndex: number | null;
  hintIndex: number | null;
  showHint?: boolean;
  hoveredIndex: number | null;
  lastWrongIndex?: number | null;

  onHover: (index: number | null) => void;
  onClickCell: (index: number) => void;
};

export default function GridBoard(props: GridBoardProps) {
  const totalCells = props.size * props.size;

  const gapPx = 1;

  const cellRadius = useMemo(() => {
    if (props.size <= 12) return "rounded-md";
    if (props.size <= 30) return "rounded-[4px]";
    return "rounded-[3px]";
  }, [props.size]);

  const cells = useMemo(() => {
    return Array.from({ length: totalCells }, (_, i) => i);
  }, [totalCells]);

  return (
    <div
      className={cn(
        "aspect-square w-full select-none",
        "rounded-2xl border border-white/10 bg-white/5 p-3 shadow-[0_10px_30px_rgba(0,0,0,0.35)]"
      )}
    >
      <div
        className="grid h-full w-full rounded-xl bg-white/15 p-1"
        style={{
          gridTemplateColumns: `repeat(${props.size}, minmax(0, 1fr))`,
          gap: `${gapPx}px`,
        }}
        onMouseLeave={() => props.onHover(null)}
        role="grid"
        aria-label={`${props.size} by ${props.size} grid`}
      >
        {cells.map((i) => {
          const isTarget = props.targetIndex === i;
          const isHint = !!props.showHint && props.hintIndex === i;
          const isHovered = props.hoveredIndex === i;
          const isWrong = props.lastWrongIndex === i;

          const isInteractive = !props.disabled;

          return (
            <button
              key={i}
              type="button"
              className={cn(
                "relative h-full w-full cursor-default",
                "bg-[#111827]",
                "transition-[background-color,box-shadow,border-color] duration-75",
                "focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/80",
                cellRadius,

                isInteractive && !isTarget && !isWrong && isHovered && "bg-zinc-400/40",
                isInteractive && !isTarget && !isWrong && !isHovered && "hover:bg-zinc-400/40",

                isTarget && "bg-blue-600 shadow-[0_0_0_1px_rgba(37,99,235,0.95)]",
                isWrong && "bg-red-600 shadow-[0_0_0_1px_rgba(220,38,38,0.95)]",
                !isTarget && !isWrong && isHint && "shadow-[0_0_0_2px_rgba(125,211,252,0.9)]"
              )}
              disabled={!isInteractive}
              onMouseEnter={() => props.onHover(i)}
              onFocus={() => props.onHover(i)}
              onClick={() => props.onClickCell(i)}
              role="gridcell"
              aria-label={`cell-${i}${isTarget ? "-target" : ""}${isHint ? "-hint" : ""}`}
            />
          );
        })}
      </div>
    </div>
  );
}

