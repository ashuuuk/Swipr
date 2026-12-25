import {
  collection,
  doc,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";

// Queue the message before any optional typing or receipt traffic.
export function commitMessage(db, room, fields) {
  const message = doc(collection(db, "rooms", room, "messages"));
  const batch = writeBatch(db);
  batch.set(doc(db, "limits", fields.senderId, "actions", "chat"), {
    target: message,
    at: serverTimestamp(),
  });
  batch.set(message, { ...fields, createdAt: serverTimestamp() });
  return batch.commit();
}
