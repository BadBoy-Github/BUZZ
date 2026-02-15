# Telegram-Style Chat App

A real-time chat application that looks and works like **Telegram**, built with **React** and **Firebase Firestore**.

## Features (Telegram-like)

- **Chat list** – Sidebar with all conversations (Lobby + 1:1), last message preview, time, unread badge.
- **Lobby** – Group chat for everyone; **1:1** – Private chats with any user from the list.
- **Reply** – Reply to any message (quote shown above your message).
- **Edit / Delete** – Edit or delete your own messages (hover over your bubble for actions).
- **Typing indicator** – “User is typing…” in the header when someone is typing.
- **Last seen** – In 1:1, header shows “last seen X min ago” for the other user.
- **Date separators** – “Today”, “Yesterday”, or date between message groups.
- **Sent status** – Checkmark on your messages.
- Dark theme similar to Telegram Desktop.

## Firestore collections

- **`users`** – `displayName`, `createdAt`, `updatedAt`, `lastSeen`.
- **`messages`** – `conversationId`, `text`, `senderId`, `displayName`, `createdAt`, `editedAt`, `deleted`, optional `replyToMessageId` / `replyToText` / `replyToDisplayName`.
- **`conversations`** – `participants`, `lastMessageText`, `lastMessageAt`, `lastMessageSenderId`, `lastMessageSenderName`.
- **`typing`** – Documents keyed by `{conversationId}_{userId}` with `conversationId`, `userId`, `displayName`, `at` (for typing indicator).

## Setup

1. **Install:** `npm install`
2. **Firebase:** Create a project, enable Firestore (test mode), add a Web app, copy config into `.env` (see `.env.example`).
3. **Indexes:** Create these in Firestore → Indexes if the app or console asks:
   - **messages:** `conversationId` (Ascending), `createdAt` (Ascending)
   - **conversations:** `participants` (Array-contains), `lastMessageAt` (Descending)
4. **Run:** `npm run dev`

Enter your name, then use the chat list to open Lobby or start a 1:1. All data is stored and updated in real time.
