import type { TranscriptTurn } from '../conversationState';

export function Transcript({
  history,
  names,
  error,
}: {
  history: readonly TranscriptTurn[];
  names: string[];
  error: string;
}) {
  return (
    <>
      <div aria-hidden="true" className="chat chat-start opacity-0 h-0">
        <div className="chat-image avatar">
          <div className="w-10 rounded-full"></div>
        </div>
        <div className="chat-header">
          <time className="text-xs opacity-50"></time>
        </div>
        <div className="chat-bubble"></div>
        <div className="chat-footer opacity-50"></div>
      </div>
      <div aria-hidden="true" className="chat chat-end opacity-0 h-0">
        <div className="chat-image avatar">
          <div className="w-10 rounded-full"></div>
        </div>
        <div className="chat-header"></div>
        <div className="chat-bubble"></div>
        <div className="chat-footer opacity-50"></div>
      </div>
      {error && (
        <p role="alert" className="text-center">
          {error}
        </p>
      )}
      <section aria-label="Conversation" aria-live="polite">
        {history.map((msg, i) => (
          <div key={msg.id} className={i % 2 ? 'chat chat-end' : 'chat chat-start'}>
            <div className="chat-image avatar">
              <div className="w-14 rounded-full">
                <img src={i % 2 ? '/assets/wallepfp.jpeg' : '/assets/evepfp.png'} alt="" />
              </div>
            </div>
            <div className="chat-header">{names[i % 2]}</div>
            <div className="chat-bubble text-gray-300 text-lg p-4 px-5">{msg.text}</div>
          </div>
        ))}
      </section>
    </>
  );
}
