import { recentChat } from "../services/feedQueries";
import { commitMessage } from "../services/chatWrite";
import { adjustTags } from "./mentionText";
import MemberLink from "../components/profile/MemberLink";
import { messageStatus, subscribeReceipts } from "../services/receipts";
import useTyping from "../services/useTyping";
import { acceptRequest, endMembership } from "../services/projectService";
import { useLocation } from "react-router-dom";
import { Search, Check, CheckCheck, Users, History, ImagePlus, Phone, X } from "lucide-react";
import { preparePhoto } from "../services/chatPhoto";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FieldPath, deleteField, getCountFromServer, where, runTransaction, writeBatch, limitToLast, collection, doc, onSnapshot, orderBy, query, updateDoc } from "firebase/firestore";
import toast from "react-hot-toast";
import { auth, db } from "../firebase/config";
import s from "./Collaborations.module.css";

export function MembershipAction({request,leave=false}) {
  const dialog=useRef(null);
  const [busy,setBusy]=useState(false);
  const action=leave?"Leave project":"Remove";
  async function confirm() {
    setBusy(true);
    try {
      await endMembership(request);
      toast.success(leave?"You left the project":"Collaborator removed");
    } catch {
      toast.error("Couldn’t update membership. Please try again.");
      setBusy(false);
    }
  }
  return <>
    <button type="button" className={s.remove} aria-label={leave?action:"Remove "+request.requesterName}
      onClick={()=>dialog.current.showModal()}>{action}</button>
    <dialog ref={dialog} className={s.confirm} aria-label="Confirm membership change"
      onClose={e=>e.stopPropagation()} onCancel={e=>{if(busy)e.preventDefault();}}>
      <h3>{leave?"Leave "+request.title+"?":"Remove "+request.requesterName+"?"}</h3>
      <p>{leave?"You":request.requesterName} will lose group chat access immediately. This frees a team spot. Rejoining requires a new request and approval.</p>
      <div className={s.row}>
        <button type="button" className={s.secondary} disabled={busy} onClick={()=>dialog.current.close()}>Cancel</button>
        <button type="button" disabled={busy} onClick={confirm}>{leave?"Confirm leave":"Confirm removal"}</button>
      </div>
    </dialog>
  </>;
}

export function Requests({items, openChat, full, completed}) {
  const location = useLocation();
  useEffect(()=>{
    const id=location.state?.requestId;
    if (id && items.some(r=>r.id===id)) document.getElementById("request-"+id)?.scrollIntoView({block:"center"});
  },[location.key,location.state,items]);
  const [busy,setBusy] = useState(null);
  async function respond(request,status) {
    const {id} = request;
    setBusy(id);
    try {
      if (status==="accepted") await acceptRequest(request);
      else await updateDoc(doc(db,"requests",id),{status});
      toast.success(status === "accepted" ? "Accepted. Chat is open." : "Request declined.");
    } catch (error) {
      toast.error(error.message==="Team full" ? "This team is full." : "Couldn’t update this request. It may have been withdrawn.");
    } finally { setBusy(null); }
  }
  const active = items.filter(r=>r.status!=="rejected");
  return <section className={s.requests}>
    <strong>Collaboration requests</strong>
    {!active.length && <p>No active requests</p>}
    {active.map(r=><div key={r.id} id={"request-"+r.id} className={s.row}>
      <span><MemberLink uid={r.requesterId} name={r.requesterName}/></span>
      {r.status==="accepted" ? <><button onClick={()=>openChat(r.id)}>Open chat</button><MembershipAction request={r}/></> : <>
        <button disabled={!!busy || full || completed} onClick={()=>respond(r,"accepted")}>{completed ? "Completed" : full ? "Team full" : "Accept"}</button>
        <button disabled={!!busy} className={s.secondary} onClick={()=>respond(r,"rejected")}>Reject</button>
      </>}
    </div>)}
  </section>;
}

function partner(thread) {
  return thread.ownerId===auth.currentUser.uid ? thread.requesterName : thread.ownerName;
}

