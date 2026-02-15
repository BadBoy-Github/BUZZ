import { useState, useRef, useEffect } from "react";

function MessageInput({ onSend, onTyping, disabled, replyTo, onCancelReply }) {
  const [text, setText] = useState("");
  const inputRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim() || disabled) return;
    onSend(text.trim(), replyTo);
    setText("");
    onCancelReply?.();
  };

  useEffect(() => {
    inputRef.current?.focus();
  }, [replyTo]);

  useEffect(() => {
    if (text.trim()) onTyping?.();
  }, [text, onTyping]);

  return (
    <div className="space-y-2">
      {/* Reply preview */}
      {replyTo && (
        <div className="flex items-center gap-3 px-4 py-2 bg-white/5 rounded-xl border border-white/10">
          <div className="flex-1 min-w-0">
            <span className="block text-xs font-semibold text-indigo-400">
              {replyTo.displayName}
            </span>
            <span className="block text-sm text-white/50 truncate">
              {replyTo.text?.slice(0, 50)}…
            </span>
          </div>
          <button
            type="button"
            className="w-6 h-6 rounded-full flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-all"
            onClick={onCancelReply}
            aria-label="Cancel reply"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
            </svg>
          </button>
        </div>
      )}

      {/* Input form */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="text"
          className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-2xl text-white placeholder-white/40 focus:border-indigo-500 focus:bg-white/10 transition-all"
          placeholder="Message"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              handleSubmit(e);
            }
          }}
          disabled={disabled}
          maxLength={4096}
          aria-label="Message"
          autoFocus
        />
        <button
          type="submit"
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
            text.trim() && !disabled
              ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40"
              : "bg-white/10 text-white/30"
          }`}
          disabled={disabled || !text.trim()}
          aria-label="Send"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
          </svg>
        </button>
      </form>
    </div>
  );
}

export default MessageInput;
