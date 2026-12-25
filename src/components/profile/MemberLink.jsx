import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { collection, doc, getDoc, onSnapshot, query, where } from "firebase/firestore";
import { X, ExternalLink } from "lucide-react";
import { FaGithub, FaInstagram, FaLinkedin } from "react-icons/fa";
import { db } from "../../firebase/config";
import { normalizeGitHub, normalizeInstagram, normalizeLinkedIn } from "../../utils/socialLinks";
import s from "./MemberLink.module.css";

const networks = [
  ["linkedin","LinkedIn",FaLinkedin,normalizeLinkedIn],
  ["github","GitHub",FaGithub,normalizeGitHub],
  ["instagram","Instagram",FaInstagram,normalizeInstagram]
];

function MemberProfile({uid,name,close}) {
  const dialog = useRef(null);
  const [profile,setProfile] = useState(null);
  const [owned,setOwned] = useState(null);
  const [joined,setJoined] = useState(null);
  const [failed,setFailed] = useState(false);
  useEffect(()=>{
    const element = dialog.current;
    element.showModal();
    const fail = ()=>setFailed(true);
    const stopProfile = onSnapshot(doc(db,"members",uid),snap=>setProfile(snap.data() || {}),fail);
    const stopOwned = onSnapshot(query(collection(db,"projects"),where("ownerId","==",uid)),
      snap=>setOwned(snap.docs.map(d=>({...d.data(),id:d.id,role:"Creator"}))),fail);
    let revision=0;
    const stopJoined = onSnapshot(collection(db,"members",uid,"projects"),async snap=>{
      const version=++revision;
      try {
        const docs = await Promise.all(snap.docs.map(d=>getDoc(doc(db,"projects",d.id))));
        if (revision===version) setJoined(docs.filter(d=>d.exists() && d.get("ownerId")!==uid)
          .map(d=>({...d.data(),id:d.id,role:"Collaborator"})));
      } catch { fail(); }
    },fail);
    return ()=>{ revision++; stopProfile(); stopOwned(); stopJoined(); element.close(); };
  },[uid]);

  const display = profile?.fullName || name || "Swipr member";
  const projects = [...(owned || []),...(joined || [])].filter(p=>p.status==="open");
  return <dialog ref={dialog} aria-label="Member profile" className={s.sheet}
    onClose={event=>event.stopPropagation()} onCancel={event=>{event.stopPropagation();close();}} onPointerDown={e=>e.stopPropagation()}
    onClick={e=>{e.stopPropagation();if(e.target===e.currentTarget)close();}}>
    <div className={s.content}>
      <button type="button" className={s.close} aria-label="Close profile" onClick={close}><X size={20}/></button>
      <div className={s.initials}>{display.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase()}</div>
      <h2>{display}</h2>
      {profile?.username && <small>@{profile.username}</small>}
      {failed && <p role="alert">Some profile information couldn’t load.</p>}
      {!profile && !failed && <p role="status">Loading profile…</p>}
      {profile && <>
        <p>{profile.bio || "No bio yet."}</p>
        <div className={s.links}>
          {networks.map(([key,label,Icon,normalize])=>{
            const {url}=normalize(profile[key]);
            return url && <a key={key} href={url} target="_blank" rel="noopener noreferrer">
              <Icon/>{label}<ExternalLink size={12}/>
            </a>;
          })}
        </div>
        <h3>Interests</h3>
        <div className={s.tags}>
          {profile.interests?.filter(i=>typeof i==="string").map(i=><span key={i}>{i}</span>)}
          {!profile.interests?.length && <small>No interests shared yet.</small>}
        </div>
      </>}
      <h3>Current projects</h3>
      {projects.map(project=><details className={s.project} key={project.id}>
        <summary>{project.title}<small>{project.role} · {project.projectType}</small></summary>
        <p>{project.summary}</p>
        {project.description && <p>{project.description}</p>}
      </details>)}
      {!failed && (!owned || !joined) && <small>Loading projects…</small>}
      {!projects.length && owned && joined && <small>No current projects.</small>}
    </div>
  </dialog>;
}

export default function MemberLink({uid,name,children}) {
  const [open,setOpen] = useState(false);
  return <>
    <button type="button" className={s.name} aria-haspopup="dialog" onPointerDown={e=>e.stopPropagation()}
      onClick={e=>{e.stopPropagation();setOpen(true);}}>{children || name || "Swipr member"}</button>
    {open && createPortal(<MemberProfile key={uid} uid={uid} name={name} close={()=>setOpen(false)}/>,document.body)}
  </>;
}
