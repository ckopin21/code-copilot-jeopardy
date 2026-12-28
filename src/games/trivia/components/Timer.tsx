import { useEffect, useState } from 'react';
import type { TimerState } from '../types';

interface TimerProps { timer: TimerState; serverNow?: number }
interface TimerAnchor { key: string; remainingMs: number; localAt: number; running: boolean }

function clampedRemaining(durationMs: number | null, remainingMs: number | null): number {
  if (!durationMs) return 0;
  return Math.max(0, Math.min(durationMs, remainingMs ?? durationMs));
}

export function Timer({ timer, serverNow }: TimerProps) {
  const { running, durationMs, endsAt, remainingMs } = timer;
  // Re-anchor synchronously when timer inputs change so a transition from null/0
  // never renders a stale 0 frame before useEffect runs (2026-12-28; rollback:
  // revert to anchoring only inside useEffect).
  const key = `${running}|${durationMs ?? ''}|${endsAt ?? ''}|${remainingMs ?? ''}|${serverNow ?? ''}`;
  const [anchor, setAnchor] = useState<TimerAnchor>(() => ({
    key,
    remainingMs: clampedRemaining(durationMs, remainingMs),
    localAt: performance.now(),
    running
  }));
  const [, forceTick] = useState(0);
  const currentAnchor = anchor.key === key
    ? anchor
    : { key, remainingMs: clampedRemaining(durationMs, remainingMs), localAt: performance.now(), running };

  useEffect(() => {
    setAnchor({ key, remainingMs: clampedRemaining(durationMs, remainingMs), localAt: performance.now(), running });
    if (!running) return;
    const id = window.setInterval(() => forceTick((value) => value + 1), 100);
    return () => window.clearInterval(id);
  }, [key, running, remainingMs, durationMs]);

  if (!durationMs) return null;
  const elapsed = currentAnchor.running ? performance.now() - currentAnchor.localAt : 0;
  const remaining = Math.max(0, Math.min(durationMs, currentAnchor.remainingMs - elapsed));
  const ratio = Math.max(0, Math.min(1, remaining / durationMs));
  const seconds = Math.min(Math.ceil(durationMs / 1000), Math.ceil(remaining / 1000));
  return <div className={`timer ${ratio < .25 ? 'urgent' : ''}`} aria-live="polite"><span>{seconds}</span><div className="timer-track"><div className="timer-fill" style={{ transform: `scaleX(${ratio})` }} /></div></div>;
}
