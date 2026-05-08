import { create } from "zustand";
import { persist } from "zustand/middleware";
import { computeNTPM, computeBPS } from "@/utils/metrics";

export type GridSize = 12 | 30 | 40;
export type SessionStatus = "idle" | "running" | "finished";

export type SessionHistoryItem = {
  id: string;
  seq: number;
  gridSize: number;
  durationSec: number;
  correct: number;
  wrong: number;
  ntpm: number;
  bps: number;
  startedAtMs: number;
};

function randomInt(maxExclusive: number) {
  return Math.floor(Math.random() * maxExclusive);
}

function pickCellIndex(totalCells: number, exclude: Set<number>) {
  if (totalCells <= 0) return 0;
  if (exclude.size >= totalCells) return 0;

  let i = randomInt(totalCells);
  while (exclude.has(i)) i = randomInt(totalCells);
  return i;
}

export type SessionSnapshot = {
  gridSize: GridSize;
  durationSec: number;
  status: SessionStatus;

  hintEnabled: boolean;

  startedAtMs: number | null;
  endedAtMs: number | null;
  endAtMs: number | null;

  correct: number;
  wrong: number;

  targetIndex: number | null;
  nextIndex: number | null;
  lastWrongIndex: number | null;

  history: SessionHistoryItem[];
};

type SessionActions = {
  setGridSize: (size: GridSize) => void;
  setHintEnabled: (enabled: boolean) => void;
  start: (nowMs: number) => void;
  stop: () => void;
  finish: (nowMs: number) => void;
  reset: () => void;
  registerClick: (cellIndex: number) => void;
};

type SessionState = SessionSnapshot & SessionActions;

const defaultDurationSec = 70;

const initialSnapshot: SessionSnapshot = {
  gridSize: 12,
  durationSec: defaultDurationSec,
  status: "idle",

  hintEnabled: true,
  startedAtMs: null,
  endedAtMs: null,
  endAtMs: null,
  correct: 0,
  wrong: 0,
  targetIndex: null,
  nextIndex: null,
  lastWrongIndex: null,
  history: [],
};

export const useSessionStore = create<SessionState>()(
  persist(
    (set, get) => ({
      ...initialSnapshot,

  setGridSize: (size) => {
    const { status } = get();
    if (status === "running") return;
    set({ gridSize: size });
  },

  setHintEnabled: (enabled) => set({ hintEnabled: enabled }),

  start: (nowMs) => {
    const { gridSize, durationSec } = get();
    const total = gridSize * gridSize;
    const target = pickCellIndex(total, new Set());
    const next = pickCellIndex(total, new Set([target]));

    set({
      status: "running",
      startedAtMs: nowMs,
      endedAtMs: null,
      endAtMs: nowMs + durationSec * 1000,
      correct: 0,
      wrong: 0,
      targetIndex: target,
      nextIndex: next,
      lastWrongIndex: null,
    });
  },

  stop: () => {
    const { gridSize, durationSec, history, hintEnabled } = get();
    set({ ...initialSnapshot, gridSize, durationSec, history, hintEnabled });
  },

  finish: (nowMs) => {
    const { status, history, correct, wrong, startedAtMs, durationSec, gridSize } = get();
    if (status !== "running") return;

    const elapsedSec = startedAtMs ? Math.max(0, (nowMs - startedAtMs) / 1000) : durationSec;
    const ntpm = computeNTPM({ correct, wrong, elapsedSec });
    const bps = computeBPS(ntpm, gridSize);

    const newItem: SessionHistoryItem = {
      id: Math.random().toString(36).slice(2),
      seq: history.length + 1,
      gridSize,
      durationSec,
      correct,
      wrong,
      ntpm,
      bps,
      startedAtMs: startedAtMs ?? nowMs,
    };

    set({ 
      status: "finished", 
      endedAtMs: nowMs, 
      endAtMs: null,
      lastWrongIndex: null,
      history: [newItem, ...history]
    });
  },

  reset: () => set({ ...initialSnapshot, gridSize: get().gridSize, history: get().history, hintEnabled: get().hintEnabled }),

  registerClick: (cellIndex) => {
    const { status, gridSize, targetIndex, nextIndex, correct, wrong } = get();
    if (status !== "running" || targetIndex == null || nextIndex == null) return;

    const total = gridSize * gridSize;

    if (cellIndex === targetIndex) {
      const newTarget = nextIndex;
      const newNext = pickCellIndex(total, new Set([newTarget]));
      set({
          correct: correct + 1,
          targetIndex: newTarget,
          nextIndex: newNext,
          lastWrongIndex: null,
        });
        return;
      }

      set({ wrong: wrong + 1, lastWrongIndex: cellIndex });
      setTimeout(() => {
        if (get().lastWrongIndex === cellIndex) {
          set({ lastWrongIndex: null });
        }
      }, 120);
    },
  }),
  {
    name: "webgrid-session-storage",
    partialize: (state) => ({ history: state.history, hintEnabled: state.hintEnabled }),
  }
)
);

