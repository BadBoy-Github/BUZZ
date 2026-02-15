import { useState, useEffect, useRef, useMemo } from "react";

// Time limit for editing/deleting messages (1 hour in milliseconds)
const EDIT_DELETE_TIME_LIMIT = 60 * 60 * 1000;

// Read receipt icons
function SingleTick() {
  return (
    <svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor">
      <path d="M11.5 3.5L6 9L4.5 7.5L5.5 6.5L6 7L10.5 2.5L11.5 3.5Z" />
    </svg>
  );
}

function DoubleTick() {
  return (
    <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor">
      <path d="M4.5 9L3 7.5L4 6.5L4.5 7L7.5 4L8.5 5L5 8.5L4.5 9Z" />
      <path d="M9.5 9L8 7.5L9 6.5L9.5 7L12.5 4L13.5 5L10 8.5L9.5 9Z" />
    </svg>
  );
}

function MessageStatus({ status }) {
  // status: 'sent', 'delivered', 'read'
  if (status === "read") {
    return (
      <span className="text-[#00a6f4]">
        <DoubleTick blue />
      </span>
    );
  }
  if (status === "delivered") {
    return (
      <span className="text-white/50">
        <DoubleTick />
      </span>
    );
  }
  return (
    <span className="text-white/50">
      <SingleTick />
    </span>
  );
}

function MessageBubble({
  message,
  isOwn,
  onReply,
  onEdit,
  onDelete,
  getReplyToMessage,
}) {
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(message.text || "");
  const [showMenu, setShowMenu] = useState(false);
  const hideTimeoutRef = useRef(null);

  const time = message.createdAt
    ? new Date(message.createdAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";
  const isDeleted = message.deleted;
  const replyTo =
    message.replyToMessageId && getReplyToMessage
      ? getReplyToMessage(message.replyToMessageId)
      : null;

  // Check if message is within the edit/delete time limit
  const canEditOrDelete = useMemo(() => {
    if (!isOwn || isDeleted) return false;
    const messageTime = message.createdAt
      ? new Date(message.createdAt).getTime()
      : 0;
    const now = new Date().getTime();
    return now - messageTime < EDIT_DELETE_TIME_LIMIT;
  }, [isOwn, isDeleted, message.createdAt]);

  // Clear timeout on unmount
  useEffect(() => {
    return () => {
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }
    };
  }, []);

  const handleMouseEnter = () => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }
    setShowMenu(true);
  };

  const handleMouseLeave = () => {
    // Delay hiding the menu by 1 second
    hideTimeoutRef.current = setTimeout(() => {
      setShowMenu(false);
    }, 1000);
  };

  const handleSaveEdit = () => {
    if (editText.trim() && editText !== message.text)
      onEdit(message.id, editText);
    setEditing(false);
    setShowMenu(false);
  };

  const handleDelete = () => {
    onDelete(message.id);
    setShowMenu(false);
  };

  if (isDeleted) {
    return (
      <li
        className={`list-none flex flex-col max-w-[75%] mb-0.5 relative z-10 animate-fade-in ${
          isOwn ? "ml-auto" : ""
        }`}
      >
        <div className="bg-white/5 backdrop-blur-sm rounded-xl px-4 py-3 opacity-60">
          <span className="italic text-white/50 text-sm">Message deleted</span>
          <span className="text-xs text-white/30 ml-2">{time}</span>
        </div>
      </li>
    );
  }

  return (
    <li
      className={`list-none flex flex-col max-w-[75%] mb-0.5 relative z-10 hover:z-[100] animate-fade-in ${
        isOwn ? "ml-auto" : ""
      }`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div
        className={`px-4 py-2.5 rounded-2xl max-w-full relative shadow-lg ${
          isOwn
            ? "bg-gradient-to-br from-[#00a6f4] to-[#0085c4] rounded-tr-md"
            : "bg-white/10 backdrop-blur-md rounded-tl-md border border-white/10"
        }`}
      >
        {replyTo && (
          <div className="border-l-2 border-[#00a6f4] pl-3 mb-2">
            <span className="block text-xs font-semibold text-[#33b8f7] mb-0.5">
              {replyTo.displayName || "Unknown"}
            </span>
            <span className="block text-xs text-white/50 truncate max-w-[200px]">
              {replyTo.text?.slice(0, 80) || "…"}
            </span>
          </div>
        )}
        {editing ? (
          <div className="space-y-2">
            <input
              className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:border-[#00a6f4] focus:outline-none"
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && !e.shiftKey && handleSaveEdit()
              }
              autoFocus
            />
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                className="px-3 py-1.5 text-sm text-white/60 hover:text-white transition-colors"
                onClick={() => setEditing(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-3 py-1.5 text-sm bg-[#00a6f4] hover:bg-[#0095d8] text-white rounded-lg transition-colors"
                onClick={handleSaveEdit}
              >
                Save
              </button>
            </div>
          </div>
        ) : (
          <>
            {!isOwn && (
              <span className="block text-xs font-semibold text-[#00a6f4] mb-1">
                {message.displayName ||
                  (message.senderEmail
                    ? message.senderEmail.split("@")[0]
                    : null) ||
                  `User_${message.senderId?.slice(0, 5) || "Unknown"}`}
              </span>
            )}
            <p className="text-white text-[15px] leading-relaxed break-words whitespace-pre-wrap m-0">
              {message.text}
            </p>
            <div className="flex items-center gap-1.5 justify-end mt-1.5">
              <span
                className={`text-xs ${isOwn ? "text-white/50" : "text-white/40"}`}
              >
                {time}
              </span>
              {message.editedAt && (
                <span className="text-xs text-white/40">edited</span>
              )}
              {isOwn && <MessageStatus status={message.status || "sent"} />}
            </div>
          </>
        )}
      </div>

      {/* Action buttons - positioned below message */}
      {showMenu && !editing && !isDeleted && (
        <div
          className="absolute left-0 right-0 -bottom-10 flex justify-center gap-1 z-[9999]"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <div className="flex gap-1 px-2 py-1 bg-black/40 backdrop-blur-xl rounded-full border border-white/10 shadow-xl">
            {/* Reply button */}
            <button
              type="button"
              className="w-8 h-8 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-all"
              onClick={() => {
                onReply(message);
                setShowMenu(false);
              }}
              title="Reply"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z" />
              </svg>
            </button>

            {/* Edit button */}
            {isOwn && (
              <button
                type="button"
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                  canEditOrDelete
                    ? "text-white/60 hover:text-white hover:bg-white/10"
                    : "text-white/20 cursor-not-allowed"
                }`}
                onClick={() => {
                  if (canEditOrDelete) {
                    setEditText(message.text);
                    setEditing(true);
                  }
                }}
                disabled={!canEditOrDelete}
                title={canEditOrDelete ? "Edit" : "Edit (expired after 1 hour)"}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
                </svg>
              </button>
            )}

            {/* Delete button */}
            {isOwn && (
              <button
                type="button"
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                  canEditOrDelete
                    ? "text-white/60 hover:text-red-400 hover:bg-red-500/20"
                    : "text-white/20 cursor-not-allowed"
                }`}
                onClick={() => {
                  if (canEditOrDelete) {
                    handleDelete();
                  }
                }}
                disabled={!canEditOrDelete}
                title={
                  canEditOrDelete ? "Delete" : "Delete (expired after 1 hour)"
                }
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
                </svg>
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

export default MessageBubble;
