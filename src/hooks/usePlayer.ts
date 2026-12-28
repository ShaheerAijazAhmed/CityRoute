import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Replays recorded algorithm steps. `speed` is steps per second and can be
 * very high (a real-city search has tens of thousands of steps), so playback
 * advances by elapsed time on every animation frame.
 */
export function usePlayer(total: number, resetKey: unknown, onFinish?: () => void) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(100);
  const finish = useRef(onFinish);
  finish.current = onFinish;
  const last = Math.max(0, total - 1);
  const indexRef = useRef(0);
  indexRef.current = index;

  // rewind only when a different run is loaded
  const loaded = useRef({ total, key: resetKey });
  useEffect(() => {
    if (loaded.current.total === total && loaded.current.key === resetKey) return;
    loaded.current = { total, key: resetKey };
    setIndex(0);
    setPlaying(false);
  }, [total, resetKey]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let prev = performance.now();
    let carry = 0;
    const tick = (t: number) => {
      carry += ((t - prev) / 1000) * speed;
      prev = t;
      const stepBy = Math.floor(carry);
      carry -= stepBy;
      if (stepBy > 0) {
        indexRef.current = Math.min(last, indexRef.current + stepBy);
        setIndex(indexRef.current);
      }
      if (indexRef.current >= last) {
        setPlaying(false);
        finish.current?.();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, last]);

  const play = useCallback(() => {
    if (indexRef.current >= last) {
      indexRef.current = 0;
      setIndex(0);
    }
    setPlaying(true);
  }, [last]);
  const pause = useCallback(() => setPlaying(false), []);
  const restart = useCallback(() => {
    indexRef.current = 0;
    setIndex(0);
    setPlaying(true);
  }, []);
  const seek = useCallback((i: number) => setIndex(Math.max(0, Math.min(i, last))), [last]);
  const step = useCallback((d: number) => {
    setPlaying(false);
    setIndex((i) => Math.max(0, Math.min(i + d, last)));
  }, [last]);

  return { index, playing, speed, setSpeed, atEnd: index >= last, play, pause, restart, seek, step, last };
}