export function Chats({groups,groupCall,call,threads,selected,openChat,unread,readThrough}) {
  const [search,setSearch]=useState("");
  const thread = threads.find(t=>t.id===selected);
  if (thread) return <Conversation callers={groups[thread.id] || []} groupCall={groupCall} readThrough={readThrough?.[thread.id]} call={call} key={thread.id} thread={thread} back={()=>openChat(null)}/>;
  const matches=threads.filter(t=>t.title.toLowerCase().includes(search.trim().toLowerCase()));
  return <div className={s.list}>
    <label className={s.chatSearch}>
      <Search size={19} aria-hidden="true"/>
      <input type="search" aria-label="Search project chats" placeholder="Search project chats" value={search} onChange={e=>setSearch(e.target.value)}/>
    </label>
    {!!threads.length && !matches.length && <p role="status">No project chats match your search.</p>}
    {!threads.length && <p>Chats open when a project owner accepts a request.</p>}
    {matches.map(t=><button key={t.id} onClick={()=>openChat(t.id)}>
      <strong><b>{t.title}</b> {unread[t.id]>0 && <b className={s.unread}>{unread[t.id]} unread</b>}</strong><span>{groups[t.id]?.length ? "Group call in progress" : "Project chat"}</span>
    </button>)}
  </div>;
}

function Ticks({message,receipt}) {
  const status = messageStatus(message.createdAt,receipt);
  if (status==="Sending") return null;
  const Icon = status==="Read" ? CheckCheck : Check;
  return <span className={s.ticks} role="img" aria-label={status} title={status}>
    <Icon size={16} strokeWidth={2.2} aria-hidden="true"/>
  </span>;
}

async function removeText(threadId,message) {
  const ref = doc(db,"rooms",threadId,"messages",message.id);
  const recent = Date.now() - message.createdAt.toMillis() < 60000;
  const commit = erase => runTransaction(db, async transaction => {
    const snapshot = await transaction.get(ref);
    if (!snapshot.exists() || snapshot.get("deleted")) return;
    if (erase) transaction.delete(ref);
    else transaction.update(ref,{text:"",deleted:true});
  });
  try {
    await commit(recent);
  } catch (error) {
    // Firebase decides the cutoff even with clock skew or a slow connection.
    if (error.code!=="permission-denied") throw error;
    await commit(!recent);
  }
}

function usePeople(thread) {
  const uid = auth.currentUser.uid;
  const {ownerId,ownerName} = thread.pairs[0];
  const [roster,setRoster] = useState(null);
  useEffect(()=>{
    if (uid===ownerId) return;
    const accepted = query(collection(db,"requests"),where("projectId","==",thread.id),where("status","==","accepted"));
    return onSnapshot(accepted, snap=>setRoster(snap.docs.map(d=>d.data())),()=>setRoster(false));
  },[thread.id,uid,ownerId]);
  const pairs = uid===ownerId ? thread.pairs : roster;
  if (!pairs) return pairs;
  return [{id:ownerId,name:ownerName || "Project owner"},
    ...pairs.map(r=>({id:r.requesterId,name:r.requesterName || "Swipr member"}))
      .sort((a,b)=>a.name.localeCompare(b.name))];
}

function Members({thread,message,receipt}) {
  const people=usePeople(thread);
  const uid=auth.currentUser.uid;
  const {ownerId}=thread.pairs[0];
  if (people===false) return <p role="alert">Couldn’t load members. Please reopen the list.</p>;
  if (!people) return <p role="status">Loading members…</p>;
  if (message) {
    const recipients=people.filter(person=>person.id!==uid);
    return <div className={s.info}>
      <small>Sent</small>
      <time>{message.createdAt.toDate().toLocaleString()}</time>
      {recipients.map(person=>{
        const status=receipt.people?.get(person.id);
        const read=status?.read>=message.createdAt;
        const delivered=read || status?.delivered>=message.createdAt;
        return <div key={person.id}>
          <strong>{person.name}</strong>
          <span>{read ? <CheckCheck size={17} color="#2799ef"/> : delivered ? <Check size={17}/> : null}
            {read?"Read":delivered?"Delivered":"Unconfirmed"}</span>
        </div>;
      })}
    </div>;
  }
  return <>
    <p>{thread.title} · {people.length} members</p>
    <ul className={s.members}>
      {people.map(person=><li key={person.id}>
        <span aria-hidden="true">{person.name.trim().split(/\s+/).slice(0,2).map(word=>word[0]).join("").toUpperCase()}</span>
        <MemberLink uid={person.id} name={person.name}>{person.name}{person.id===uid && " (You)"}</MemberLink>
        <small>{person.id===ownerId ? "Owner" : "Collaborator"}</small>
      </li>)}
    </ul>
  </>;
}

