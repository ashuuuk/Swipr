import { collection, doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../firebase/config";

const receipt = (threadId, uid) => doc(db,"rooms",threadId,"receipts",uid);

export function acknowledge(threadId, uid, field, timestamp) {
  return setDoc(receipt(threadId,uid),{[field]:timestamp},{merge:true});
}

export function subscribeReceipts(threadId, uid, update) {
  return onSnapshot(collection(db,"rooms",threadId,"receipts"), snap=>{
    const read = snap.docs.reduce((latest,d)=>d.id!==uid && (!latest || d.get("read")>latest) ? d.get("read") : latest,null);
    update({read,people:new Map(snap.docs.map(d=>[d.id,d.data()]))});
  },
    error=>console.warn("Receipt sync unavailable",error.code));
}

export function messageStatus(createdAt, receipt) {
  if (!createdAt) return "Sending";
  if (receipt.read && receipt.read >= createdAt) return "Read";
  return "Sent";
}
