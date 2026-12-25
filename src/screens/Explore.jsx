import MemberLink from "../components/profile/MemberLink";
import { TeamProgress } from "./ProjectDetails";
import toast from "react-hot-toast";
import { auth } from "../firebase/config";
import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { ChevronDown, Heart, RotateCcw, Star, X } from "lucide-react";
import useFeed from "../services/useFeed";
import {PROJECT_TYPES} from "../data/projectTypes";
import s from "./Explore.module.css";

function ProjectCard({project, decide, choice, setMoving, searchable}) {
  const {title, author: creator, projectType: domain, summary: description} = project;
  const [expanded,setExpanded] = useState(false);
  const dialog = useRef(null);
  useEffect(()=>{
    if (!expanded) return;
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  },[expanded]);
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const [exit, setExit] = useState(null);
  const rotate = useTransform(x, [-210, 0, 210], [-17, 0, 17]);

  function dismiss(value) {
    if (exit) return;
    if (value==="Liked" && project.full) return toast("This team is full.");
    if (reduce || (!expanded && (searchable || !window.matchMedia("(max-width: 859px)").matches))) {
      setExpanded(false);
      decide(value);
      return;
    }
    setMoving(project);
    decide(value);
    setExit(value);
    const direction = value === "Liked" ? 1 : value === "Passed" ? -1 : 0;
    animate(x, direction * Math.max(210, Math.abs(x.get()) + 96), {
      duration: 0.32, ease: "easeOut",
    });
  }

  const like = useTransform(x, [6, 60], [0, 1]);
  const pass = useTransform(x, [-60, -6], [1, 0]);
  const size = useTransform(x, [-60, 0, 60], [1, 0.65, 1]);
  const card = (
    <motion.article style={{x, rotate: reduce ? 0 : rotate, originY: 0.82}} className={s.card} data-domain={domain} drag={exit ? false : "x"} dragConstraints={{left:0,right:0}}
      dragElastic={0.7} dragMomentum={false}
      onDragEnd={(_, {offset}) => {
        if (Math.abs(offset.x) > 85 && Math.abs(offset.x) > Math.abs(offset.y)) dismiss(offset.x > 0 ? "Liked" : "Passed");
      }}
      initial={reduce ? false : {opacity:0, y:8, scale:expanded ? 0.93 : 1}}
      animate={exit ? {opacity:0, scale:0.94, y:8} : {opacity:1,scale:1,y:0}}
      transition={{duration:reduce ? 0 : exit ? 0.32 : 0.18, ease:exit ? "easeIn" : "easeOut"}}
      onAnimationComplete={() => { if (exit) {
        setExpanded(false);
        setMoving(null);
        setExit(null);
        x.set(0);
      } }}>
      <motion.span aria-hidden="true" className={s.like}
        style={{opacity:like, scale:reduce ? 1 : size}}>
        <Heart size={46} fill="currentColor" />
      </motion.span>
      <motion.span aria-hidden="true" className={s.pass}
        style={{opacity:pass, scale:reduce ? 1 : size}}>
        <X size={52} strokeWidth={4} />
      </motion.span>
      <div className={s.info}>
        <span className={s.domain}>{domain}</span>
        <h2>{title}</h2>
        <div className={s.meta}>By <MemberLink uid={project.ownerId} name={creator}/></div>
        <p>{description}</p>
        <TeamProgress project={project}/>
        {expanded ? <div className={s.longText}>
          <h3>About the project</h3>
          <p>{project.description}</p>
          {project.stage && <p><strong>Stage</strong> · {project.stage}</p>}
          {!!project.roles.length && <p><strong>Looking for</strong> · {project.roles.join(", ")}</p>}
          {!!project.tags.length && <p>{project.tags.join(" · ")}</p>}
        </div> : project.description && <button className={s.read} onClick={()=>setExpanded(true)}>Read more</button>}
      </div>
      <div className={s.actions}>
        {[[X,"Passed","Pass"],[Star,"Saved","Save"],[Heart,"Liked","Like"]].map(([Icon,value,label]) =>
          <button disabled={value==="Liked" && project.full} key={label} aria-label={label+" "+title} title={label} aria-pressed={choice===value}
            onClick={() => dismiss(value)}><Icon size={23} fill={value==="Passed"?"none":"currentColor"} strokeWidth={3}/></button>)}
      </div>
    </motion.article>
  );
  if (!expanded) return card;
  return <dialog ref={dialog} className={s.expanded} aria-label={title}
    onCancel={e=>{if(exit)e.preventDefault();else setExpanded(false);}} onClick={e=>{if(e.target===e.currentTarget && !exit)setExpanded(false);}}>
    {card}
    <button disabled={!!exit} className={s.close} aria-label="Close details" onClick={()=>setExpanded(false)}><X size={20}/></button>
  </dialog>;
}

