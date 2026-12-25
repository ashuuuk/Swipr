import { useCallback, useEffect, useRef, useState } from "react";
import {
  collection,
  documentId,
  query,
  where,
  onSnapshot,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { projectFromDoc } from "./projectService";
import { explorePage, PAGE_SIZE } from "./feedQueries";

const empty = { projects: [], loading: true, more: false };
export default function useFeed(tab, likes, choices, ready) {
  const filter = likes ? "Liked" : tab === "Saved" ? "Saved" : null;
  const ids = filter
    ? JSON.stringify(
        Object.keys(choices)
          .filter((id) => choices[id] === filter && id && !id.includes("/"))
          .sort()
      )
    : null;
  const category = filter || tab === "For you" || tab === "Search" ? null : tab;
  const [state, setState] = useState(empty);
  const [attempt, retry] = useState(0);
  const more = useRef(null);
  const waiting = !!filter && !ready;
  const key = JSON.stringify([category, ids, attempt, waiting]);
  const loadMore = useCallback(() => more.current?.(), []);
  useEffect(() => {
    let active = true;
    const pages = [];
    const fail = () => {
      if (active) setState({ ...empty, key, failed: true, loading: false });
    };
    const clearFrom = (index) =>
      pages.splice(index).forEach((page) => page.stop());
    function publish() {
      if (!active || pages.some((p) => !p.docs)) return;
      const projects = pages
        .flatMap((p) => p.docs.map(projectFromDoc))
        .filter((p) => p.status === "open" && p.title);
      if (ids) projects.sort((a, b) => b.created - a.created);
      setState({
        key,
        projects,
        loading: false,
        more: !ids && pages.at(-1)?.docs.length === PAGE_SIZE,
      });
    }
    function subscribe(ref, after) {
      const page = { after };
      const i = pages.push(page) - 1;
      page.stop = onSnapshot(
        ref,
        (snap) => {
          if (!active || pages[i] !== page) return;
          page.docs = snap.docs;
          const last = snap.docs.at(-1);
          // Rebase only when the cursor changes so live inserts cannot leave gaps.
          if (!ids && pages[i + 1] && pages[i + 1].after.id !== last?.id) {
            const depth = pages.length;
            clearFrom(i + 1);
            wanted = depth;
          }
          if (
            !ids &&
            i === pages.length - 1 &&
            pages.length < wanted &&
            snap.size === PAGE_SIZE
          ) {
            subscribe(explorePage(db, category, last), last);
          }
          publish();
        },
        fail
      );
    }
    let wanted = 1;

    if (ids) {
      if (waiting) return;
      const list = JSON.parse(ids);
      for (let i = 0; i < list.length; i += 30)
        subscribe(
          query(
            collection(db, "projects"),
            where(documentId(), "in", list.slice(i, i + 30))
          )
        );
      if (!list.length) queueMicrotask(publish);
    } else {
      subscribe(explorePage(db, category));
      more.current = () => {
        const docs = pages.at(-1)?.docs;
        if (docs?.length !== PAGE_SIZE) return;
        wanted = pages.length + 1;
        setState((old) => ({ ...old, loading: true, more: false }));
        subscribe(explorePage(db, category, docs.at(-1)), docs.at(-1));
      };
    }
    return () => {
      active = false;
      more.current = null;
      clearFrom(0);
    };
  }, [category, ids, key, waiting]);
  return {
    ...(state.key === key ? state : empty),
    loadMore,
    retry: () => retry((n) => n + 1),
  };
}
