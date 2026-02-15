import { useState, useEffect, useRef, useCallback } from 'react';
import { collection, doc, setDoc, onSnapshot, serverTimestamp, query, where } from 'firebase/firestore';
import { db } from '../firebase';

const TYPING_COLLECTION = 'typing';
const TYPING_TTL_MS = 5000;

export function useTyping(conversationId, { userId, displayName }, enabled) {
  const [typers, setTypers] = useState([]);
  const timeoutRef = useRef(null);

  useEffect(() => {
    if (!conversationId || !enabled) {
      setTypers([]);
      return;
    }
    const q = query(
      collection(db, TYPING_COLLECTION),
      where('conversationId', '==', conversationId)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const now = Date.now();
      const list = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data(), at: d.data().at?.toDate?.()?.getTime?.() ?? 0 }))
        .filter((t) => t.userId !== userId && now - t.at < TYPING_TTL_MS)
        .map((t) => t.displayName || 'Someone');
      setTypers(list);
    });
    return () => unsubscribe();
  }, [conversationId, userId, enabled]);

  const setTyping = useCallback(() => {
    if (!conversationId || !userId || !enabled) return;
    const docId = `${conversationId}_${userId}`;
    const ref = doc(db, TYPING_COLLECTION, docId);
    setDoc(ref, {
      conversationId,
      userId,
      displayName: displayName || 'Anonymous',
      at: serverTimestamp(),
    }).catch(() => {});

    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setDoc(ref, { at: serverTimestamp(), stopped: true }).catch(() => {});
    }, 3000);
  }, [conversationId, userId, displayName, enabled]);

  return { typers, setTyping };
}
