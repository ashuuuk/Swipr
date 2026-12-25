import { useEffect, useState } from "react";
import { collection, doc, limit, onSnapshot, orderBy, query, runTransaction, serverTimestamp, setDoc } from "firebase/firestore";
import { signOut } from "firebase/auth";
import toast from "react-hot-toast";
import { auth, db } from "../firebase/config";
import { SecurityContext } from "../services/securityContext";

export function SecurityProvider({user, children}) {
  const [activity,setActivity] = useState(null);
  useEffect(()=>{
    let active=true;
    const stops=[];
    const failed=()=>{ if(active) setActivity({error:true}); };
    user.getIdTokenResult().then(({claims})=>{
      if (!active) return;
      const time=Number(claims.auth_time);
      const account=doc(db,"security",user.uid);
      const events=collection(account,"logins");
      const entry=doc(events,String(time));
      stops.push(onSnapshot(account,snap=>{
        if (snap.metadata.hasPendingWrites) return;
        if (snap.data()?.revokedAt?.toMillis() >= time*1000 && auth.currentUser===user) {
          signOut(auth).catch(failed);
        }
      },failed));
      const device=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)?"Mobile":"Desktop";
      runTransaction(db,async tx=>{
        if (!(await tx.get(entry)).exists()) tx.set(entry,{time,device});
      }).catch(failed);
      let last=time;
      stops.push(onSnapshot(query(events,orderBy("time","desc"),limit(8)),snap=>{
        if (snap.metadata.fromCache) return;
        const rows=snap.docs.map(d=>d.data());
        if (rows[0]?.time>last) {
          last=rows[0].time;
          toast("Another sign-in was detected. Review Security in Profile settings.",{duration:10000});
        }
        setActivity({time,rows});
      },failed));
    }).catch(failed);
    return ()=>{active=false;stops.forEach(stop=>stop());};
  },[user]);
  return <SecurityContext.Provider value={activity}>{children}</SecurityContext.Provider>;
}

export default function AccountSecurity() {
  const [busy,setBusy]=useState(false);
  async function revoke() {
    if (!confirm("End Swipr database access for all current sessions, including this one? You will need to sign in again.")) return;
    setBusy(true);
    try {
      const user=auth.currentUser;
      await setDoc(doc(db,"security",user.uid),{revokedAt:serverTimestamp()});
      if (auth.currentUser===user) await signOut(auth);
    } catch {
      toast.error("Could not confirm sign-out. Check your connection and retry.");
      setBusy(false);
    }
  }
  return <details style={{marginTop:20}}>
    <summary style={{cursor:"pointer",fontWeight:700}}>Security and recent sign-ins</summary>
    <SecurityContext.Consumer>{activity=><div style={{marginBlock:12}}>
      {!activity ? "Checking activity…" : activity.error ? "Sign-in history unavailable." :
        activity.rows.map(row=><p key={row.time} style={{marginBlock:8,fontSize:14}}>
          {row.device} · {new Date(row.time*1000).toLocaleString()}
          {activity.time===row.time?" · This sign-in":""}
        </p>)}
    </div>}</SecurityContext.Consumer>
    <p>These are recent sign-ins, including sessions that may have ended. If you see unfamiliar activity, reset your password and end all sessions.</p>
    <button className="settingsLogout" type="button" disabled={busy} onClick={revoke}>
      {busy?"Signing out…":"Sign out on all devices"}
    </button>
  </details>;
}
