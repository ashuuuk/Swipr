import { ArrowLeft, ChevronRight, CheckCircle2, Layers, Users } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase/config";
import toast from "react-hot-toast";
import { TeamProgress } from "./ProjectDetails";
import { MembershipAction, Requests } from "./Collaborations";
import { useEffect, useRef, useState } from "react";
import { deleteProject, subscribeToProjects } from "../services/projectService";
import styles from "./Home.module.css";

export default function ProjectFeed({ onCreate, onExplore, requests, openChat }) {
  const navigate = useNavigate();
  const {state} = useLocation();
  const [saving,setSaving] = useState(false);
  const [projects, setProjects] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!failed) return subscribeToProjects(setProjects, () => setFailed(true));
  }, [failed]);

  if (failed) return (
    <div role="alert" className={styles.listing}>
      Couldn’t load projects.
      <button onClick={() => { setProjects(null); setFailed(false); }}>Try again</button>
    </div>
  );
  if (!projects) return <p role="status">Loading projects…</p>;
  const id = state?.projectId || requests.find(r=>r.id===state?.requestId)?.projectId;
  const selected = projects.find(p=>p.id===id);
  function showList(completed) {
    navigate("/home",{replace:true,state:{tab:"home",completed}});
    window.scrollTo(0,0);
  }
  if (selected) {
    const done = selected.status==="completed";
    const team = requests.filter(r=>r.projectId===id);
    const joined = team.filter(r=>r.status==="accepted").length;
    async function toggleStatus() {
      setSaving(true);
      try {
        await updateDoc(doc(db,"projects",id),{status:done?"open":"completed",updatedAt:serverTimestamp()});
        toast.success(done?"Project reopened":"Project completed");
      } catch { toast.error("Couldn’t change the project status. Please try again."); }
      finally { setSaving(false); }
    }
    return <div className={styles.feed}>
      <button className={styles.backLink} onClick={()=>showList(done)}><ArrowLeft size={16}/> {done?"Completed":"Active"} projects</button>
      <article className={styles.listing}>
        <small>{[selected.projectType,done?"Completed":selected.stage].filter(Boolean).join(" · ")}</small>
        <h3>{selected.title}</h3>
        <p>{selected.summary}</p>
        {selected.capacity ? <TeamProgress project={selected} ownerView/> :
          <p><Users size={16}/> {joined} joined · No team limit set</p>}
        <Requests completed={done} full={selected.full} items={team} openChat={openChat}/>
        <Overview project={selected}/>
        <button className={styles.statusAction} disabled={saving} onClick={toggleStatus}>
          {done?"Reopen project":"Mark as completed"}
        </button>
        <DeleteProject key={selected.id} project={selected} disabled={saving} onDeleted={()=>showList(done)}/>
      </article>
    </div>;
  }
  const completed = !!state?.completed;
  const active = projects.filter(p=>p.status!=="completed");
  const finished = projects.filter(p=>p.status==="completed");
  const visible = completed ? finished : active;
  return <div className={styles.feed}>
    <div className={styles.categories} role="group" aria-label="Project status">
      <button aria-pressed={!completed} onClick={()=>showList(false)}><Layers size={17}/>Active projects <span>{active.length}</span></button>
      <button aria-pressed={completed} onClick={()=>showList(true)}><CheckCircle2 size={17}/>Completed projects <span>{finished.length}</span></button>
    </div>
    {!visible.length && <div className={styles.listing}>
      <p>{completed?"Projects you mark as completed will appear here.":"No active projects yet."}</p>
      {!completed && <button onClick={onCreate}>{projects.length?"Create project":"Create your first project"}</button>}
    </div>}
    <div className={styles.miniGrid}>
      {visible.map(p=>{
        const pending=requests.filter(r=>r.projectId===p.id && r.status==="pending").length;
        return <MiniProject key={p.id} project={p} pending={pending} onClick={()=>{
          navigate("/home",{state:{tab:"home",projectId:p.id}});
          window.scrollTo(0,0);
        }}/>;
      })}
    </div>
    <button className={styles.backLink} onClick={onExplore}>Explore other projects <ChevronRight size={16}/></button>
  </div>;
}