function PrivateHistory({pair}) {
  const [items,setItems] = useState([]);
  const [limit,setLimit] = useState(30);
  useEffect(()=>onSnapshot(query(collection(db,"requests",pair.id,"messages"),orderBy("createdAt"),limitToLast(limit)),
    snap=>setItems(snap.docs.map(d=>({...d.data(),id:d.id}))),
    ()=>toast.error("Private history unavailable.")),[pair.id,limit]);
  return <section>
    <h4>Earlier messages with {partner(pair)}</h4>
    {!items.length && <p>No earlier messages</p>}
    {items.length===limit && <button onClick={()=>setLimit(n=>n+30)}>Load earlier messages</button>}
    {items.map(m=><div className={s.archiveItem} key={m.id}>
      <strong>{m.senderId===auth.currentUser.uid?"You":partner(pair)}</strong>
      {m.photo && <img alt={m.text || "Photo shared by "+m.senderName} src={"data:image/jpeg;base64,"+m.photo.toBase64()}/>}
      <p>{m.deleted ? "Message deleted" : m.text}</p>
    </div>)}
  </section>;
}

function MessageText({message}) {
  const {text,mentions}=message;
  if (!mentions?.length) return text;
  let cursor=0;
  const parts=[];
  for (const {id,start,end} of mentions) {
    if (start<cursor || end>text.length || text[start]!=="@") continue;
    const label=text.slice(start,end);
    parts.push(text.slice(cursor,start),<span key={start} className={s.mention} data-self={id===auth.currentUser.uid}>
      <MemberLink uid={id} name={label.slice(1)}>{label}</MemberLink>
    </span>);
    cursor=end;
  }
  return <>{parts}{text.slice(cursor)}</>;
}

