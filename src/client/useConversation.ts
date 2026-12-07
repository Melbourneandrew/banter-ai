import { useEffect, useRef, useReducer } from 'react';
import type { Settings } from '../shared/conversation';
import { conversationReducer, initialConversation } from './conversationState';

export function useConversation() {
  const [state, dispatch] = useReducer(conversationReducer, initialConversation);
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
      dispatch({
        type: 'failed',
        message: 'Choose 2–10 messages and fill in each instruction in settings.',
      });
      return;
    }

    const run = new AbortController();
    active.current = run;
    dispatch({ type: 'started' });
    try {
      const { runConversation } = await import('./conversation');
      if (!run.signal.aborted) {
        await runConversation(
          { topic, settings, turns },
          (text) => dispatch({ type: 'reply', turn: { id: crypto.randomUUID(), text } }),
          (message) => dispatch({ type: 'failed', message }),
          run.signal,
        );
      }
    } catch {
      // An interrupted run is a normal Stop or unmount. Only report unexpected failures.
      if (!run.signal.aborted) dispatch({ type: 'failed', message: 'Unable to get a reply.' });
    } finally {
      if (active.current === run) {
        active.current = null;
        dispatch({ type: 'finished' });
      }
    }
  }

  return {
    history: state.history,
    busy: state.phase === 'running',
    error: state.error,
    start,
    stop: () => active.current?.abort(),
    showHint: state.phase === 'initial',
  };
}
