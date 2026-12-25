import {doc, serverTimestamp} from "firebase/firestore";
import {auth, db} from "../firebase/config";

export function reserve(batch, action, target) {
  batch.set(doc(db,"limits",auth.currentUser.uid,"actions",action), {
    at: serverTimestamp(), target
  });
}
