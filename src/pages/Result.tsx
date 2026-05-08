import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSessionStore } from "@/store/sessionStore";
import { computeBPS, computeNTPM } from "@/utils/metrics";

function formatNumber(n: number, digits: number) {
  if (!Number.isFinite(n)) return "0";
  return n.toFixed(digits);
}

function formatTimeMin(ms: number) {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${dd} ${hh}:${mm}`;
}

export default function Result() {
  const navigate = useNavigate();

  const status = useSessionStore((s) => s.status);
  const durationSec = useSessionStore((s) => s.durationSec);
  const startedAtMs = useSessionStore((s) => s.startedAtMs);
  const endedAtMs = useSessionStore((s) => s.endedAtMs);
  const correct = useSessionStore((s) => s.correct);
  const wrong = useSessionStore((s) => s.wrong);
  const gridSize = useSessionStore((s) => s.gridSize);
  const history = useSessionStore((s) => s.history);
  const reset = useSessionStore((s) => s.reset);
  const start = useSessionStore((s) => s.start);

  const elapsedSec = useMemo(() => {
    if (startedAtMs == null) return 0;
    if (endedAtMs == null) return durationSec;
    return Math.max(0, (endedAtMs - startedAtMs) / 1000);
  }, [durationSec, endedAtMs, startedAtMs]);

  const ntpm = useMemo(() => {
    return computeNTPM({ correct, wrong, elapsedSec });
  }, [correct, elapsedSec, wrong]);

  const bps = useMemo(() => computeBPS(ntpm, gridSize), [gridSize, ntpm]);

  const hasResult = status === "finished";

  return (
    <div className="min-h-screen bg-[#0b1020] text-zinc-100">
      <div className="mx-auto max-w-[820px] px-6 py-10">
        <div className="mb-6">
          <div className="text-sm text-zinc-300">本次结果</div>
          <h1 className="text-2xl font-semibold tracking-tight">NTPM 与 BPS</h1>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-[0_10px_30px_rgba(0,0,0,0.35)]">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <div className="text-xs text-zinc-300">BPS</div>
              <div className="mt-1 font-mono text-5xl font-semibold tracking-tight">
                {hasResult ? formatNumber(bps, 3) : "—"}
              </div>
              <div className="mt-2 text-xs text-zinc-300">BPS = (NTPM / 60) × log2(格子总数)</div>
            </div>

            <div>
              <div className="text-xs text-zinc-300">NTPM</div>
              <div className="mt-1 font-mono text-3xl font-semibold">{hasResult ? formatNumber(ntpm, 2) : "—"}</div>
              <div className="mt-2 text-xs text-zinc-300">NTPM = ((正确 - 错误) / 秒) × 60，且下限裁剪为 0</div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="text-xs text-zinc-300">网格</div>
              <div className="mt-1 font-mono text-lg font-semibold">{gridSize}×{gridSize}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="text-xs text-zinc-300">用时</div>
              <div className="mt-1 font-mono text-lg font-semibold">{hasResult ? formatNumber(elapsedSec, 1) : "—"}s</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="text-xs text-zinc-300">正确</div>
              <div className="mt-1 font-mono text-lg font-semibold">{correct}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="text-xs text-zinc-300">错误</div>
              <div className="mt-1 font-mono text-lg font-semibold">{wrong}</div>
            </div>
          </div>

          {!hasResult && (
            <div className="mt-6 rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-zinc-200">
              还没有可展示的结算结果。请回到练习页开始一局并等待计时结束。
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              className={cn(
                "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium",
                "border border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10"
              )}
              onClick={() => navigate("/")}
            >
              <ArrowLeft className="h-4 w-4" />
              返回练习
            </button>

            <button
              type="button"
              className={cn(
                "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium",
                "bg-blue-600 text-white hover:bg-blue-500 active:bg-blue-700"
              )}
              onClick={() => {
                reset();
                start(Date.now());
                navigate("/", { replace: true });
              }}
            >
              <RotateCcw className="h-4 w-4" />
              再来一局
            </button>
          </div>
        </div>

        {history.length > 0 && (
          <div className="mt-10">
            <h2 className="mb-4 text-lg font-medium tracking-tight">历史练习记录</h2>
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/5 shadow-[0_10px_30px_rgba(0,0,0,0.35)]">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-black/20 text-zinc-400">
                    <tr>
                      <th className="px-4 py-3 font-medium">序号</th>
                      <th className="px-4 py-3 font-medium">时间</th>
                      <th className="px-4 py-3 font-medium">网格</th>
                      <th className="px-4 py-3 font-medium">正确 / 错误</th>
                      <th className="px-4 py-3 font-medium">NTPM</th>
                      <th className="px-4 py-3 font-medium">BPS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {history.map((item) => (
                      <tr key={item.id} className="transition-colors hover:bg-white/[0.02]">
                        <td className="px-4 py-3 font-mono">#{item.seq}</td>
                        <td className="px-4 py-3 text-zinc-300">{formatTimeMin(item.startedAtMs)}</td>
                        <td className="px-4 py-3 font-mono">{item.gridSize}×{item.gridSize}</td>
                        <td className="px-4 py-3 font-mono">
                          <span className="text-emerald-400">{item.correct}</span>
                          <span className="mx-1 text-zinc-500">/</span>
                          <span className="text-red-400">{item.wrong}</span>
                        </td>
                        <td className="px-4 py-3 font-mono text-zinc-200">{formatNumber(item.ntpm, 2)}</td>
                        <td className="px-4 py-3 font-mono font-semibold text-white">{formatNumber(item.bps, 3)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

