import type { AlgoStep, FrontierEntry, StepKind } from "../types/algorithm.ts";

interface Live {
  visited: () => number;
  edges: () => number;
  frontierSize: () => number;
  /** First few frontier entries (heap top levels, queue front, stack top). */
  top: () => FrontierEntry[];
}

interface Event {
  kind: StepKind;
  line: number;
  node: string | null;
  from?: string;
  to?: string;
  improved?: boolean;
  value?: number;
  h?: number;
}

/**
 * Records one small event per operation. When recording is off every call is
 * a no-op, so normal route searches and timing runs stay fast.
 */
export class StepRecorder {
  readonly steps: AlgoStep[] = [];
  private readonly enabled: boolean;
  private readonly live: Live;

  constructor(enabled: boolean, live: Live) {
    this.enabled = enabled;
    this.live = live;
  }

  record(e: Event): void {
    if (!this.enabled) return;
    this.steps.push({
      ...e,
      visited: this.live.visited(),
      edges: this.live.edges(),
      frontierSize: this.live.frontierSize(),
      top: this.live.top(),
    });
  }
}

/** Heap entries shown in the visualizer: the top three levels of the tree. */
export const HEAP_PREVIEW = 7;

export const edgeKey = (from: string, to: string) => `${from}->${to}`;

export const now = (): number => (typeof performance !== "undefined" ? performance.now() : Date.now());
