import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/config";

const key = uid => "swipr-appearance:" + uid;
const data = document.documentElement.dataset;

export function remembersAppearance() {
  try { return Boolean(auth.currentUser && localStorage.getItem(key(auth.currentUser.uid))); }
  catch { return false; }
}

export function saveAppearance(remember = remembersAppearance()) {
  if (!auth.currentUser) return;
  try {
    if (!remember) return localStorage.removeItem(key(auth.currentUser.uid));
    localStorage.setItem(key(auth.currentUser.uid), JSON.stringify({
      mode:data.theme, app:data.swiprApp, chat:data.chatChoice
    }));
  } catch { /* Keep the current selection in memory when storage is unavailable. */ }
}

onAuthStateChanged(auth, user => {
  let saved;
  try {
    if (user) saved = JSON.parse(localStorage.getItem(key(user.uid)));
  } catch { /* Use Light when storage is unavailable. */ }
  data.theme = saved?.mode === "dark" ? "dark" : "light";
  data.chatChoice = saved?.chat || "inherit";
  if (saved?.app) data.swiprApp = saved.app;
  else delete data.swiprApp;
});
