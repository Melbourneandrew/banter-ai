import { useEffect, useRef, useState } from 'react';
import type { Settings } from '../shared/conversation';

export function useConversation() {
  const [history, setHistory] = useState<readonly string[]>([]);
  const [busy, setBusy] = useState(false);
  const [showHint, setShowHint] = useState(true);
  const [error, setError] = useState('');
  const active = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      active.current?.abort();
      active.current = null;
    },
    [],
  );

  async function start(topic: string, settings: Settings, turns: number) {
    if (active.current || !topic.trim()) return;
    if (
      !Number.isInteger(turns) ||
      turns < 2 ||
      turns > 10 ||
      Object.values(settings).some((value) => !value.trim())
    ) {
      setError('Choose 2–10 messages and fill in each instruction in settings.');
      return;
    }

    const run = new AbortController();
    active.current = run;
    setBusy(true);
    setShowHint(false);
    setError('');
    setHistory([]);
    try {
      const { runConversation } = await import('./conversation');
      if (!run.signal.aborted) {
        await runConversation({ topic, settings, turns }, setHistory, setError, run.signal);
      }
    } catch {
      // An interrupted run is a normal Stop or unmount. Only report unexpected failures.
      if (!run.signal.aborted) setError('Unable to get a reply.');
    } finally {
      if (active.current === run) {
        active.current = null;
        setBusy(false);
      }
    }
  }

  return { history, busy, error, start, stop: () => active.current?.abort(), showHint };
}
