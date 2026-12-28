import { useEffect, useMemo, useRef, useState } from "react";
import { runAlgorithm, timeAlgorithm } from "../algorithms/index.ts";
import { graphFor, type AppState } from "../state/AppState.tsx";
import type { CityData } from "../data/cityData.ts";
import type { AlgorithmId } from "../types/algorithm.ts";
import { usePlayer } from "./usePlayer.ts";

/** Records a run for the chosen algorithm and drives its playback. */
export function useVisualizer(city: CityData, state: AppState) {
  const active = state.mode === "visualize" && !!state.from && !!state.to;
  const [algorithm, setAlgorithm] = useState<AlgorithmId>(state.visualize?.algorithm ?? state.algorithm);
  const [finished, setFinished] = useState(false);
  const demo = useRef(false);
  /** Algorithm waiting to auto-play once its run is loaded. */
  const autoplay = useRef<AlgorithmId | null>(null);

  // a new request (Watch, demo, Learn page)
  const req = state.visualize;
  useEffect(() => {
    if (!req) return;
    setAlgorithm(req.algorithm);
    setFinished(false);
    demo.current = req.demo;
    autoplay.current = req.autoplay ? req.algorithm : null;
  }, [req]);

  const graph = graphFor(city, state.travel);
  const run = useMemo(() => {
    if (!active) return null;
    return runAlgorithm(graph, { algorithm, start: state.from!.node, goal: state.to!.node, metric: state.metric, record: true });
  }, [active, graph, algorithm, state.from, state.to, state.metric]);
  /** Real run time without step recording (averaged over several runs). */
  const runMs = useMemo(
    () => (active ? timeAlgorithm(graph, { algorithm, start: state.from!.node, goal: state.to!.node, metric: state.metric }, 25) : 0),
    [active, graph, algorithm, state.from, state.to, state.metric],
  );

  const steps = run?.steps ?? [];
  const key = `${algorithm}|${state.from?.node}|${state.to?.node}|${state.metric}|${state.travel}`;
  const player = usePlayer(steps.length, key, () => {
    setFinished(true);
  });

  // default speed: the whole search takes about 12 seconds
  useEffect(() => {
    if (!steps.length) return;
    player.setSpeed(Math.max(20, Math.round(steps.length / 12)));
    setFinished(false);
    if (autoplay.current === algorithm) {
      autoplay.current = null;
      player.restart();
    }
    // only when a new run is loaded
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, steps.length, req?.nonce]);

  return { active, algorithm, setAlgorithm, run, runMs, graph, steps, player, finished, isDemo: demo.current };
}

export type Visualizer = ReturnType<typeof useVisualizer>;
