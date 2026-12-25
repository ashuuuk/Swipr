import { acknowledge } from "./receipts";
import { watchGroup } from "./groupVoice";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  collection,
  onSnapshot,
  query,
  Timestamp,
  where,
} from "firebase/firestore";
import toast from "react-hot-toast";
import { auth, db } from "../firebase/config";

function notify(id, message, action) {
  toast(
    (t) => (
      <button
        type="button"
        style={{
          background: "transparent",
          border: 0,
          color: "inherit",
          cursor: "pointer",
          textAlign: "left",
        }}
        onClick={() => {
          toast.dismiss(t.id);
          action();
        }}
      >
        {message}
      </button>
    ),
    { id, duration: 5000 }
  );
}

export default function useNotifications(requests, readThrough, activeId) {
  const navigate = useNavigate();
  const uid = auth.currentUser.uid;
  const [groups, setGroups] = useState({});
  const [counts, setCounts] = useState({});
  const subscriptions = useRef(new Map());
  const current = useRef(activeId);
  const nav = useRef(navigate);
  useEffect(() => {
    current.current = activeId;
    nav.current = navigate;
  }, [activeId, navigate]);

  // Keep one listener pair per room across navigation, reactions and profile changes.
  useEffect(() => {
    const live = subscriptions.current;
    return () => {
      for (const item of live.values()) item.stop();
      live.clear();
    };
  }, [uid]);
  useEffect(() => {
    if (!readThrough) return;
    const live = subscriptions.current;
    const wanted = new Set(requests.map((room) => room.id));
    for (const [id, item] of live) {
      if (!wanted.has(id)) {
        item.stop();
        live.delete(id);
        toast.dismiss("group-" + id);
        toast.dismiss("message-" + id);
      }
    }
    for (const { id, title } of requests) {
      const after =
        readThrough[id] instanceof Timestamp
          ? readThrough[id]
          : new Timestamp(0, 0);
      if (live.has(id)) {
        live.get(id).advance(after);
        continue;
      }
      const open = () =>
        nav.current("/home", { state: { tab: "chats", threadId: id } });
      let active = false;
      const group = watchGroup(id, (people) => {
        setGroups((old) => ({ ...old, [id]: people }));
        if (
          !active &&
          people.length &&
          !people.some((p) => p.uid === uid) &&
          current.current !== id
        )
          notify(
            "group-" + id,
            "Group call in " + title + " · Open chat",
            open
          );
        active = people.length > 0;
        if (!active) toast.dismiss("group-" + id);
      });
      // Retain only document IDs and timestamps. Advancing the read marker
      // normally prunes this map without refetching any messages.
      const unread = new Map();
      let cursor = after,
        delivered = null,
        ready = false,
        stop,
        pruned = 0;
      // Keep only the newest pending delivery watermark during bursts.
      let pending, busy = false, closed = false;
      async function flushDelivery() {
        if (busy || closed || !pending) return;
        busy = true;
        const stamp = pending;
        pending = null;
        try {
          await acknowledge(id, uid, "delivered", stamp);
        } catch (error) {
          if (!pending) delivered = null;
          console.warn("Delivery receipt unavailable", error.code);
        } finally {
          busy = false;
          if (pending) flushDelivery();
        }
      }
      function count() {
        const n = unread.size;
        setCounts((prev) => (prev[id] === n ? prev : { ...prev, [id]: n }));
      }
      function listen() {
        const recent = query(
          collection(db, "rooms", id, "messages"),
          where("createdAt", ">", cursor)
        );
        return onSnapshot(
          recent,
          { includeMetadataChanges: true },
          (snap) => {
            if (snap.metadata.fromCache) return;
            let added = false,
              tagged = false;
            let latest = null;
            const changes = ready
              ? snap.docChanges()
              : snap.docs.map((doc) => ({ type: "added", doc }));
            for (const { type, doc } of changes) {
              const at = doc.get("createdAt");
              if (
                type === "removed" ||
                doc.get("senderId") === uid ||
                doc.get("deleted") ||
                !at ||
                at <= cursor
              ) {
                unread.delete(doc.id);
                continue;
              }
              unread.set(doc.id, at);
              if (!latest || at > latest) latest = at;
              if (type === "added") {
                added = true;
                tagged ||= doc.get("mentions")?.some((tag) => tag.id === uid);
              }
            }
            if (latest && (!delivered || latest > delivered)) {
              pending = delivered = latest;
              flushDelivery();
            }
            count();
            if (ready && added && (document.hidden || current.current !== id))
              notify(
                "message-" + id,
                (tagged ? "You were mentioned in " : "New message in ") + title,
                open
              );
            ready = true;
          },
          () =>
            toast.error("Couldn’t sync unread messages.", {
              id: "unread-error",
            })
        );
      }
      stop = listen();
      live.set(id, {
        advance(time) {
          if (cursor.isEqual(time)) return;
          const rewind = time < cursor;
          cursor = time;
          for (const [key, stamp] of unread)
            if (stamp <= time) {
              unread.delete(key);
              pruned++;
            }
          count();
          if (rewind || pruned >= 50) {
            stop();
            ready = false;
            pruned = 0;
            unread.clear();
            stop = listen();
          }
        },
        stop() {
          closed = true;
          group();
          stop();
        },
      });
    }
  }, [requests, readThrough, uid]);
  return { unread: counts, groups };
}

export function requestAlert(r, open) {
  notify(
    "request-" + r.id,
    r.requesterName + " requested to collaborate on " + r.title,
    open
  );
}
