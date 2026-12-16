/**
 * Undo/redo history hook with automatic batching for rapid slider/picker edits.
 */

import { useCallback, useRef, useState } from 'react';

interface HistoryBucket<T> {
  past: T[];
  present: T;
  future: T[];
}

const MAX_HISTORY = 60;
const BATCH_WINDOW_MS = 450;

export function useHistoryState<T>(initialValue: T | (() => T)) {
  const [bucket, setBucket] = useState<HistoryBucket<T>>(() => ({
    past: [],
    present: typeof initialValue === 'function' ? (initialValue as () => T)() : initialValue,
    future: [],
  }));
  const lastEditRef = useRef<{ time: number; key: string | null }>({ time: 0, key: null });

  const set = useCallback((updater: T | ((prev: T) => T), batchKey?: string) => {
    const now = Date.now();
    const shouldBatch =
      Boolean(batchKey) &&
      lastEditRef.current.key === batchKey &&
      now - lastEditRef.current.time < BATCH_WINDOW_MS;
    lastEditRef.current = { time: now, key: batchKey ?? null };

    setBucket((prev) => {
      const next = typeof updater === 'function' ? (updater as (p: T) => T)(prev.present) : updater;
      if (Object.is(next, prev.present)) return prev;
      if (shouldBatch) {
        return { ...prev, present: next, future: [] };
      }
      const past = prev.past.length >= MAX_HISTORY ? prev.past.slice(1) : prev.past;
      return { past: [...past, prev.present], present: next, future: [] };
    });
  }, []);

  const undo = useCallback(() => {
    lastEditRef.current = { time: 0, key: null };
    setBucket((prev) => {
      if (prev.past.length === 0) return prev;
      const previous = prev.past[prev.past.length - 1];
      return {
        past: prev.past.slice(0, -1),
        present: previous,
        future: [prev.present, ...prev.future],
      };
    });
  }, []);

  const redo = useCallback(() => {
    lastEditRef.current = { time: 0, key: null };
    setBucket((prev) => {
      if (prev.future.length === 0) return prev;
      const next = prev.future[0];
      return {
        past: [...prev.past, prev.present],
        present: next,
        future: prev.future.slice(1),
      };
    });
  }, []);

  const replace = useCallback((value: T) => {
    lastEditRef.current = { time: 0, key: null };
    setBucket({ past: [], present: value, future: [] });
  }, []);

  return {
    value: bucket.present,
    set,
    undo,
    redo,
    replace,
    canUndo: bucket.past.length > 0,
    canRedo: bucket.future.length > 0,
  };
}
