import { useState, useEffect } from 'react';
import {
  collection,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  getDocs,
  writeBatch,
  arrayUnion,
} from 'firebase/firestore';
import { db } from '../firebase';
import { LOBBY_ID } from '../lib/conversations';
import { updateConversationOnMessage } from './useConversations';

const MESSAGES_COLLECTION = 'messages';

function parseMessage(docSnap) {
  const d = docSnap.data();
  return {
    id: docSnap.id,
    ...d,
    createdAt: d.createdAt?.toDate?.()?.toISOString?.() ?? d.createdAt,
    editedAt: d.editedAt?.toDate?.()?.toISOString?.() ?? d.editedAt,
  };
}

export function useMessages(conversationId) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const q = query(
      collection(db, MESSAGES_COLLECTION),
      where('conversationId', '==', conversationId),
      orderBy('createdAt', 'asc')
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setMessages(snapshot.docs.map(parseMessage));
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [conversationId]);

  const getConversationParticipants = (convId) => {
    if (convId === LOBBY_ID) return [LOBBY_ID];
    return convId.split('_');
  };

  const sendMessage = async (text, { userId, displayName, email }, replyTo = null) => {
    if (!text.trim() || !conversationId) return;
    try {
      const replyPayload = replyTo
        ? {
          replyToMessageId: replyTo.id,
          replyToText: replyTo.text?.slice(0, 100) || '',
          replyToDisplayName: replyTo.displayName || '',
        }
        : {};
      await addDoc(collection(db, MESSAGES_COLLECTION), {
        conversationId,
        text: text.trim(),
        senderId: userId,
        displayName: displayName || 'Anonymous',
        senderEmail: email || null,
        createdAt: serverTimestamp(),
        deleted: false,
        status: 'sent', // 'sent', 'delivered', 'read'
        readBy: [], // array of user IDs who have read the message
        ...replyPayload,
      });
      const participants = getConversationParticipants(conversationId);
      await updateConversationOnMessage(conversationId, participants, {
        text: text.trim(),
        senderId: userId,
        senderName: displayName || 'Anonymous',
      });
    } catch (err) {
      setError(err.message);
    }
  };

  const editMessage = async (messageId, newText) => {
    if (!newText.trim()) return;
    try {
      const ref = doc(db, MESSAGES_COLLECTION, messageId);
      await updateDoc(ref, {
        text: newText.trim(),
        editedAt: serverTimestamp(),
      });
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteMessage = async (messageId) => {
    try {
      const ref = doc(db, MESSAGES_COLLECTION, messageId);
      await updateDoc(ref, { deleted: true, text: '', editedAt: serverTimestamp() });
    } catch (err) {
      setError(err.message);
    }
  };

  const clearChat = async () => {
    if (!conversationId) return;
    try {
      const q = query(
        collection(db, MESSAGES_COLLECTION),
        where('conversationId', '==', conversationId)
      );
      const snapshot = await getDocs(q);
      const deletePromises = snapshot.docs.map((docSnap) =>
        deleteDoc(doc(db, MESSAGES_COLLECTION, docSnap.id))
      );
      await Promise.all(deletePromises);
      return { success: true };
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    }
  };

  // Mark messages as read by the current user
  const markMessagesAsRead = async (userId, messageIds) => {
    if (!userId || !messageIds.length) return;
    try {
      const batch = writeBatch(db);
      messageIds.forEach((msgId) => {
        const ref = doc(db, MESSAGES_COLLECTION, msgId);
        batch.update(ref, {
          status: 'read',
          readBy: arrayUnion(userId),
        });
      });
      await batch.commit();
    } catch (err) {
      console.error('Error marking messages as read:', err);
    }
  };

  return { messages, loading, error, sendMessage, editMessage, deleteMessage, clearChat, markMessagesAsRead };
}