function Overview({project}) {
  return <>
        {project.description && <><h4 className={styles.overview}>Project overview</h4>
          <p className={styles.description}>{project.description}</p></>}
        {!!project.roles.length && <p><strong>Roles</strong> {project.roles.join(", ")}</p>}
        {!!project.tags.length && <small>{project.tags.join(" · ")}</small>}
  </>;
}

function MiniProject({project,pending=0,onClick}) {
  return <button className={styles.miniProject} onClick={onClick}>
    <small>{project.projectType}</small>
    <strong>{project.title}</strong>
    <span>{project.status==="completed"?"Completed":project.stage || "Active"}</span>
    {!!pending && <b className={styles.badge} aria-label={pending+" pending "+(pending===1?"request":"requests")}>{pending}</b>}
    <ChevronRight aria-hidden="true" size={18}/>
  </button>;
}

export function JoinedProjects({projects,openChat,requests}) {
  const [id,setId]=useState(null);
  const project=projects.find(p=>p.id===id);
  const pair=requests.find(r=>r.projectId===id && r.status==="accepted");
  const dialog=useRef(null);
  useEffect(()=>{
    if (project && !dialog.current.open) dialog.current.showModal();
    if (!project) dialog.current.close();
  },[project]);
  return <>
    {!projects.length && <p>Projects you join will appear here.</p>}
    <div className={styles.miniGrid}>
      {projects.map(p=><MiniProject key={p.id} project={p} onClick={()=>setId(p.id)}/>)}
    </div>
    <dialog ref={dialog} className={styles.projectDialog} aria-label="Collaboration details" onClose={()=>setId(null)}>
      {project && <article className={styles.listing}>
        <small>{project.projectType} · {project.status==="completed"?"Completed":project.stage}</small>
        <h3>{project.title}</h3>
        <small>By {project.author || "Project owner"}</small>
        <p>{project.summary}</p>
        <TeamProgress project={project} ownerView/>
        <Overview project={project}/>
        {pair && <MembershipAction request={pair} leave/>}
        <div className={styles.dialogActions}>
          <button onClick={()=>dialog.current.close()}>Close</button>
          <button onClick={()=>openChat(project.id)}>Open group chat</button>
        </div>
      </article>}
    </dialog>
  </>;
}

function DeleteProject({project,disabled,onDeleted}) {
  const dialog=useRef(null);
  const [name,setName]=useState("");
  const [busy,setBusy]=useState(false);
  const matches=name===project.title && !!name;
  async function confirm(event) {
    event.preventDefault();
    if (busy || !matches) return;
    setBusy(true);
    try {
      await deleteProject(project.id,name);
      toast.success("Project deleted");
      onDeleted();
    } catch {
      toast.error("Couldn’t delete this project. Check the name and try again.");
      setBusy(false);
    }
  }
  return <>
    <button className={styles.deleteLink} disabled={disabled} onClick={()=>{setName("");dialog.current.showModal();}}>Delete project</button>
    <dialog ref={dialog} className={styles.projectDialog} aria-label="Delete project" onCancel={e=>{if(busy)e.preventDefault();}}>
      <form className={styles.listing} onSubmit={confirm}>
        <h3>Delete this project?</h3>
        <p>This permanently removes the project and closes access to its group chat for everyone. Stored messages are retained.</p>
        <label>Type <strong>{project.title}</strong> to confirm
          <input autoComplete="off" spellCheck={false} disabled={busy} value={name} onChange={e=>setName(e.target.value)}/>
        </label>
        <div className={styles.dialogActions}>
          <button type="button" disabled={busy} onClick={()=>dialog.current.close()}>Cancel</button>
          <button type="submit" disabled={busy || !matches}>{busy?"Deleting…":"Delete permanently"}</button>
        </div>
      </form>
    </dialog>
  </>;
}
