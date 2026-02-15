import { useState, useEffect, useRef } from 'react';
import { collection, onSnapshot, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

const USERS_COLLECTION = 'users';
const LAST_SEEN_INTERVAL_MS = 30000;

export function useUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, USERS_COLLECTION),
      (snapshot) => {
        setUsers(
          snapshot.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ...data,
              lastSeen: data.lastSeen?.toDate?.()?.toISOString?.() ?? data.lastSeen,
            };
          })
        );
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  return { users, loading, error };
}

export async function updateUserProfile(userId, data) {
  const ref = doc(db, USERS_COLLECTION, userId);
  await setDoc(
    ref,
    {
      ...data,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export function useUpdateLastSeen(userId) {
  const ref = useRef(null);
  useEffect(() => {
    if (!userId) return;
    const update = () => {
      setDoc(doc(db, USERS_COLLECTION, userId), { lastSeen: serverTimestamp() }, { merge: true }).catch(() => {});
    };
    update();
    ref.current = setInterval(update, LAST_SEEN_INTERVAL_MS);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') update();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      if (ref.current) clearInterval(ref.current);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [userId]);
}
