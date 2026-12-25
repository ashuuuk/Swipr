import { doc, setDoc } from "firebase/firestore";
import { db } from "../firebase/config";

export function memberFields(data) {
  const text = value => typeof value === "string" ? value : "";
  const links = data.socials || {};
  return {
    fullName:text(data.fullName), username:text(data.username), bio:text(data.bio),
    interests:Array.isArray(data.interests) ? data.interests.filter(i=>typeof i==="string") : [],
    linkedin:text(links.linkedin), github:text(links.github), instagram:text(links.instagram)
  };
}

// Existing users publish only the member-facing fields when they return.
export function publishMember(uid, fields) {
  return setDoc(doc(db,"members",uid),fields);
}

export function membership(pair) {
  return doc(db,"members",pair.requesterId,"projects",pair.projectId);
}
