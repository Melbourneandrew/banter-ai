import type { RefObject } from 'react';
import { MODEL, type Settings } from '../../shared/conversation';

const promptFields = [
  ['first', 'Conversation starter system message'],
  ['prefix', 'Conversation starter user message prefix'],
  ['middle', 'Conversation Holding System Message'],
  ['last', 'Conversation Ending System Message'],
  ['eve', 'Left Side Personality Details'],
  ['walle', 'Right Side Personality Details'],
] as const satisfies readonly (readonly [keyof Settings | 'prefix', string])[];

interface Props {
  modal: RefObject<HTMLDialogElement | null>;
  turns: string;
  setTurns: (value: string) => void;
  names: string[];
  setNames: (value: string[]) => void;
  settings: Settings;
  setSettings: (value: Settings) => void;
  busy: boolean;
}
export default function SettingsModal({
  modal,
  turns,
  setTurns,
  names,
  setNames,
  settings,
  setSettings,
  busy,
}: Props) {
  const input = 'input input-bordered w-full max-w-xs';
  return (
    <dialog ref={modal} id="settings_modal" className="modal" aria-labelledby="settings-title">
      <div className="modal-box flex flex-col w-11/12 max-w-6xl">
        <h3 id="settings-title" className="font-bold text-xl mb-3">
          Settings! <span className="font-normal text-lg">(Click out to save)</span>
        </h3>
        <div className="mb-2">
          <label htmlFor="provider" className="font-bold block">
            AI provider
          </label>
          <input className={input} id="provider" value="Cloudflare Workers AI" readOnly />
        </div>
        <div className="mb-2">
          <label htmlFor="turns" className="font-bold block">
            Number of messages
          </label>
          <input
            className={input}
            id="turns"
            type="number"
            min="2"
            max="10"
            disabled={busy}
            value={turns}
            onChange={(e) => setTurns(e.target.value)}
          />
        </div>
        <div className="mb-2">
          <label htmlFor="model" className="font-bold block">
            Model
          </label>
          <input className={input} id="model" value={MODEL} readOnly />
        </div>
        {['Left Side Name', 'Right Side Name'].map((label, i) => (
          <label key={label} className="mb-2">
            <span className="font-bold block">{label}</span>
            <input
              className={input}
              disabled={busy}
              maxLength={40}
              value={names[i]}
              onChange={(e) => setNames(names.map((v, j) => (j === i ? e.target.value : v)))}
            />
          </label>
        ))}
        {promptFields.map(([key, label]) => (
          <label key={key} className="mb-2">
            <span className="font-bold block">{label}</span>
            <textarea
              className="textarea textarea-bordered w-full"
              placeholder="Enter prompt..."
              maxLength={300}
              readOnly={key === 'prefix'}
              disabled={busy}
              value={key === 'prefix' ? 'Topic: ' : settings[key]}
              onChange={
                key === 'prefix'
                  ? undefined
                  : (e) => setSettings({ ...settings, [key]: e.target.value })
              }
            />
          </label>
        ))}
        <form method="dialog">
          <button type="submit" className="btn btn-outline">
            Close
          </button>
        </form>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button type="submit" aria-label="Close settings">
          close
        </button>
      </form>
    </dialog>
  );
}
