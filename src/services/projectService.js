import { reserve } from "./limits";
import { membership } from "./memberProfile";
import { doc, runTransaction, writeBatch, collection, onSnapshot, query, serverTimestamp, where } from "firebase/firestore";
import { auth, db } from "../firebase/config";

export async function createProject(project) {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("Sign in to create a project.");
  }

  const reference = doc(collection(db, "projects"));
  const batch = writeBatch(db);
  reserve(batch,"post",reference);
  batch.set(reference, {
    ...project,
    filled: 0,
    ownerId: user.uid,
    ownerName: user.displayName || "",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  await batch.commit();
  return reference.id;
}
export function subscribeToProjects(onProjects, onError) {
  const uid = auth.currentUser.uid;
  const listings = query(collection(db, "projects"), where("ownerId", "==", uid));
  return onSnapshot(listings, snapshot => {
    const projects = snapshot.docs.map(projectFromDoc);
    onProjects(projects.filter(p => p.title).sort((a, b) => b.created - a.created));
  }, onError);
}

export function acceptRequest(request) {
  const project = doc(db,"projects",request.projectId);
  return runTransaction(db, async transaction => {
    const {capacity,filled,status} = (await transaction.get(project)).data();
    if (status==="completed") throw new Error("Project completed");
    if (capacity != null) {
      if (filled >= capacity) throw new Error("Team full");
      transaction.update(project,{filled:filled+1});
      // Keep the request ID out of the publicly readable project.
      transaction.set(doc(project,"private","allocation"),{requestId:request.id});
    }
    transaction.set(membership(request),{joined:true});
    transaction.update(doc(db,"requests",request.id),{status:"accepted"});
  });
}


export function projectFromDoc(doc) {
  const uid = auth.currentUser.uid;
  const data = doc.data({ serverTimestamps: "estimate" });
  const string = value => typeof value === "string" ? value : "";
  const list = value => Array.isArray(value) ? value.map(string).filter(Boolean) : [];
  return {
    id: doc.id,
    ownerId: data.ownerId,
    status: string(data.status),
    title: string(data.title),
    summary: string(data.summary),
    capacity: Number.isSafeInteger(data.capacity) ? data.capacity : null,
    filled: data.filled ?? 0,
    full: data.capacity != null && data.filled >= data.capacity,
    description: string(data.description),
    stage: string(data.stage),
    projectType: string(data.projectType),
    roles: list(data.rolesNeeded),
    tags: list(data.tags),
    author: data.ownerId === uid ? "You" : string(data.ownerName),
    created: data.createdAt?.toMillis?.() ?? 0,
  };
}

export function deleteProject(id, confirmation) {
  const ref = doc(db,"projects",id);
  return runTransaction(db, async transaction=>{
    const project = await transaction.get(ref);
    if (!project.exists() || project.get("ownerId")!==auth.currentUser.uid ||
        !confirmation || project.get("title")!==confirmation) {
      throw new Error("Project changed");
    }
    transaction.delete(ref);
  });
}

export function endMembership(request) {
  const project = doc(db,"projects",request.projectId);
  const pair = doc(db,"requests",request.id);
  return runTransaction(db, async transaction=>{
    const current = await transaction.get(pair);
    if (current.get("status")!=="accepted") throw new Error("Membership changed");
    const listing = await transaction.get(project);
    if (listing.get("capacity")!=null) {
      transaction.update(project,{filled:listing.get("filled")-1});
      transaction.set(doc(project,"private","allocation"),{requestId:request.id});
    }
    transaction.update(pair,{status:"departed"});
    transaction.delete(membership(request));
  });
}
