import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { useMessages } from "../hooks/useMessages";
import { useUsers, useUpdateLastSeen } from "../hooks/useUsers";
import { useConversations } from "../hooks/useConversations";
import { useTyping } from "../hooks/useTyping";
import { LOBBY_ID, getConversationId } from "../lib/conversations";
import MessageList from "./MessageList";
import MessageInput from "./MessageInput";
import ConfirmDialog from "./ConfirmDialog";
import { useAuth } from "../contexts/AuthContext";

const LAST_READ_KEY = "chat-lastRead";

function setLastRead(conversationId) {
  localStorage.setItem(
    `${LAST_READ_KEY}_${conversationId}`,
    String(Date.now()),
  );
}

function ChatMain({ userId, displayName, email }) {
  const { users } = useUsers();
  const { loading: convLoading } = useConversations(userId);
  const [currentConv, setCurrentConv] = useState(null);
  const [replyTo, setReplyTo] = useState(null);
  const [sidebarSearchQuery, setSidebarSearchQuery] = useState("");
  const [messageSearchQuery, setMessageSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const { logout, deleteAccount } = useAuth();

  // Popup menu states
  const [showSidebarMenu, setShowSidebarMenu] = useState(false);
  const [showChatMenu, setShowChatMenu] = useState(false);
  const sidebarMenuRef = useRef(null);
  const chatMenuRef = useRef(null);
  const sidebarPopupMenuRef = useRef(null);
  const chatPopupMenuRef = useRef(null);

  // Mobile sidebar state
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);

  // Dialog states
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [showDeleteAccountDialog, setShowDeleteAccountDialog] = useState(false);
  const [showClearChatDialog, setShowClearChatDialog] = useState(false);

  useUpdateLastSeen(userId);

  const conversationId = currentConv?.id ?? LOBBY_ID;
  const conversationTitle = currentConv?.title ?? "Lobby";

  const {
    messages,
    loading: messagesLoading,
    error: messagesError,
    sendMessage,
    editMessage,
    deleteMessage,
    clearChat,
    markMessagesAsRead,
  } = useMessages(conversationId);

  const { typers, setTyping } = useTyping(
    conversationId,
    { userId, displayName },
    !!currentConv || true,
  );

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        sidebarMenuRef.current &&
        !sidebarMenuRef.current.contains(event.target) &&
        sidebarPopupMenuRef.current &&
        !sidebarPopupMenuRef.current.contains(event.target)
      ) {
        setShowSidebarMenu(false);
      }
      if (
        chatMenuRef.current &&
        !chatMenuRef.current.contains(event.target) &&
        chatPopupMenuRef.current &&
        !chatPopupMenuRef.current.contains(event.target)
      ) {
        setShowChatMenu(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSend = useCallback(
    (text, replyPayload) => {
      sendMessage(text, { userId, displayName, email }, replyPayload || null);
      setReplyTo(null);
    },
    [userId, displayName, email, sendMessage],
  );

  const handleSelectConv = useCallback((conv) => {
    setCurrentConv(conv);
    setReplyTo(null);
    setLastRead(conv.id);
    setSidebarSearchQuery("");
    setMessageSearchQuery("");
    setShowSearch(false);
    setShowMobileSidebar(false);
  }, []);

  const handleStartChat = useCallback(
    (otherUserId, otherUserName) => {
      const convId = getConversationId(userId, otherUserId);
      handleSelectConv({
        id: convId,
        title: otherUserName,
        participants: [userId, otherUserId],
      });
    },
    [userId, handleSelectConv],
  );

  useEffect(() => {
    setLastRead(conversationId);
  }, [conversationId]);

  const getOtherUserInConv = () => {
    if (conversationId === LOBBY_ID || !currentConv) return null;
    const otherId = currentConv.participants?.find((p) => p !== userId);
    return users.find((u) => u.id === otherId);
  };

  const formatLastSeen = useCallback((lastSeen) => {
    if (!lastSeen) return "";
    const d = new Date(lastSeen);
    const now = new Date().getTime();
    const diff = (now - d.getTime()) / 1000;
    if (diff < 60) return "last seen just now";
    if (diff < 3600) return `last seen ${Math.floor(diff / 60)} min ago`;
    if (diff < 86400) return `last seen ${Math.floor(diff / 3600)} hr ago`;
    return `last seen ${d.toLocaleDateString()}`;
  }, []);

  const otherUser = getOtherUserInConv();
  const lastSeenText = otherUser?.lastSeen
    ? formatLastSeen(otherUser.lastSeen)
    : "";

  const allOtherUsers = useMemo(() => {
    return users.filter((user) => user.id !== userId);
  }, [users, userId]);

  const filteredUsers = useMemo(() => {
    if (!sidebarSearchQuery.trim()) return allOtherUsers;
    const query = sidebarSearchQuery.toLowerCase();
    return allOtherUsers.filter((user) =>
      user.displayName?.toLowerCase().includes(query),
    );
  }, [allOtherUsers, sidebarSearchQuery]);

  const filteredMessages = useMemo(() => {
    if (!messageSearchQuery.trim()) return messages;
    const query = messageSearchQuery.toLowerCase();
    return messages.filter(
      (msg) =>
        msg.text?.toLowerCase().includes(query) ||
        msg.displayName?.toLowerCase().includes(query),
    );
  }, [messages, messageSearchQuery]);

  const error = messagesError;

  const handleLogout = async () => {
    setShowLogoutDialog(false);
    await logout();
  };

  const handleDeleteAccount = async () => {
    setShowDeleteAccountDialog(false);
    await deleteAccount();
  };

  const handleClearChat = async () => {
    setShowClearChatDialog(false);
    await clearChat();
  };

  return (
    <div className="flex w-full h-screen max-h-screen overflow-hidden">
      {/* Mobile sidebar backdrop */}
      {showMobileSidebar && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setShowMobileSidebar(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:relative inset-y-0 left-0 z-50 md:z-auto w-[300px] md:w-[380px] md:min-w-[280px] flex-shrink-0 flex flex-col glass-dark border-r border-white/5 transform transition-transform duration-300 ease-in-out ${
          showMobileSidebar
            ? "translate-x-0"
            : "-translate-x-full md:translate-x-0"
        }`}
      >
        {/* Sidebar Header */}
        <div className="p-4 glass border-b border-white/5">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <img src="/logo w.svg" alt="" className="w-12 h-12" />
              <span className="text-xl font-bold text-white">BUZZ</span>
            </div>
            {/* 3-dot menu button */}
            <div className="relative" ref={sidebarMenuRef}>
              <button
                type="button"
                className="w-8 h-8 rounded-full flex items-center justify-center text-white/50 hover:bg-white/10 hover:text-white transition-all"
                onClick={() => setShowSidebarMenu(!showSidebarMenu)}
                aria-label="Menu"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
                </svg>
              </button>
            </div>
          </div>
          <span className="text-sm text-white/50">{displayName}</span>
        </div>

        {/* Search */}
        <div className="p-3">
          <div className="relative">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
            </svg>
            <input
              type="text"
              className="w-full pl-10 pr-10 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/40 focus:border-[#00a6f4] focus:bg-white/10 transition-all"
              placeholder="Search users..."
              value={sidebarSearchQuery}
              onChange={(e) => setSidebarSearchQuery(e.target.value)}
            />
            {sidebarSearchQuery && (
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors"
                onClick={() => setSidebarSearchQuery("")}
                aria-label="Clear search"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto">
          {/* Lobby */}
          {!sidebarSearchQuery.trim() && (
            <button
              key={LOBBY_ID}
              type="button"
              className={`w-full flex items-center gap-3 p-3 text-left border-b border-white/5 transition-all hover:bg-white/5 ${
                !currentConv || currentConv.id === LOBBY_ID ? "bg-white/10" : ""
              }`}
              onClick={() =>
                handleSelectConv({
                  id: LOBBY_ID,
                  title: "Lobby",
                  participants: [LOBBY_ID],
                })
              }
            >
              <span className="w-12 h-12 rounded-full bg-gradient-to-br from-[#00a6f4] to-[#0085c4] flex items-center justify-center text-white text-xl font-bold flex-shrink-0">
                #
              </span>
              <div className="flex-1 min-w-0">
                <span className="block text-white font-medium truncate">
                  Lobby
                </span>
                <span className="block text-sm text-white/50 truncate">
                  Group chat
                </span>
              </div>
            </button>
          )}

          {/* Users */}
          {filteredUsers.length > 0 && (
            <div>
              {!sidebarSearchQuery.trim() && (
                <div className="px-4 py-2 text-xs font-semibold text-white/40 uppercase tracking-wider">
                  Users
                </div>
              )}
              {filteredUsers.map((user) => {
                const convId = getConversationId(userId, user.id);
                const isActive = currentConv?.id === convId;
                const userName =
                  user.displayName ||
                  (user.email ? user.email.split("@")[0] : null) ||
                  `User_${user.id?.slice(0, 5) || "Unknown"}`;
                return (
                  <button
                    key={user.id}
                    type="button"
                    className={`w-full flex items-center gap-3 p-3 text-left border-b border-white/5 transition-all hover:bg-white/5 ${
                      isActive ? "bg-white/10" : ""
                    }`}
                    onClick={() => handleStartChat(user.id, userName)}
                  >
                    <span className="w-12 h-12 rounded-full bg-gradient-to-br from-[#00a6f4] to-[#0085c4] flex items-center justify-center text-white text-lg font-bold flex-shrink-0">
                      {userName.charAt(0).toUpperCase()}
                    </span>
                    <div className="flex-1 min-w-0">
                      <span className="block text-white font-medium truncate">
                        {userName}
                      </span>
                      <span className="block text-sm text-white/50 truncate">
                        {user.lastSeen
                          ? formatLastSeen(user.lastSeen)
                          : "Online"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* No users found */}
          {sidebarSearchQuery.trim() && filteredUsers.length === 0 && (
            <div className="p-6 text-center text-white/50">No users found</div>
          )}

          {/* Loading */}
          {convLoading && (
            <div className="p-6 text-center text-white/50">Loading…</div>
          )}
        </div>
      </aside>

      {/* Main Chat Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Header */}
        <header className="p-4 glass border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Mobile hamburger menu */}
            <button
              type="button"
              className="w-10 h-10 rounded-full flex items-center justify-center text-white/50 hover:bg-white/10 hover:text-white transition-all md:hidden"
              onClick={() => setShowMobileSidebar(true)}
              aria-label="Open menu"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z" />
              </svg>
            </button>
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#00a6f4] to-[#0085c4] flex items-center justify-center text-white font-bold flex-shrink-0">
              {conversationId === LOBBY_ID
                ? "#"
                : (conversationTitle || "User").charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white m-0">
                {conversationTitle || "Chat"}
              </h1>
              <span className="text-sm text-white/50">
                {typers.length > 0
                  ? `${typers.join(", ")} typing…`
                  : conversationId === LOBBY_ID
                    ? `${users.length} members`
                    : lastSeenText || "1:1"}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                showSearch
                  ? "bg-white/20 text-white"
                  : "text-white/50 hover:bg-white/10 hover:text-white"
              }`}
              aria-label="Search"
              onClick={() => setShowSearch(!showSearch)}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
              </svg>
            </button>
            {/* 3-dot menu for chat */}
            <div className="relative" ref={chatMenuRef}>
              <button
                type="button"
                className="w-10 h-10 rounded-full flex items-center justify-center text-white/50 hover:bg-white/10 hover:text-white transition-all"
                aria-label="More options"
                onClick={() => setShowChatMenu(!showChatMenu)}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
                </svg>
              </button>
            </div>
          </div>
        </header>

        {/* In-chat search */}
        {showSearch && (
          <div className="p-3 glass border-b border-white/5 flex gap-2">
            <input
              type="text"
              className="flex-1 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/40 focus:border-[#00a6f4] focus:bg-white/10 transition-all"
              placeholder="Search messages..."
              value={messageSearchQuery}
              onChange={(e) => setMessageSearchQuery(e.target.value)}
              autoFocus
            />
            <button
              type="button"
              className="px-4 py-2 text-[#00a6f4] hover:text-[#33b8f7] font-medium transition-colors"
              onClick={() => {
                setShowSearch(false);
                setMessageSearchQuery("");
              }}
            >
              Cancel
            </button>
          </div>
        )}

        {/* Error */}
        {error && (
          <div
            className="px-4 py-2 bg-red-500/20 text-red-300 text-sm"
            role="alert"
          >
            {error}
          </div>
        )}

        {/* Messages */}
        <main className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <MessageList
            messages={filteredMessages}
            currentUserId={userId}
            currentUserDisplayName={displayName}
            loading={messagesLoading}
            onReply={setReplyTo}
            onEdit={editMessage}
            onDelete={deleteMessage}
            searchQuery={showSearch ? messageSearchQuery : ""}
            onMarkAsRead={markMessagesAsRead}
          />
        </main>

        {/* Input */}
        <footer className="p-3 glass border-t border-white/5">
          <MessageInput
            onSend={handleSend}
            onTyping={setTyping}
            disabled={messagesLoading}
            replyTo={replyTo}
            onCancelReply={() => setReplyTo(null)}
          />
        </footer>
      </div>

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        isOpen={showLogoutDialog}
        title="Logout"
        message="Are you sure you want to logout?"
        confirmText="Logout"
        cancelText="Cancel"
        onConfirm={handleLogout}
        onCancel={() => setShowLogoutDialog(false)}
      />

      <ConfirmDialog
        isOpen={showDeleteAccountDialog}
        title="Delete Account"
        message="Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently removed."
        confirmText="Delete"
        cancelText="Cancel"
        isDanger
        onConfirm={handleDeleteAccount}
        onCancel={() => setShowDeleteAccountDialog(false)}
      />

      <ConfirmDialog
        isOpen={showClearChatDialog}
        title="Clear Chat"
        message="Are you sure you want to clear this chat? This action cannot be undone and all messages will be permanently deleted."
        confirmText="Clear"
        cancelText="Cancel"
        isDanger
        onConfirm={handleClearChat}
        onCancel={() => setShowClearChatDialog(false)}
      />

      {/* Sidebar Popup Menu - rendered at root level for proper z-index */}
      {showSidebarMenu && (
        <div
          ref={sidebarPopupMenuRef}
          className="popup-menu left-48 top-16 animate-scale-in"
        >
          <button
            type="button"
            className="popup-menu-item"
            onClick={() => {
              setShowSidebarMenu(false);
              setShowLogoutDialog(true);
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z" />
            </svg>
            Logout
          </button>
          <button
            type="button"
            className="popup-menu-item danger"
            onClick={() => {
              setShowSidebarMenu(false);
              setShowDeleteAccountDialog(true);
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
            </svg>
            Delete Account
          </button>
        </div>
      )}

      {/* Chat Header Popup Menu - rendered at root level for proper z-index */}
      {showChatMenu && (
        <div
          ref={chatPopupMenuRef}
          className="popup-menu right-4 top-16 animate-scale-in"
        >
          <button
            type="button"
            className="popup-menu-item danger"
            onClick={() => {
              setShowChatMenu(false);
              setShowClearChatDialog(true);
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
            </svg>
            Clear Chat
          </button>
        </div>
      )}
    </div>
  );
}

function Chat() {
  const { user, userData, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center">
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
        <p className="text-white/50">Loading…</p>
      </div>
    );
  }

  if (!user || !userData) {
    return null;
  }

  return (
    <ChatMain
      userId={user.uid}
      displayName={userData.displayName || user.displayName || "Anonymous"}
      email={userData.email || user.email || ""}
    />
  );
}

export default Chat;
