import { joinGroup } from "../services/groupVoice";
import { callAudio } from "../services/iphone";
import { connectionRoute, parseRelay, relayConfig } from "../services/voiceRelay";
import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState } from "react";
import { getDocFromServer, collection, deleteDoc, doc, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where } from "firebase/firestore";
import { ChevronDown, Mic, MicOff, Phone, PhoneOff, VolumeX, Volume2 } from "lucide-react";
import toast from "react-hot-toast";
import { auth, db } from "../firebase/config";
import s from "./VoiceCall.module.css";

async function getCallConfig(threadId) {
  const config = relayConfig();

  const force = sessionStorage.getItem("swipr.forceTurn") === "true";
  try {
    const snapshot = await getDocFromServer(doc(db,"requests",threadId,"voiceConfig","relay"));
    if (snapshot.exists()) {
      const servers = parseRelay(snapshot.get("servers"));
      return {
        iceServers: force ? servers : [...config.iceServers,...servers],
        iceTransportPolicy: force ? "relay" : "all"
      };
    }
  } catch { /* Direct connections may still work without a relay. */ }
  if (!force) toast("Relay unavailable. Trying a direct call.");
  return force ? null : config;
}

const calls = id => collection(db,"requests",id,"calls");

async function gather(pc,hasRelay) {
  // Send one complete audio description instead of writing each ICE candidate.
  await pc.setLocalDescription();
  if (pc.iceGatheringState !== "complete") await new Promise(resolve => {
    let relayReady;
    function candidate(event) {
      // Leave a short window for other transports once a relay is usable.
      if (event.candidate?.type==="relay" && !relayReady) relayReady=setTimeout(finish,1800);
    }
    function finish() {
      clearTimeout(relayReady);
      pc.removeEventListener("icecandidate",candidate);
      clearTimeout(timer);
      pc.removeEventListener("icegatheringstatechange",check);
      resolve();
    }
    function check() {
      if (pc.iceGatheringState === "complete") finish();
    }
    const timer = setTimeout(finish,hasRelay ? 12000 : 7500);
    pc.addEventListener("icecandidate",candidate);
    pc.addEventListener("icegatheringstatechange",check);
  });
  return pc.localDescription.sdp;
}

function stop(session,notify=true) {
  if (!session || session.closed) return;
  session.closed = true;
  clearTimeout(session.timeout);
  clearTimeout(session.disconnect);
  session.unsubscribe?.();
  session.stream?.getTracks().forEach(track=>track.stop());
  session.pc?.close();
  if (session.nativeAudio) {
    session.routeListener?.remove();
    callAudio.finish().catch(() => {});
  }
  if (notify && session.published) deleteDoc(session.ref).catch(()=>toast.error("Couldn’t signal hang-up."));
  session.done();
}

function Incoming({thread,receive}) {
  const offerCall = useEffectEvent((...args)=>receive(thread,...args));
  const id=thread.id;
  useEffect(()=>{
    const ringing = query(calls(id),where("status","==","ringing"));
    return onSnapshot(ringing,{includeMetadataChanges:true},snap=>{
      if (snap.metadata.fromCache) return;
      for (const d of snap.docs) {
        const data = d.data();
        if (data.caller===auth.currentUser?.uid || !data.createdAt) continue;
        const remaining = 45000 - (Date.now()-data.createdAt.toMillis());
        if (remaining>0) offerCall(d.ref,data.offer,Math.min(45000,remaining));
      }
    },()=>toast.error("Voice calls unavailable.",{id:"voice-error"}));
  },[id]);
  return null;
}

function Timer() {
  const [seconds,setSeconds]=useState(0);
  useEffect(()=>{
    const start=Date.now();
    const timer=setInterval(()=>setSeconds(Math.floor((Date.now()-start)/1000)),1000);
    return ()=>clearInterval(timer);
  },[]);
  return <span>{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,"0")}</span>;
}

function mobileAudio() {
  return matchMedia("(pointer: coarse) and (max-width: 859px), (pointer: coarse) and (max-height: 540px)").matches;
}

async function selectOutput(player, speaker) {
  if (!player.setSinkId) return false;
  const devices = await navigator.mediaDevices.enumerateDevices();
  const label = speaker ? /speaker/i : /ear[ -]?piece|receiver|handset/i;
  const device = devices.find(d => d.kind === "audiooutput" && d.deviceId &&
    !["default","communications"].includes(d.deviceId) && label.test(d.label) &&
    !/bluetooth|usb|headset|headphone/i.test(d.label));
  if (!device) return false;
  await player.setSinkId(device.deviceId);
  return true;
}

