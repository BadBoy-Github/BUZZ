import { useEffect, useRef, useMemo } from "react";
import MessageBubble from "./MessageBubble";

function formatDateKey(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: d.getFullYear() !== today.getFullYear() ? "numeric" : undefined,
  });
}

function MessageList({
  messages,
  currentUserId,
  currentUserDisplayName,
  loading,
  onReply,
  onEdit,
  onDelete,
  searchQuery = "",
  onMarkAsRead,
}) {
  const bottomRef = useRef(null);
  const messageMap = useMemo(() => {
    const m = new Map();
    messages.forEach((msg) => m.set(msg.id, msg));
    return m;
  }, [messages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Mark messages as read when they are viewed
  useEffect(() => {
    if (!onMarkAsRead || !currentUserId || !messages.length) return;

    // Find messages that are not from the current user and not yet read
    const unreadMessages = messages.filter(
      (msg) =>
        msg.senderId !== currentUserId &&
        msg.status !== "read" &&
        !msg.readBy?.includes(currentUserId),
    );

    if (unreadMessages.length > 0) {
      const messageIds = unreadMessages.map((msg) => msg.id);
      // Delay marking as read slightly to simulate "viewing"
      const timer = setTimeout(() => {
        onMarkAsRead(currentUserId, messageIds);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [messages, currentUserId, onMarkAsRead]);

  const getReplyToMessage = (id) => messageMap.get(id) || null;

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-white/50">
        <div className="flex gap-1.5 mb-3">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-2 h-2 rounded-full bg-[#00a6f4]"
              style={{
                animation: `bounce-dot 1.4s ease-in-out ${i * 0.2}s infinite`,
              }}
            />
          ))}
        </div>
        <p>Loading…</p>
      </div>
    );
  }

  if (!messages.length) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-white/50">
        <p>
          {searchQuery ? "No messages found" : "No messages yet. Say hello!"}
        </p>
      </div>
    );
  }

  let lastDateKey = "";
  const items = [];
  messages.forEach((msg) => {
    const dateKey = formatDateKey(msg.createdAt);
    if (dateKey && dateKey !== lastDateKey) {
      lastDateKey = dateKey;
      items.push(
        <li
          key={`date-${dateKey}-${msg.id}`}
          className="text-center py-2 text-xs text-white/40 list-none"
        >
          <span className="px-3 py-1 bg-white/5 rounded-full backdrop-blur-sm">
            {dateKey}
          </span>
        </li>,
      );
    }
    items.push(
      <MessageBubble
        key={msg.id}
        message={msg}
        isOwn={
          msg.senderId
            ? msg.senderId === currentUserId
            : msg.displayName === currentUserDisplayName
        }
        onReply={onReply}
        onEdit={onEdit}
        onDelete={onDelete}
        getReplyToMessage={getReplyToMessage}
        searchQuery={searchQuery}
      />,
    );
  });

  return (
    <ul className="flex-1 overflow-y-auto p-4 flex flex-col gap-1 list-none m-0 scroll-smooth">
      {items}
      <li
        ref={bottomRef}
        className="h-px m-0 p-0 invisible list-none"
        aria-hidden="true"
      />
    </ul>
  );
}

export default MessageList;
