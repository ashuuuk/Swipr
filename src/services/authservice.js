import { auth, db } from "../firebase/config";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updateProfile,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  GoogleAuthProvider,
  getAdditionalUserInfo,
  signInWithPopup,
} from "firebase/auth";
async function recordAgreement({uid}) {
  await setDoc(doc(db,"users",uid), {
    uid, termsVersion:"2026-12-25", termsAcceptedAt:serverTimestamp()
  }, {merge:true});
}
const googleProvider = new GoogleAuthProvider();




// -----------------------------
// SIGN UP
// -----------------------------
export async function signUp(email, password, fullName) {
  const userCredential = await createUserWithEmailAndPassword(
    auth,
    email,
    password
  );

  await recordAgreement(userCredential.user);
  await updateProfile(userCredential.user, { displayName: fullName });
  await sendEmailVerification(userCredential.user);

  return userCredential.user;
}
export async function signInWithGoogle() {
  const result = await signInWithPopup(auth, googleProvider);
  const isNew = getAdditionalUserInfo(result)?.isNewUser === true;
  if (isNew) await recordAgreement(result.user);
  return {user:result.user,isNew};
}
// -----------------------------
// LOGIN
// -----------------------------
export async function login(email, password) {
  const userCredential = await signInWithEmailAndPassword(
    auth,
    email,
    password
  );

  return userCredential.user;
}

// -----------------------------
// LOGOUT
// -----------------------------
export async function logout() {
  await signOut(auth);
}

// -----------------------------
// RESET PASSWORD
// -----------------------------
export async function resetPassword(email) {
  await sendPasswordResetEmail(auth, email);
}