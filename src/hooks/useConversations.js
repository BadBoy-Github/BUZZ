import { useState, useEffect } from 'react';
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  doc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { LOBBY_ID } from '../lib/conversations';

const CONVERSATIONS_COLLECTION = 'conversations';

function parseConv(docSnap) {
  if (!docSnap.exists()) return null;
  const d = docSnap.data();
  return {
    id: docSnap.id,
    ...d,
    lastMessageAt: d.lastMessageAt?.toDate?.()?.toISOString?.() ?? d.lastMessageAt,
  };
}

export function useConversations(userId) {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!userId) {
      setConversations([]);
      setLoading(false);
      return;
    }
    let lobbyData = null;
    const oneToOneList = [];

    const updateList = () => {
      const merged = [];
      if (lobbyData) merged.push(lobbyData);
      merged.push(...oneToOneList);
      merged.sort((a, b) => {
        const ta = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
        const tb = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
        return tb - ta;
      });
      setConversations(merged);
      setLoading(false);
    };

    const unsubLobby = onSnapshot(doc(db, CONVERSATIONS_COLLECTION, LOBBY_ID), (snap) => {
      lobbyData = parseConv(snap);
      updateList();
    });

    const q = query(
      collection(db, CONVERSATIONS_COLLECTION),
      where('participants', 'array-contains', userId),
      orderBy('lastMessageAt', 'desc')
    );
    const unsub1to1 = onSnapshot(
      q,
      (snapshot) => {
        oneToOneList.length = 0;
        snapshot.docs.forEach((docSnap) => {
          if (docSnap.id === LOBBY_ID) return;
          oneToOneList.push(parseConv(docSnap));
        });
        updateList();
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return () => {
      unsubLobby();
      unsub1to1();
    };
  }, [userId]);

  return { conversations, loading, error };
}

export async function updateConversationOnMessage(conversationId, participants, payload) {
  const ref = doc(db, CONVERSATIONS_COLLECTION, conversationId);
  await setDoc(
    ref,
    {
      participants,
      lastMessageText: payload.text,
      lastMessageAt: serverTimestamp(),
      lastMessageSenderId: payload.senderId,
      lastMessageSenderName: payload.senderName,
    },
    { merge: true }
  );
}