function CallPanel({view,uid,children,route,output}) {
  const [mini,setMini] = useState(false);
  const start = useRef(null);
  const drag = useRef(null);
  const [position,setPosition] = useState(null);

  function grab(event) {
    if (!event.isPrimary || event.button !== 0) return;
    const card = event.currentTarget.closest("aside");
    const rect = card.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id:event.pointerId, x:event.clientX, y:event.clientY,
      left:rect.left, top:rect.top, width:card.offsetWidth, height:card.offsetHeight
    };
  }

  function move(event) {
    const origin = drag.current;
    if (!origin || origin.id !== event.pointerId || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    if (!origin.moved && Math.hypot(dx,dy) < 6) return;
    origin.moved = true;
    // Match viewport and card percentages to keep both edges in bounds after rotation.
    const percent = (offset,space) => Math.max(0,Math.min(100,100*offset/Math.max(1,space)))+"%";
    const left = percent(origin.left+dx,document.documentElement.clientWidth-origin.width);
    const top = percent(origin.top+dy,window.innerHeight-origin.height);
    setPosition({left,top,transform:`translate(-${left}, -${top})`});
  }
  const name = view.thread.pairs ? view.thread.title : (view.thread.ownerId===uid ? view.thread.requesterName : view.thread.ownerName) || "Collaborator";
  const full = !mini && ["Waiting for others…","Connecting…","Connected","Reconnecting…"].includes(view.status);

  useEffect(()=>{
    if (!full) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow="hidden";
    const marker = crypto.randomUUID();
    history.pushState({...history.state,swiprCall:marker},"");
    const minimize = () => setMini(true);
    const key = event => { if (event.key==="Escape") minimize(); };
    window.addEventListener("popstate",minimize);
    window.addEventListener("keydown",key);
    return ()=>{
      document.body.style.overflow=previous;
      window.removeEventListener("popstate",minimize);
      window.removeEventListener("keydown",key);
      if (history.state?.swiprCall===marker) history.back();
    };
  },[full]);

  return <aside style={mini && position ? position : undefined} className={s.call+" "+(full?s.full:s.card)} aria-label="Voice call"
    onTouchStart={e=>{start.current=e.touches.length===1?e.touches[0]:null;}}
    onTouchEnd={e=>{
      if (!full || !start.current) return;
      const dx=e.changedTouches[0].clientX-start.current.clientX;
      const dy=e.changedTouches[0].clientY-start.current.clientY;
      if (Math.max(dx,dy)>75 && Math.min(Math.abs(dx),Math.abs(dy))<65) setMini(true);
    }}>
    {full && <button className={s.collapse} aria-label="Minimize call" onClick={()=>setMini(true)}><ChevronDown/></button>}
    {full && <div className={s.avatar} aria-hidden="true">{name.trim().split(/\s+/).slice(0,2).map(part=>part[0]).join("")}</div>}
    <div className={s.details}>
      <strong>{name}</strong>
      <small>{view.thread.pairs ? "Group voice call" : view.thread.title}</small>
      <span role="status">{view.status} {view.status==="Connected" && <><Timer/>{route && " · "+route}</>}</span>
      {output==="silent" && <small className={s.warning}>Receiver unavailable. Tap the muted speaker to hear audio. It may play aloud.</small>}
      {output==="system" && <small>Phone controls audio output</small>}
      {mini && <button className={s.restore} aria-label="Expand call"
        title="Drag to move or tap to expand"
        onPointerDown={grab} onPointerMove={move}
        onClick={event=>{
          if (!event.detail || !drag.current?.moved) setMini(false);
        }}/>}
    </div>
    <div className={s.controls}>{children}</div>
    {full && <small className={s.hint}>Swipe down to minimize</small>}
  </aside>;
}