export default function Explore({choicesReady, choices, choose, likes, outgoing, onExplore, openChat}) {
  const [expandedId,setExpandedId]=useState(null);
  const [tab,setTab] = useState("For you");
  const [history,setHistory] = useState([]);
  const [moving,setMoving] = useState(null);
  const [search,setSearch] = useState("");
  const {projects,failed,retry,loading,more,loadMore}=useFeed(tab,likes,choices,choicesReady);
  const available=projects.filter(p=>p.ownerId!==auth.currentUser.uid && (likes
    ? choices[p.id]==="Liked"
    : choices[p.id]!=="Liked" || moving?.id===p.id));
  const domains = [...new Set([...PROJECT_TYPES,...projects.map(p=>p.projectType)])];
  const visible = likes ? available : available.filter(p => {
    if (moving?.id === p.id) return true;
    if (tab === "Saved") return choices[p.id] === "Saved";
    if (tab === "Search") {
      const text = [p.title,p.summary,p.description,p.projectType,p.author,...p.roles,...p.tags].join(" ").toLowerCase();
      return search.trim().toLowerCase().split(/\s+/).every(term=>text.includes(term));
    }
    return !choices[p.id] && (tab === "For you" || tab === p.projectType);
  });

  const needsPage=choicesReady && more && !loading && !visible.length && !moving;
  useEffect(()=>{
    if(!needsPage)return;
    const timer=setTimeout(loadMore,tab==="Search"?350:50);
    return ()=>clearTimeout(timer);
  },[needsPage,loadMore,tab,search]);
  if(failed)return <p role="alert">Couldn’t load projects. <button onClick={retry}>Retry</button></p>;

  function undo() {
    const [project,previous] = history.at(-1);
    choose(project,previous);
    setHistory(h=>h.slice(0,-1));
  }

  return <section className={s.explore}>
    <header><h1>{likes ? "Likes" : "Explore"}</h1>

      {!likes && <button disabled={!history.length || !!moving} aria-label="Undo last action" onClick={undo}><RotateCcw size={18}/></button>}
    </header>
    {!likes && <small>Swipe right or tap the heart to send a collaboration request.</small>}
    {!likes && <nav aria-label="Explore filters" className={s.tabs}>
      {["For you","Saved","Search",...domains].map(t =>
        <button key={t} disabled={!!moving} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}
    </nav>}
    {!likes && tab==="Search" && <input className={s.search} type="search" aria-label="Search projects" placeholder="Search projects, roles or tags" value={search} onChange={e=>setSearch(e.target.value)}/>}
    <div className={likes ? s.likesGrid : tab==="Search" ? s.collection : s.grid} aria-live="polite">
      {visible.map(p=>likes ? <LikedCard key={p.id} project={p} request={outgoing.get(p.id)}
        expanded={expandedId===p.id} toggle={()=>setExpandedId(expandedId===p.id?null:p.id)}
        choose={choose} openChat={openChat}/> : <ProjectCard searchable={tab==="Search"} setMoving={setMoving} key={tab+p.id} project={p} choice={choices[p.id]}
        decide={value=>{
          setHistory(h=>[...h,[p,choices[p.id]]]);
          choose(p,choices[p.id]===value ? null : value);

        }}/>)}
      {!visible.length && choicesReady && !loading && !more && <div className={s.empty}>
        <h2>{likes ? "No liked projects yet" : !projects.length ? "No open projects from other builders yet" : tab==="Saved" ? "No saved projects yet" : tab==="Search" ? "No matches" : "You’re all caught up"}</h2>
        {likes && <p>Swipe right on a project in Explore to keep it here.</p>}
        {(likes || tab!=="For you") && <button onClick={likes ? onExplore : ()=>setTab("For you")}>Browse projects</button>}
      </div>}
    </div>
    {(!choicesReady || loading || needsPage) && <p role="status">Loading projects…</p>}
    {more && !needsPage && <button type="button" className={s.more} onClick={loadMore}>
      {tab==="Search" && search.trim()?"Search more projects":"Load more projects"}
    </button>}
  </section>;
}

function LikedCard({project:p,request,expanded,toggle,choose,openChat}) {
  const status={pending:"Request pending",accepted:"Accepted",rejected:"Request declined"}[request?.status];
  return <article className={s.liked}>
    <button type="button" className={s.likeToggle} aria-expanded={expanded} onClick={toggle}>
      <small>{p.projectType}</small>
      <strong>{p.title}</strong>
      <span>{status || p.stage || "Liked"}</span>
      <ChevronDown size={19} aria-hidden="true"/>
    </button>
    {expanded && <div className={s.likeDetails}>
      <div className={s.meta}>By <MemberLink uid={p.ownerId} name={p.author}/></div>
      <TeamProgress project={p}/>
      <p>{p.summary}</p>
      {p.description && <p>{p.description}</p>}
      {!!p.roles.length && <p>Looking for · {p.roles.join(", ")}</p>}
      {!!p.tags.length && <p>{p.tags.join(" · ")}</p>}
      <div className={s.likeActions}>
        {request?.status==="accepted" && <button onClick={()=>openChat(request.id)}>Open chat</button>}
        {!request && !p.full && <button onClick={()=>choose(p,"Liked")}>Send request</button>}
        <button onClick={()=>{toggle();choose(p,null);}}><Heart size={16} fill="currentColor"/> Remove like</button>
      </div>
    </div>}
  </article>;
}
