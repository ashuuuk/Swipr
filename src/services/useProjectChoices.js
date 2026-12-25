import { reserve } from "./limits";
import { projectFromDoc } from "./projectService";
import { memberFields, publishMember } from "./memberProfile";
import { useNavigate } from "react-router-dom";
import { requestAlert } from "./useNotifications";
import { useEffect, useRef, useState } from "react";
import {
  collection,
  deleteField,
  doc,
  onSnapshot,
  or,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from "firebase/firestore";
import toast from "react-hot-toast";
import { auth, db } from "../firebase/config";
import {
  getCachedOnboardingProfile,
  setCachedOnboardingProfile,
} from "./userService";

export default function useProjectChoices() {
  const navigate = useNavigate();
  const route = useRef(navigate);
  useEffect(() => {
    route.current = navigate;
  }, [navigate]);
  const [readThrough, setReadThrough] = useState(null);
  const user = auth.currentUser;
  const uid = user.uid;
  const [profile, setProfile] = useState(() => getCachedOnboardingProfile());
  const [chatName, setChatName] = useState("");
  const [choices, setChoices] = useState({});
  const [hiddenLikes, setHiddenLikes] = useState(null);
  const [data, setData] = useState({ requests: [], joined: [] });
  const { requests, joined } = data;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const fail = () => setFailed(true);
    let published = "";
    const stopChoices = onSnapshot(
      doc(db, "users", uid),
      { includeMetadataChanges: true },
      (snapshot) => {
        if (
          snapshot.exists() &&
          !snapshot.metadata.fromCache &&
          !snapshot.metadata.hasPendingWrites
        ) {
          const fields = memberFields(snapshot.data());
          const key = JSON.stringify(fields);
          if (key !== published) {
            published = key;
            publishMember(uid, fields).catch(() => {
              published = "";
            });
          }
        }
        const data = snapshot.data() || {};
        if (snapshot.exists())
          setProfile(setCachedOnboardingProfile(data, uid));
        setChatName(
          typeof data.chatName === "string"
            ? data.chatName.trim().slice(0, 40)
            : ""
        );
        setChoices(data.projectChoices || {});
        if (!snapshot.metadata.fromCache || snapshot.exists())
          setReadThrough(data.readThrough || {});
      },
      fail
    );
    const mine = query(
      collection(db, "requests"),
      or(where("ownerId", "==", uid), where("requesterId", "==", uid))
    );
    // Watch each referenced project once so deletion also retires its chat and requests.
    const subscriptions = new Map();
    const projects = new Map();
    let items = [];
    let departed = [];
    function publish() {
      const requests = items.filter(
        (r) =>
          r.status === "rejected" ||
          projects.get(r.projectId)?.ownerId === r.ownerId
      );
      const joined = requests
        .filter((r) => r.status === "accepted" && r.requesterId === uid)
        .map((r) => projects.get(r.projectId))
        .sort((a, b) => b.created - a.created);
      const missing = items.filter(
        (r) => projects.has(r.projectId) && !projects.get(r.projectId)
      );
      setHiddenLikes(
        new Set([...departed, ...missing.map((r) => r.projectId)])
      );
      setData({ requests, joined });
    }
    let ready = false;
    const stopRequests = onSnapshot(
      mine,
      { includeMetadataChanges: true },
      (snapshot) => {
        if (ready && snapshot.docChanges().length === 0) return;
        if (ready)
          for (const change of snapshot.docChanges()) {
            const r = change.doc.data();
            if (
              change.type === "added" &&
              r.ownerId === uid &&
              r.status === "pending"
            ) {
              requestAlert({ ...r, id: change.doc.id }, () =>
                route.current("/home", {
                  state: { tab: "home", requestId: change.doc.id },
                })
              );
            }
          }
        if (!ready && !snapshot.metadata.fromCache) {
          ready = true;
        }
        departed = snapshot.docs
          .filter(
            (d) =>
              d.get("status") === "departed" && d.get("requesterId") === uid
          )
          .map((d) => d.get("projectId"));
        items = snapshot.docs
          .map((d) => ({ ...d.data(), id: d.id }))
          .filter((r) => r.status !== "departed");
        const ids = new Set(
          items.filter((r) => r.status !== "rejected").map((r) => r.projectId)
        );
        for (const [id, stop] of subscriptions) {
          if (ids.has(id)) continue;
          stop();
          subscriptions.delete(id);
          projects.delete(id);
        }
        for (const id of ids) {
          if (subscriptions.has(id)) continue;
          subscriptions.set(
            id,
            onSnapshot(
              doc(db, "projects", id),
              (snap) => {
                if (snap.exists()) projects.set(id, projectFromDoc(snap));
                else projects.set(id, null);
                publish();
              },
              fail
            )
          );
        }
        publish();
      },
      fail
    );
    return () => {
      stopChoices();
      stopRequests();
      for (const stop of subscriptions.values()) stop();
    };
  }, [uid]);

  const outgoing = new Map(
    requests.filter((r) => r.requesterId === uid).map((r) => [r.projectId, r])
  );

  function choose(project, value) {
    const { id, title, ownerId, author } = project;
    const existing = outgoing.get(id);
    const batch = writeBatch(db);
    batch.set(
      doc(db, "users", uid),
      {
        uid,
        projectChoices: { [id]: value || deleteField() },
      },
      { merge: true }
    );

    // One request per project and applicant. Only pending requests can be withdrawn.
    if (value === "Liked" && !existing && ownerId !== uid) {
      const name =
        getCachedOnboardingProfile(uid).fullName ||
        user.displayName ||
        "Swipr member";
      const request = doc(db, "requests", id + "_" + uid);
      reserve(batch, "apply", request);
      batch.set(request, {
        projectId: id,
        title,
        ownerId,
        ownerName: author || "Project owner",
        requesterId: uid,
        requesterName: name.slice(0, 100),
        status: "pending",
        createdAt: serverTimestamp(),
      });
    } else if (value !== "Liked" && existing?.status === "pending") {
      batch.delete(doc(db, "requests", existing.id));
    }
    batch
      .commit()
      .catch(() =>
        toast.error("Couldn’t save your decision. Please try again.")
      );
  }

  const visibleChoices = Object.fromEntries(
    Object.entries(choices).filter(
      ([id, value]) => value !== "Liked" || !hiddenLikes?.has(id)
    )
  );
  return {
    profile,
    choicesReady: failed || (readThrough !== null && hiddenLikes !== null),
    joined,
    chatName,
    choices: visibleChoices,
    choose,
    readThrough,
    requests,
    outgoing,
    failed,
  };
}
