export const LOBBY_ID = 'lobby';

/**
 * Stable conversation id for 1:1 between two user ids (sorted).
 */
export function getConversationId(userId1, userId2) {
  if (!userId1 || !userId2) return LOBBY_ID;
  return [userId1, userId2].sort().join('_');
}
