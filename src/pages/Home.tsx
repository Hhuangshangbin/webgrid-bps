import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Flag, Play, Square } from "lucide-react";
import GridBoard from "@/components/GridBoard";
import { cn } from "@/lib/utils";
import { useSessionStore, type GridSize } from "@/store/sessionStore";
import { computeBPS, computeNTPM } from "@/utils/metrics";

const gridOptions: GridSize[] = [12, 30, 40];

function formatTime(sec: number) {
  const s = Math.max(0, sec);
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${mm}:${String(ss).padStart(2, "0")}`;
}

export default function Home() {
  const navigate = useNavigate();

  const gridSize = useSessionStore((s) => s.gridSize);
  const durationSec = useSessionStore((s) => s.durationSec);
  const status = useSessionStore((s) => s.status);
  const hintEnabled = useSessionStore((s) => s.hintEnabled);
  const endAtMs = useSessionStore((s) => s.endAtMs);
  const startedAtMs = useSessionStore((s) => s.startedAtMs);
  const correct = useSessionStore((s) => s.correct);
  const wrong = useSessionStore((s) => s.wrong);
  const targetIndex = useSessionStore((s) => s.targetIndex);
  const nextIndex = useSessionStore((s) => s.nextIndex);
  const lastWrongIndex = useSessionStore((s) => s.lastWrongIndex);
  const setGridSize = useSessionStore((s) => s.setGridSize);
  const setHintEnabled = useSessionStore((s) => s.setHintEnabled);
  const start = useSessionStore((s) => s.start);
  const stop = useSessionStore((s) => s.stop);
  const reset = useSessionStore((s) => s.reset);
  const finish = useSessionStore((s) => s.finish);
  const registerClick = useSessionStore((s) => s.registerClick);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const isRunning = status === "running";
  const showHint = isRunning && hintEnabled && hoveredIndex != null && hoveredIndex === targetIndex;

  const remainingSec = useMemo(() => {
    if (!isRunning || endAtMs == null) return durationSec;
    return Math.max(0, Math.ceil((endAtMs - nowMs) / 1000));
  }, [durationSec, endAtMs, isRunning, nowMs]);

  const elapsedSec = useMemo(() => {
    if (!isRunning) return 0;
    if (startedAtMs == null) return 0;
    return Math.max(0, (nowMs - startedAtMs) / 1000);
  }, [isRunning, nowMs, startedAtMs]);

  const ntpm = useMemo(() => {
    if (!isRunning) return 0;
    return computeNTPM({ correct, wrong, elapsedSec });
  }, [correct, elapsedSec, isRunning, wrong]);

  const bps = useMemo(() => {
    if (!isRunning) return 0;
    return computeBPS(ntpm, gridSize);
  }, [gridSize, isRunning, ntpm]);

  useEffect(() => {
    if (!isRunning) return;
    const t = setInterval(() => setNowMs(Date.now()), 100);
    return () => clearInterval(t);
  }, [isRunning]);

  useEffect(() => {
    if (!isRunning) return;
    if (endAtMs == null) return;
    if (nowMs < endAtMs) return;
    finish(Date.now());
    navigate("/result", { replace: true });
  }, [endAtMs, finish, isRunning, navigate, nowMs]);

  const handlePrimary = () => {
    if (isRunning) {
      stop();
      setHoveredIndex(null);
      return;
    }
    reset();
    start(Date.now());
    setHoveredIndex(null);
  };

  const title = useMemo(() => {
    if (!isRunning) return "网格练习";
    return "练习进行中";
  }, [isRunning]);

  const disableGrid = !isRunning;

  return (
    <div className="min-h-screen bg-[#0b1020] text-zinc-100">
      <div className="mx-auto max-w-[1400px] px-6 py-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm text-zinc-300">Grid Click Timer</div>
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow-[0_10px_30px_rgba(0,0,0,0.25)]">
              <div className="mb-3 text-sm font-medium">网格尺寸</div>
              <div className="inline-flex w-full rounded-xl bg-black/30 p-1">
                {gridOptions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={cn(
                      "flex-1 rounded-lg px-3 py-2 text-sm transition-colors",
                      s === gridSize ? "bg-white/10 text-white" : "text-zinc-300 hover:bg-white/5",
                      isRunning && "cursor-not-allowed opacity-60 hover:bg-transparent"
                    )}
                    onClick={() => setGridSize(s)}
                    disabled={isRunning}
                  >
                    {s}×{s}
                  </button>
                ))}
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  className={cn(
                    "inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium",
                    "bg-blue-600 text-white hover:bg-blue-500 active:bg-blue-700",
                    "disabled:cursor-not-allowed disabled:opacity-60"
                  )}
                  onClick={handlePrimary}
                >
                  {isRunning ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {isRunning ? "停止" : "开始"}
                </button>

                <button
                  type="button"
                  className={cn(
                    "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium",
                    "border border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10",
                    "disabled:cursor-not-allowed disabled:opacity-60"
                  )}
                  onClick={() => navigate("/result")}
                >
                  <Flag className="h-4 w-4" />
                  结果
                </button>
              </div>

              <div className="mt-4">
                <div className="mb-2 text-sm font-medium">是否开启下一步提示</div>
                <div className="inline-flex w-full rounded-xl bg-black/30 p-1">
                  <button
                    type="button"
                    className={cn(
                      "flex-1 rounded-lg px-3 py-2 text-sm transition-colors",
                      hintEnabled ? "bg-white/10 text-white" : "text-zinc-300 hover:bg-white/5",
                      isRunning && "opacity-80"
                    )}
                    onClick={() => setHintEnabled(true)}
                  >
                    开启
                  </button>
                  <button
                    type="button"
                    className={cn(
                      "flex-1 rounded-lg px-3 py-2 text-sm transition-colors",
                      !hintEnabled ? "bg-white/10 text-white" : "text-zinc-300 hover:bg-white/5",
                      isRunning && "opacity-80"
                    )}
                    onClick={() => setHintEnabled(false)}
                  >
                    关闭
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-xs text-zinc-300">正确</div>
                <div className="mt-1 font-mono text-3xl font-semibold">{correct}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-xs text-zinc-300">错误</div>
                <div className="mt-1 font-mono text-3xl font-semibold">{wrong}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-lg font-semibold text-zinc-100">NTPM</div>
                <div className="mt-1 font-mono text-3xl font-semibold">{isRunning ? ntpm.toFixed(2) : "—"}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-lg font-semibold text-zinc-100">BPS</div>
                <div className="mt-1 font-mono text-3xl font-semibold">{isRunning ? bps.toFixed(3) : "—"}</div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-4">
              <div className="text-sm text-zinc-300">剩余时间</div>
              <div className="text-right">
                <div className="font-mono text-3xl font-semibold">{formatTime(remainingSec)}</div>
                <div className="mt-1 text-[10px] text-zinc-400/80">Powered by xb</div>
              </div>
            </div>

          </div>

          <div>
            <GridBoard
              size={gridSize}
              disabled={disableGrid}
              targetIndex={targetIndex}
              hintIndex={nextIndex}
              showHint={showHint}
              hoveredIndex={hoveredIndex}
              lastWrongIndex={lastWrongIndex}
              onHover={(idx) => setHoveredIndex(idx)}
              onClickCell={(idx) => {
                if (!isRunning) return;
                registerClick(idx);
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
