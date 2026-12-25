import {
  collection,
  query,
  where,
  orderBy,
  startAfter,
  limit,
  limitToLast,
} from "firebase/firestore";

export const PAGE_SIZE = 20;
export function explorePage(db, category, after) {
  return query(
    collection(db, "projects"),
    where("status", "==", "open"),
    ...(category ? [where("projectType", "==", category)] : []),
    orderBy("createdAt", "desc"),
    ...(after ? [startAfter(after)] : []),
    limit(PAGE_SIZE)
  );
}

export function recentChat(db, id, count = 30) {
  return query(
    collection(db, "rooms", id, "messages"),
    orderBy("createdAt"),
    limitToLast(count)
  );
}
