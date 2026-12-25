import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase/config";

// Remove old, persistent copies of private profiles on upgrade.
try {
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith("swipr_onboarding_")) localStorage.removeItem(key);
  }
} catch { /* Storage may be disabled. */ }

let profile = {};
let owner;
onAuthStateChanged(auth, user => {
  if (!user || user.uid !== owner) profile = {};
  owner = user?.uid;
});

export function getCachedOnboardingProfile(uid = auth.currentUser?.uid) {
  return uid && uid === owner ? profile : {};
}

export function setCachedOnboardingProfile(data, uid = auth.currentUser?.uid) {
  if (!uid || uid !== auth.currentUser?.uid) return data;
  profile = {...getCachedOnboardingProfile(uid), ...data};
  owner = uid;
  return profile;
}

export async function loadUserProfile() {
  const user = auth.currentUser;
  const cached = getCachedOnboardingProfile(user?.uid);

  if (!user) return cached;

  try {
    const snap = await getDoc(doc(db, "users", user.uid));
    if (snap.exists()) {
      const remote = snap.data();
      return setCachedOnboardingProfile(remote, user.uid);
    }
  } catch (error) {
    console.warn("Could not fetch profile from Firestore:", error.message);
  }

  return {
    fullName: user.displayName || "",
    email: user.email || "",
    ...cached,
  };
}

export async function saveUserProfilePatch(patch, { requireSync = false } = {}) {
  const user = auth.currentUser;
  const localData = requireSync ? null : setCachedOnboardingProfile(patch, user?.uid);

  if (!user) {
    if (requireSync) throw new Error("Sign in to save your profile.");
    return { savedLocally: true, syncedToCloud: false, data: localData };
  }

  const syncPromise = setDoc(
    doc(db, "users", user.uid),
    {
      uid: user.uid,
      ...patch,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  )
    .then(() => ({ syncedToCloud: true }))
    .catch((error) => {
      if (requireSync) throw error;
      console.warn("Could not sync profile to Firestore:", error.message);
      return { syncedToCloud: false };
    });

  if (requireSync) {
    await syncPromise;
    return { syncedToCloud: true, data: setCachedOnboardingProfile(patch, user.uid) };
  }

  const { syncedToCloud } = await Promise.race([
    syncPromise,
    new Promise((resolve) =>
      setTimeout(() => resolve({ syncedToCloud: false }), 1200)
    ),
  ]);

  return { savedLocally: true, syncedToCloud, data: localData };
}
