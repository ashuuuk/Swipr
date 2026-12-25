import { auth } from "../firebase/config";

// A saved history entry must not reopen setup after another login.
export function profileSession(user = auth.currentUser) {
  return user ? user.uid + ":" + user.metadata.lastSignInTime : null;
}

export async function sessionRoute(newAccountSession = null) {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) return "/auth";
  if (!user.emailVerified) return "/verify-email";
  return newAccountSession === profileSession(user) ? "/complete-profile" : "/home";
}