function Conversation({callers,groupCall,call,thread,back,readThrough}) {
  const {typing, signal} = useTyping(thread);
  const [messages,setMessages] = useState([]);
  const [text,setText] = useState("");
  const [failed,setFailed] = useState(false);
  const [sending,setSending] = useState(false);
  const log = useRef(null);
  const picker = useRef(null);
  const viewer = useRef(null);
  const confirmation = useRef(null);
  const options = useRef(null);
  const press = useRef(null);
  const swipe = useRef(null);
  const composer = useRef(null);
  const people=usePeople(thread);
  const [tags,setTags]=useState([]);
  const [caret,setCaret]=useState(null);
  const [highlight,setHighlight]=useState(0);
  const trigger=caret===null ? null : text.slice(0,caret).match(/(?:^|\s)@([^@\s]*(?: [^@\s]+)?)$/u);
  const queryName=trigger?.[1].toLowerCase();
  const tagStart=trigger ? caret-trigger[1].length-1 : -1;
  const suggestions=trigger && !tags.some(t=>t.start===tagStart) && people
    ? people.filter(person=>person.id!==auth.currentUser.uid && person.name.toLowerCase().includes(queryName)) : [];
  const option=Math.min(highlight,suggestions.length-1);
  const nextCaret=useRef(null);
  useLayoutEffect(()=>{
    if (nextCaret.current===null) return;
    const position=nextCaret.current;
    nextCaret.current=null;
    composer.current.focus();
    composer.current.setSelectionRange(position,position);
  },[text]);
  function pick(person) {
    if (tags.length>=5) return toast.error("You can mention up to five people per message.");
    const label="@"+person.name.trim();
    const next=text.slice(0,tagStart)+label+" "+text.slice(caret);
    if (next.length>2000) return toast.error("Shorten your message to add this mention.");
    const end=tagStart+label.length;
    setTags([...adjustTags(tags,text,next),{id:person.id,start:tagStart,end}].sort((a,b)=>a.start-b.start));
    setText(next);
    setCaret(null);
    nextCaret.current=end+1;
  }
  function mentionKey(event) {
    if (!suggestions.length || event.nativeEvent.isComposing) return;
    if (event.key==="Escape") {setCaret(null);return;}
    if (event.key==="Enter" || event.key==="Tab") {
      event.preventDefault();
      pick(suggestions[option]);
    } else if (event.key==="ArrowDown" || event.key==="ArrowUp") {
      event.preventDefault();
      const index=(option+(event.key==="ArrowDown"?1:-1)+suggestions.length)%suggestions.length;
      setHighlight(index);
      document.getElementById("member-option-"+index)?.scrollIntoView({block:"nearest"});
    }
  }
  const [reply,setReply] = useState(null);
  function quote(message) {
    if (sending) return;
    setReply(message.id);
    composer.current?.focus();
  }
  const info=useRef(null);
  const [showInfo,setShowInfo]=useState(false);
  const lastTap=useRef(null);
  async function reactTo(message,emoji) {
    const current=messages.find(m=>m.id===message.id);
    if (!current || current.deleted) return;
    const value=current.reactions?.[uid]===emoji ? deleteField() : emoji;
    try {
      await updateDoc(doc(db,"rooms",thread.id,"messages",message.id),new FieldPath("reactions",uid),value);
    } catch { toast.error("Couldn’t save your reaction."); }
  }
  const menu = useRef(null);
  const [target,setTarget] = useState(null);
  function showMenu(message,x,y) {
    cancelPress();
    const element = menu.current;
    if (!element || element.open) return;
    setTarget(message);
    element.style.left = Math.max(8,Math.min(x,window.innerWidth-340))+"px";
    element.style.top = Math.max(8,Math.min(y,window.innerHeight-212))+"px";
    element.showModal();
  }

  const [count,setCount] = useState(30);
  const tailId=useRef(null);
  const previousHeight = useRef(0);
  const jump = useRef(null);
  const glow = useRef(null);
  function reveal(id) {
    const list=log.current;
    const node=list?.querySelector('[data-reply-id="'+CSS.escape(id)+'"]');
    if (!node) return false;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const top=node.getBoundingClientRect().top-list.getBoundingClientRect().top+list.scrollTop;
    list.scrollTo({top:top-Math.max(0,(list.clientHeight-node.offsetHeight)/2),behavior:reduced?"instant":"smooth"});
    node.focus({preventScroll:true});
    glow.current?.cancel();
    const lit="inset 0 0 0 3px #ffb534, inset 0 0 0 100vmax #ffb53442";
    glow.current=node.animate([{boxShadow:lit},{boxShadow:lit,offset:0.68},{boxShadow:"none"}],{duration:1000,delay:reduced?0:180});
    return true;
  }
  async function goToSource(snapshot) {
    jump.current=null;
    if (reveal(snapshot.id)) return;
    const request={id:snapshot.id};
    jump.current=request;
    try {
      const history=query(snapshot.ref.parent,where("createdAt",">=",snapshot.get("createdAt")));
      const result=await getCountFromServer(history);
      if (jump.current!==request || !log.current) return;
      request.ready=true;
      previousHeight.current=log.current.scrollHeight;
      setCount(n=>Math.max(n+30,result.data().count+10));
    } catch {
      if (jump.current===request) {
        jump.current=null;
        toast.error("Couldn’t load the original message.");
      }
    }
  }

  useEffect(()=>{
    const list=log.current;
    let reset;
    let distance=0, last=0, current=null, fired=false;
    function wheel(event) {
      if (event.ctrlKey || Math.abs(event.deltaX)<=Math.abs(event.deltaY)*1.5) return;
      const bubble=event.target.closest("[data-reply-id]");
      if (!bubble) return;
      event.preventDefault();
      const now=performance.now();
      if (current && current!==bubble) current.style.transform="";
      if (now-last>220) fired=false;
      if (now-last>220 || current!==bubble) distance=0;
      last=now;
      current=bubble;
      if (fired || sending) return;
      distance+=event.deltaX*(event.deltaMode===1 ? 16 : 1);
      bubble.style.transform="translateX("+Math.max(-34,Math.min(34,-distance*0.55))+"px)";
      clearTimeout(reset);
      reset=setTimeout(()=>{bubble.style.transform="";},130);
      if (Math.abs(distance)<65) return;
      fired=true;
      setReply(bubble.dataset.replyId);
      composer.current?.focus({preventScroll:true});
    }
    list.addEventListener("wheel",wheel,{passive:false});
    return ()=>{
      clearTimeout(reset);
      if (current) current.style.transform="";
      list.removeEventListener("wheel",wheel);
    };
  },[sending]);

  const [panel,setPanel] = useState("");
  function cancelPress() { clearTimeout(press.current); }
  useEffect(()=>cancelPress,[]);
  function openDelete(message) {
    cancelPress();
    if (!confirmation.current || confirmation.current.open) return;
    setSelected(message);
    confirmation.current.showModal();
  }
  const ignoreTapUntil=useRef(0);
  function messageActions(message) {
    if (message.deleted || !message.createdAt) return {};
    const own = message.senderId===uid && !message.photo;
    function finish(event) {
      cancelPress();
      const gesture=swipe.current;
      if (!gesture || gesture.id!==event.pointerId) return;
      if (Math.abs(gesture.distance)>8) ignoreTapUntil.current=performance.now()+350;
      swipe.current=null;
      event.currentTarget.style.transform="";
      if (event.type==="pointerup" && Math.abs(gesture.distance)>=60) quote(message);
    }
    return {
      tabIndex:0,
      "data-reply-id":message.id,
      "aria-haspopup":"dialog",
      onClick:event=>{
        if (!event.detail || event.target.closest("button,blockquote")) return;
        const now=performance.now();
        if (lastTap.current?.id===message.id && now-lastTap.current.at<340) {
          lastTap.current=null;
          window.getSelection()?.removeAllRanges();
          reactTo(message,"❤️");
        } else lastTap.current={id:message.id,at:now};
      },
      onClickCapture:event=>{if (event.detail && performance.now()<ignoreTapUntil.current) event.stopPropagation();},
      onContextMenu:event=>{
        event.preventDefault();
        showMenu(message,event.clientX,event.clientY);
      },
      onKeyDown:event=>{
        if (event.target!==event.currentTarget) return;
        if (event.key==="Enter") quote(message);
        if (event.shiftKey && event.key==="F10") {
          event.preventDefault();
          const rect=event.currentTarget.getBoundingClientRect();
          showMenu(message,rect.left,rect.bottom);
        }
        if (own && event.key==="Delete") {
          event.preventDefault();
          openDelete(message);
        }
      },
      onPointerDown:event=>{
        if (!event.isPrimary || event.pointerType==="mouse" || event.target.closest("button")) return;
        cancelPress();
        (event.target.closest("blockquote") || event.currentTarget).setPointerCapture(event.pointerId);
        swipe.current={id:event.pointerId,x:event.clientX,y:event.clientY,distance:0};
        const {clientX,clientY}=event;
        press.current=setTimeout(()=>{swipe.current=null;showMenu(message,clientX,clientY);},550);
      },
      onPointerMove:event=>{
        const gesture=swipe.current;
        if (!gesture || gesture.id!==event.pointerId) return;
        const dx=event.clientX-gesture.x, dy=Math.abs(event.clientY-gesture.y);
        if (Math.abs(dx)+dy>8) cancelPress();
        gesture.distance=Math.abs(dx)>dy*1.3 ? Math.max(-76,Math.min(76,dx)) : 0;
        event.currentTarget.style.transform="translateX("+gesture.distance*0.45+"px)";
      },
      onPointerCancel:finish,onPointerUp:finish
    };
  }
  function showOptions(mode) {
    setPanel(mode);
    options.current.showModal();
  }
  const [selected,setSelected] = useState(null);
  const [deleting,setDeleting] = useState(false);
  async function confirmDelete() {
    if (!selected || deleting) return;
    setDeleting(true);
    try {
      await removeText(thread.id,selected);
      confirmation.current?.close();
    } catch {
      toast.error("Couldn’t delete the message. Please try again.");
      confirmation.current?.close();
    } finally {
      setDeleting(false);
      setSelected(null);
    }
  }
  const [photo,setPhoto] = useState(null);
  const [preparing,setPreparing] = useState(false);
  async function attach(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPreparing(true);
    try { setPhoto(await preparePhoto(file)); }
    catch (error) { toast.error(error instanceof DOMException ? "Couldn’t read that photo." : error.message); }
    finally { setPreparing(false); }
  }
  useEffect(()=>{
    // Keep unchanged messages (including photo bytes) intact on individual edits.
    const rows=[];
    return onSnapshot(recentChat(db,thread.id,count),snap=>{
      for(const {type,doc,oldIndex,newIndex} of snap.docChanges()){
        if(type!=="added") rows.splice(oldIndex,1);
        if(type!=="removed") rows.splice(newIndex,0,{...doc.data(),id:doc.id});
      }
      setMessages(rows.slice());
    },()=>setFailed(true));
  },[thread.id,count]);
  useEffect(()=>{
    if (jump.current?.ready) {
      const {id}=jump.current;
      jump.current=null;
      if (reveal(id)) {
        previousHeight.current=0;
        return;
      }
      toast.error("Original message unavailable.");
    }
    const tail=messages.at(-1)?.id;
    if (previousHeight.current || tail!==tailId.current) {
      log.current.scrollTop = log.current.scrollHeight - previousHeight.current;
    }
    tailId.current=tail;
    previousHeight.current = 0;
  },[messages]);
  const uid = auth.currentUser.uid;

  const [receipt,setReceipt] = useState({});
  useEffect(()=>subscribeReceipts(thread.id,uid,setReceipt),[thread.id,uid]);
  const lastRead = useRef(null);
  useEffect(()=>{
    const latest = messages.findLast(m=>m.senderId!==uid && !m.deleted && m.createdAt);
    if (!latest || failed || readThrough >= latest.createdAt) return;
    const bubble = log.current.querySelector('[data-incoming="'+CSS.escape(latest.id)+'"]');
    if (!bubble) return;
    let visible = false;
    function markRead() {
      if (!visible || document.hidden || lastRead.current >= latest.createdAt) return;
      lastRead.current=latest.createdAt;
      const batch=writeBatch(db);
      batch.set(doc(db,"rooms",thread.id,"receipts",uid),{read:latest.createdAt},{merge:true});
      batch.set(doc(db,"users",uid),{uid,readThrough:{[thread.id]:latest.createdAt}},{merge:true});
      batch.commit().catch(()=>{lastRead.current=null;toast.error("Couldn’t save read status.");});
    }
    const observer = new IntersectionObserver(([entry])=>{
      visible = entry.isIntersecting && entry.intersectionRect.height>0;
      markRead();
    });
    observer.observe(bubble);
    document.addEventListener("visibilitychange",markRead);
    return ()=>{
      observer.disconnect();
      document.removeEventListener("visibilitychange",markRead);
    };
  },[messages,thread.id,uid,failed,readThrough]);
  async function send(e) {
    e.preventDefault();
    if (reply && messages.some(m=>m.id===reply && m.deleted)) {
      setReply(null);
      return toast.error("The original message was deleted. Your draft is still here.");
    }
    if ((!text.trim() && !photo) || sending || preparing) return;
    if (tags.some(t=>!people || !people.some(p=>p.id===t.id))) {
      return toast.error("A tagged person is no longer available. Edit the mention to send.");
    }
    const mentions=adjustTags(tags,text,text.trim());
    setSending(true);
    try {
      const pending = commitMessage(db, thread.id, {
        ...(mentions.length ? {mentions} : {}),
        ...(reply ? {replyTo:reply} : {}), ...(photo ? {photo} : {}), text:text.trim(), senderName:thread.myName, senderId:uid
      });
      signal(false);
      await pending;
      setReply(null);
      setText("");
      setTags([]);
      setCaret(null);
      setPhoto(null);
    } catch { toast.error("Message not sent. Please try again."); }
    finally { setSending(false); }
  }
  const chatTheme=document.documentElement.dataset.chatChoice;
  return <section className={s.chat} data-swipr-chat={chatTheme==="inherit"?undefined:chatTheme}>
    <div className={s.row}>
      <button className={s.secondary} onClick={back}>← Chats</button>
      <button className={s.groupTitle} aria-haspopup="dialog" onClick={()=>showOptions("members")}>
        <strong>{thread.title}</strong><small><Users size={14}/> View members</small>
      </button>
      <button className={s.secondary} aria-label="Private history" title="Private history" onClick={()=>showOptions("history")}><History size={18}/></button>
      <button aria-label="Start voice call" title="Start voice call" onClick={()=>showOptions("call")}><Phone size={19}/></button>
    </div>
    <dialog ref={options} aria-labelledby="chat-options-title" className={s.confirm} onClose={event=>{if (event.target===event.currentTarget) setPanel("");}}>
      <div className={s.row}><strong id="chat-options-title">{panel==="members"?"Group members":panel==="call"?"Call a collaborator":"Private history"}</strong>
        <button className={s.secondary} aria-label="Close" onClick={()=>options.current.close()}><X size={16}/></button>
      </div>
      {panel==="call" && <>
        <div className={s.row}><button onClick={()=>{options.current.close();groupCall(thread);}}><Users size={16}/> {callers.length?"Join group call":"Start group call"}</button></div>
        <p>Call one person</p>
      </>}
      {panel==="history" && <p>Only you and the original recipient can see these earlier conversations.</p>}
      {panel==="members" && <Members thread={thread}/> }
      {(panel==="call" || panel==="history") && thread.pairs.map(pair=>panel==="call"
        ? <div key={pair.id} className={s.row}><button onClick={()=>{options.current.close();call(pair);}}>{partner(pair)}</button></div>
        : <PrivateHistory key={pair.id} pair={pair}/>)}
    </dialog>
    {callers.length>0 && <div className={s.row}>
      <span>Group call · {callers.map(person=>person.name).join(", ")}</span>
      {!callers.some(person=>person.uid===uid) && <button onClick={()=>groupCall(thread)}>Join call</button>}
    </div>}
    {chatTheme && chatTheme!=="inherit" && <div className="chatArt" aria-hidden="true"/>}
    <div role="log" aria-label="Messages" ref={log} className={s.messages}>
      {failed ? <p role="alert">Couldn’t load messages.</p> : !messages.length && <p>Start the conversation about {thread.title}.</p>}
      {messages.length===count && <button className={s.earlier} onClick={()=>{
        previousHeight.current=log.current.scrollHeight;
        setCount(n=>n+30);
      }}>Load earlier messages</button>}
      {messages.map(m=><div {...messageActions(m)} key={m.id} data-incoming={m.senderId!==uid ? m.id : undefined} className={m.senderId===auth.currentUser.uid?s.mine:s.theirs}>
        {m.senderId!==uid && <strong className={s.author}>{m.senderName}</strong>}
        {!m.deleted && m.replyTo && <Quoted onJump={goToSource} key={m.replyTo} id={m.replyTo} room={thread.id}/>}
        {m.photo && <button className={s.thumbnail} aria-label={"Enlarge photo from "+m.senderName+(m.text ? " — "+m.text : "")} onClick={e=>{
          viewer.current.querySelector("img").src=e.currentTarget.firstChild.src;
          viewer.current.querySelector("img").alt=e.currentTarget.firstChild.alt;
          viewer.current.showModal();
        }}><img alt={m.text || "Photo shared by "+m.senderName} src={"data:image/jpeg;base64,"+m.photo.toBase64()}/></button>}
        {m.deleted ? <em className={s.removed}>{m.senderId===uid ? "You deleted this message" : "This message was deleted"}</em> : <>
          <MessageText message={m}/>
          {m.senderId===uid && <Ticks message={m} receipt={receipt}/>}
        </>}
        {!m.deleted && m.reactions && <Reactions values={m.reactions} uid={uid} choose={emoji=>reactTo(m,emoji)}/>}
      </div>)}
    </div>
    <dialog ref={menu} className={s.messageMenu} aria-label="Message actions"
      onPointerDown={e=>{if(e.target===e.currentTarget)menu.current.close();}}>
      <div className={s.emojis} role="group" aria-label="Reactions">
        {["❤️","👍","😂","😮","😢","🙏","🔥","🎉"].map(emoji=>
          <button key={emoji} aria-pressed={target?.reactions?.[uid]===emoji}
            onClick={()=>{menu.current.close();reactTo(target,emoji);}}>{emoji}</button>)}
      </div>
      <button type="button" onClick={()=>{menu.current.close();quote(target);}}>Reply</button>
      {target?.senderId===uid && <button onClick={()=>{menu.current.close();setShowInfo(true);info.current.showModal();}}>Info</button>}
      {target?.senderId===uid && !target.photo &&
        <button className={s.danger} type="button" onClick={()=>{menu.current.close();openDelete(target);}}>Delete</button>}
    </dialog>
    <dialog ref={info} onClose={()=>setShowInfo(false)} className={s.confirm} aria-label="Message info">
      <div className={s.row}><strong style={{marginRight:"auto"}}>Message info</strong>
        <button className={s.secondary} aria-label="Close info" onClick={()=>info.current.close()}><X size={16}/></button>
      </div>
      {target?.senderId===uid && showInfo && <Members thread={thread} message={target} receipt={receipt}/>}
    </dialog>
    <dialog ref={confirmation} className={s.confirm} aria-labelledby="delete-title"
      onCancel={event=>{if(deleting) event.preventDefault();}} onClose={()=>setSelected(null)}>
      <h3 id="delete-title">Delete for everyone?</h3>
      <p>Within the first minute, the message disappears from both chats. After that, a deletion notice remains.</p>
      <div className={s.row}>
        <button className={s.secondary} disabled={deleting} onClick={()=>confirmation.current.close()}>Cancel</button>
        <button disabled={deleting} onClick={confirmDelete}>{deleting ? "Deleting…" : "Delete for everyone"}</button>
      </div>
    </dialog>
    <dialog ref={viewer} className={s.viewer} aria-label="Chat photo" onClick={()=>viewer.current.close()}>
      <button aria-label="Close photo"><X/></button>
      <img alt="Enlarged chat photo"/>
    </dialog>
    {preparing && <p role="status">Preparing photo…</p>}
    {photo && <div className={s.row}>
      <img className={s.preview} src={"data:image/jpeg;base64,"+photo.toBase64()} alt="Photo preview"/>
      <button disabled={sending} className={s.secondary} onClick={()=>setPhoto(null)}>Remove photo</button>
    </div>}
    <input hidden ref={picker} type="file" accept="image/jpeg,image/png,image/webp" onChange={attach} aria-label="Choose photo"/>
    <div role="status" className={s.typing}>
      {typing && <><svg aria-hidden="true" width="44" height="22" viewBox="0 0 44 22">
        {[12,22,32].map(x=><circle key={x} cx={x} cy="11" r="3"/>)}
      </svg>{typing}</>}
    </div>
    {reply && <div className={s.row}>
      <Quoted onJump={goToSource} key={reply} id={reply} room={thread.id}/>
      <button className={s.secondary} aria-label="Cancel reply" onClick={()=>setReply(null)}><X size={16}/></button>
    </div>}
    <form className={s.row} onSubmit={send}>
      {!!suggestions.length && <div className={s.suggestions} role="listbox" id="mention-list" aria-label="Mention a teammate">
        {suggestions.map((person,index)=><button type="button" role="option" tabIndex={-1}
          id={"member-option-"+index} key={person.id} aria-selected={option===index}
          onMouseDown={e=>e.preventDefault()} onClick={()=>pick(person)}>
          @{person.name} <small>{person.id===thread.pairs[0].ownerId?"Owner":"Collaborator"}</small>
        </button>)}
      </div>}
      <button type="button" className={s.secondary} aria-label="Attach photo" disabled={sending || preparing || failed} onClick={()=>picker.current.click()}><ImagePlus size={20}/></button>
      <input ref={composer} aria-label="Message" placeholder={photo ? "Add a caption…" : "Message or @mention…"} maxLength={2000} value={text}
        aria-autocomplete="list" aria-controls={suggestions.length?"mention-list":undefined}
        aria-activedescendant={suggestions.length?"member-option-"+option:undefined}
        onKeyDown={mentionKey} onSelect={e=>setCaret(e.target.selectionStart)}
        readOnly={sending} onBlur={e=>{ if (e.relatedTarget?.type!=="submit") signal(false); }} onChange={e=>{
          setHighlight(0);
          setCaret(e.target.selectionStart);
          setTags(adjustTags(tags,text,e.target.value));
          setText(e.target.value);
          signal(Boolean(e.target.value.trim()));
        }}/>
      <button type="submit" onMouseDown={e=>e.preventDefault()} disabled={(!text.trim() && !photo) || sending || preparing || failed}>Send</button>
    </form>
  </section>;
}

