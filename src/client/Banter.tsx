import { useRef, useState, type FormEvent } from 'react';
import { defaults } from '../shared/conversation';
import { useConversation } from './useConversation';
import { Transcript } from './components/Transcript';
import SettingsIcon from './components/SettingsIcon';
import SettingsModal from './components/SettingsModal';
export function Banter() {
  const [topic, setTopic] = useState('');
  const [settings, setSettings] = useState(defaults);
  const [turns, setTurns] = useState('6');
  const [names, setNames] = useState(['Eve', 'Walle']);
  const modal = useRef<HTMLDialogElement>(null);
  const { history, busy, error, start, stop, showHint } = useConversation();
  function submit(e: FormEvent) {
    e.preventDefault();
    void start(topic, settings, Number(turns));
  }
  return (
    <main className="max-w-[1200px] min-w-[800px] m-auto pb-10">
      <form onSubmit={submit} className="flex items-center justify-center p-5 space-x-2">
        <input
          id="topic"
          type="text"
          aria-label="Conversation topic"
          placeholder="Get the conversation started..."
          className="input input-bordered w-full max-w-xs"
          required
          maxLength={240}
          disabled={busy}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
        />
        {busy ? (
          <button
            type="button"
            className="btn btn-outline"
            onClick={(event) => {
              // Stopping can render the submit button before this click's default action.
              event.preventDefault();
              stop();
            }}
          >
            Stop
          </button>
        ) : (
          <button type="submit" className="btn btn-outline">
            Start
          </button>
        )}
        <div className="relative">
          <button
            type="button"
            className="btn btn-outline"
            aria-label="Conversation settings"
            onClick={() => modal.current?.showModal()}
          >
            <SettingsIcon />
          </button>
          {showHint && (
            <span className="absolute left-full top-1/2 transform -translate-y-1/2 ml-2 whitespace-nowrap">
              ⬅️ Customize the conversation settings!
            </span>
          )}
        </div>
      </form>
      <SettingsModal
        {...{ modal, settings, setSettings, turns, setTurns, names, setNames, busy }}
      />
      <Transcript history={history} names={names} error={error} />
    </main>
  );
}