export default function VoiceCall({ref,threads}) {
  const live = useRef(null);
  const audio = useRef(null);
  const [view,setView] = useState(null);
  const [route,setRoute] = useState("");
  const [muted,setMuted] = useState(false);
  const [output,setOutput] = useState(null);
  const [switching,setSwitching] = useState(false);
  const [blocked,setBlocked] = useState(false);
  const uid = auth.currentUser.uid;

  async function toggleOutput() {
    const player = audio.current;
    const session = live.current;
    if (!session || switching) return;
    setSwitching(true);
    try {
      let next;
      if (callAudio) {
        player.muted = true;
        const result = await callAudio.route({speaker: output!=="speaker"});
        next = result.output;
        if (next==="silent") toast.error("No private audio route available.");
      }
      else if (output==="silent") next = "system";
      else if (output==="system") next = "silent";
      else {
        const speaker = output==="receiver";
        if (await selectOutput(player,speaker)) next = speaker ? "speaker" : "receiver";
        else if (!speaker) next = "silent";
        else return toast.error("Speaker unavailable. Check your phone’s audio settings.");
      }
      if (session.closed) return;
      player.muted = next==="silent";
      setOutput(next);
      if (!player.muted) player.play().then(()=>setBlocked(false)).catch(()=>setBlocked(true));
    } catch {
      if (session.closed) return;
      if (callAudio || output==="speaker") {
        player.muted=true;
        setOutput("silent");
      }
      toast.error("Couldn’t switch audio output.");
    } finally {
      if (!session.closed) setSwitching(false);
    }
  }

  function deadline(session,ms) {
    clearTimeout(session.timeout);
    session.timeout=setTimeout(()=>{
      toast("Call timed out");
      stop(session);
    },ms);
  }

  function begin(thread,callRef,offer,remaining=45000) {
    if (live.current) {
      if (!offer) toast.error("End your current call first.");
      return;
    }
    const session = {
      ref:callRef,offer,published:!!offer,
      done(){
        live.current=null;
        if (audio.current) audio.current.srcObject=null;
        setView(null);
      },
      show(status){
        if (!session.closed) setView({thread,status});
      }
    };
    live.current=session;
    setOutput(null);
    setSwitching(false);
    setRoute("");
    setMuted(false);
    setBlocked(false);
    session.show(offer?"Incoming call":"Starting call…");
    deadline(session,remaining);
    if (offer) watch(session);
    else if (thread.pairs) startGroup(session,thread);
    else connect(session);
  }

  function watch(session) {
    session.unsubscribe=onSnapshot(session.ref,snap=>{
      if (!snap.exists()) {
        if (!snap.metadata.fromCache) stop(session,false);
        return;
      }
      const data=snap.data();
      if (data.status!=="answered") return;
      if (session.offer) {
        // Another device may have answered the same invitation.
        if (data.answer!==session.answer) stop(session,false);
      } else if (!session.answer) {
        deadline(session,30000);
        session.answer=data.answer;
        session.show("Connecting…");
        session.pc.setRemoteDescription({type:"answer",sdp:data.answer}).catch(()=>stop(session));
      }
    },()=>stop(session,false));
  }

  async function playStream(session,stream) {
    const player = audio.current;
    if (callAudio) {
      session.nativeAudio = true;
      player.muted = true;
      player.srcObject = stream;
      const applyRoute = ({output}) => {
        if (session.closed) return;
        player.muted = output==="silent";
        setOutput(output);
      };
      try {
        const listener = await callAudio.addListener("changed",applyRoute);
        if (session.closed) return void listener.remove();
        session.routeListener = listener;
        applyRoute(await callAudio.route({speaker:false}));
      } catch {
        applyRoute({output:"silent"});
      }
      if (session.closed) return;
    } else if (mobileAudio()) {
      player.muted=true;
      const receiver = await selectOutput(player,false).catch(()=>false);
      if (session.closed) return;
      player.muted=!receiver;
      setOutput(receiver ? "receiver" : "silent");
    }
    if (!callAudio) player.srcObject=stream;
    player.play().catch(()=>{if(!session.closed)setBlocked(true);});
  }

  async function startGroup(session,room) {
    session.show("Connecting…");
    try {
      const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
      if (session.closed) return stream.getTracks().forEach(track=>track.stop());
      session.stream=stream;
      const config=await getCallConfig(room.pairs[0].id);
      if (session.closed) return;
      if (!config) throw new Error("Missing relay");
      await joinGroup({room,session,config,gather,play:stream=>playStream(session,stream),
        report(names,total) {
          if (session.closed) return;
          clearTimeout(session.timeout);
          setRoute(names.join(", "));
          session.show(names.length ? "Connected" : total ? "Connecting…" : "Waiting for others…");
        },
        fail(message,end) {
          if (session.closed) return;
          toast.error(message);
          if (end) stop(session);
        }
      });
    } catch {
      if (!session.closed) toast.error(session.stream ? "Couldn’t join the group call." : "Allow microphone access to join.");
      stop(session);
    }
  }

  async function connect(session) {
    if (session.started) return;
    session.started=true;
    deadline(session,45000);
    session.show(session.offer ? "Connecting…" : "Starting call…");
    try {
      const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
      if (session.closed) {
        stream.getTracks().forEach(track=>track.stop());
        return;
      }
      session.stream=stream;
      const config=await getCallConfig(session.ref.parent.parent.id);
      if (session.closed) return;
      if (!config) {
        toast.error("No shared TURN relay configured.");
        stop(session);
        return;
      }
      const pc=new RTCPeerConnection(config);
      session.pc=pc;
      stream.getAudioTracks().forEach(track=>pc.addTrack(track,stream));
      pc.ontrack=event=>{
        if (!session.closed && event.track.kind==="audio") playStream(session,new MediaStream([event.track]));
      };
      pc.onconnectionstatechange=()=>{
        if (session.closed) return;
        clearTimeout(session.disconnect);
        if (pc.connectionState==="connected") {
          clearTimeout(session.timeout);
          session.show("Connected");
          connectionRoute(pc).then(value=>{ if (!session.closed) setRoute(value); }).catch(()=>{});
        } else if (pc.connectionState==="failed") {
          toast.error("Audio connection failed. Try another network.");
          stop(session);
        } else if (pc.connectionState==="disconnected") {
          session.show("Reconnecting…");
          session.disconnect=setTimeout(()=>stop(session),10000);
        }
      };
      if (session.offer) await pc.setRemoteDescription({type:"offer",sdp:session.offer});
      const sdp=await gather(pc,config.iceServers.some(server=>server.username));
      if (session.closed) return;
      if (config.iceTransportPolicy!=="relay" && config.iceServers.some(server=>server.username) && !sdp.includes(" typ relay")) {
        toast("Relay unreachable. Trying a direct connection.");
      }
      if (config.iceTransportPolicy==="relay" && !sdp.includes(" typ relay")) {
        toast.error("TURN relay unavailable. Check your temporary credentials.");
        stop(session);
        return;
      }
      if (session.offer) {
        session.answer=sdp;
        await updateDoc(session.ref,{status:"answered",answer:sdp});
      } else {
        session.published=true;
        session.show("Ringing…");
        await setDoc(session.ref,{caller:uid,offer:sdp,status:"ringing",createdAt:serverTimestamp()});
        if (!session.closed) {
          deadline(session,60000);
          watch(session);
        }
      }
    } catch(error) {
      if (session.closed) return;
      toast.error(!session.stream ? "Allow microphone access and check your audio device." :
        error.code==="permission-denied" ? "Call unavailable. Check your collaboration status." : "Couldn’t connect this call.");
      stop(session);
    }
  }

  useImperativeHandle(ref,()=>({group:room=>begin(room,null),start:thread=>begin(thread,doc(calls(thread.id)))}));
  useEffect(()=>{
    const leave=()=>stop(live.current);
    window.addEventListener("pagehide",leave);
    return ()=>{window.removeEventListener("pagehide",leave);leave();};
  },[]);

  useEffect(()=>{
    if (!view) return;
    const active=threads.some(pair=>view.thread.pairs ? pair.projectId===view.thread.id : pair.id===view.thread.id);
    if (!active) stop(live.current);
  },[threads,view]);

  const incoming=view?.status==="Incoming call";
  return <>
    {threads.map(thread=><Incoming key={thread.id} thread={thread} receive={begin}/>)}
    <audio key={view ? "active" : "idle"} ref={audio} autoPlay/>
    {view && <CallPanel view={view} uid={uid} route={route} output={output}>
      {incoming ? <button aria-label="Answer call" className={s.answer} onClick={()=>connect(live.current)}><Phone/></button>
        : <button aria-label={muted?"Unmute":"Mute"} disabled={!live.current?.stream} onClick={()=>{
          live.current.stream.getAudioTracks().forEach(track=>{track.enabled=muted;});
          setMuted(!muted);
        }}>{muted?<MicOff/>:<Mic/>}</button>}
      {output && <button className={s.speaker}
        aria-label={output==="silent" && !callAudio ? "Enable phone audio" : output==="system" ? "Mute phone audio" : "Speaker"}
        aria-pressed={output==="speaker" || output==="system"} disabled={switching} onClick={toggleOutput}>
        {output==="silent" ? <VolumeX/> : <Volume2/>}
      </button>}
      {blocked && output!=="silent" && <button aria-label="Play audio" onClick={()=>audio.current.play().then(()=>setBlocked(false)).catch(()=>toast.error("Check audio playback permissions."))}><Volume2/></button>}
      <button className={s.end} aria-label={incoming?"Decline call":"End call"} onClick={()=>stop(live.current)}><PhoneOff/></button>
    </CallPanel>}
  </>;
}
