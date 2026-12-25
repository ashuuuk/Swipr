import { useEffect, useRef, useState } from "react";
import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase/config";

export default function useTyping(thread) {
  const uid = auth.currentUser.uid;
  const name = thread.myName;
  const [typing, setTyping] = useState(false);
  const signal = useRef(null);

  useEffect(() => {
    const mine = doc(db, "rooms", thread.id, "typing", uid);
    const theirs = collection(db,"rooms",thread.id,"typing");
    let start, idle, expiry, lastSent = 0;
    const stop = () => {
      clearTimeout(idle);
      clearTimeout(start);
      start = null;
      if (!lastSent) return;
      lastSent = 0;
      deleteDoc(mine).catch(() => {});
    };
    signal.current = active => {
      if (!active || document.hidden) return stop();
      clearTimeout(idle);
      idle = setTimeout(stop, 2500);
      if (start || Date.now() - lastSent < 1800) return;
      // A quick send cancels the timer, avoiding both typing writes.
      start = setTimeout(() => {
        start = null;
        if (document.hidden) return;
        lastSent = Date.now();
        setDoc(mine, { name, at: serverTimestamp() }).catch(() => {});
      }, 160);
    };

    const active = new Map();
    function render() {
      clearTimeout(expiry);
      const now = Date.now();
      for (const [key,value] of active) if (value.until<=now) active.delete(key);
      const people = [...active.values()];
      setTyping(people.length>1 ? "Several people are typing" : people.length ? people[0].name+" is typing" : "");
      if (people.length) expiry=setTimeout(render,Math.min(...people.map(person=>person.until))-now);
    }
    let live = false;
    const unsubscribe = onSnapshot(theirs,{includeMetadataChanges:true},snapshot=>{
      if (snapshot.metadata.fromCache) return;
      const changes = live ? snapshot.docChanges() : snapshot.docs.map(doc=>({doc}));
      for (const change of changes) {
        const d = change.doc;
        if (d.id===uid) continue;
        if (change.type==="removed") active.delete(d.id);
        else active.set(d.id,{name:d.get("name"),until:(live ? Date.now() : Math.min(Date.now(),d.get("at").toMillis()))+5000});
      }
      live=true;
      render();
    },()=>setTyping(""));
    window.addEventListener("pagehide", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      window.removeEventListener("pagehide", stop);
      document.removeEventListener("visibilitychange", stop);
      unsubscribe();
      clearTimeout(expiry);
      signal.current = null;
      stop();
    };
  }, [thread.id, uid, name]);

  return { typing, signal: active => signal.current?.(active) };
}