function Reactions({values,uid,choose}) {
  const counts=new Map();
  for (const emoji of Object.values(values)) counts.set(emoji,(counts.get(emoji)||0)+1);
  if (!counts.size) return null;
  return <div className={s.reactions}>
    {[...counts].map(([emoji,count])=><button key={emoji} aria-pressed={values[uid]===emoji}
      onClick={()=>choose(emoji)}>{emoji}{count>1 && " "+count}</button>)}
  </div>;
}

function Quoted({room,id,onJump}) {
  const [source,setSource] = useState(null);
  useEffect(()=>onSnapshot(doc(db,"rooms",room,"messages",id),
    snapshot=>setSource({...snapshot.data(),snapshot,deleted:!snapshot.exists() || snapshot.data().deleted}),
    ()=>setSource({deleted:true})),[room,id]);
  const active=source && !source.deleted;
  return <blockquote className={s.quote} role={active?"button":undefined} tabIndex={active?0:undefined}
    aria-label={active?"Go to original message from "+source.senderName:undefined}
    onClick={()=>active && onJump(source.snapshot)}
    onKeyDown={event=>{
      if (active && (event.key==="Enter" || event.key===" ")) {
        event.preventDefault();
        onJump(source.snapshot);
      }
    }}>
    {!source ? "Loading reply…" : source.deleted ? "Original message unavailable" : <>
      <strong>{source.senderName}</strong>
      {source.text || "Photo"}
    </>}
  </blockquote>;
}
