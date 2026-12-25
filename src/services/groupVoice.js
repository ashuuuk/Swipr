import { collection, deleteDoc, doc, onSnapshot, runTransaction, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { auth, db } from "../firebase/config";

const participants = room => collection(db,"rooms",room,"participants");
const lifetime = 65000;

// Heartbeats keep abandoned calls from remaining visible after a lost connection.
export function watchGroup(room,update,fail=()=>{}) {
  let timer;
  const unsubscribe=onSnapshot(participants(room),snap=>{
    clearTimeout(timer);
    const people=snap.docs.map(d=>({...d.data({serverTimestamps:"estimate"}),uid:d.id}));
    function refresh() {
      const now=Date.now();
      const active=people.filter(p=>p.at && p.at.toMillis()+lifetime>now);
      update(active);
      if (active.length) timer=setTimeout(refresh,Math.min(...active.map(p=>p.at.toMillis()+lifetime-now)));
    }
    refresh();
  },fail);
  return ()=>{clearTimeout(timer);unsubscribe();};
}

export async function joinGroup({room,session,config,gather,play,report,fail}) {
  const uid=auth.currentUser.uid;
  const token=crypto.randomUUID();
  const mine=doc(participants(room.id),uid);
  const context=new AudioContext();
  const mix=context.createMediaStreamDestination();
  const peers=new Map();
  let heartbeat,unsubscribe,published=false;
  function disconnect(peer) {
    peer.stop?.();
    peer.source?.disconnect();
    peer.pc.close();
  }
  session.unsubscribe=()=>{
    clearInterval(heartbeat);
    unsubscribe?.();
    peers.forEach(disconnect);
    peers.clear();
    context.close().catch(()=>{});
    if (published) runTransaction(db,async tx=>{
      if ((await tx.get(mine)).get("token")===token) tx.delete(mine);
    }).catch(()=>{});
  };
  await context.resume();
  if (session.closed) return;
  await play(mix.stream);
  if (session.closed) return;

  function status() {
    const connected=[...peers.values()].filter(p=>p.pc.connectionState==="connected");
    report(connected.map(p=>p.name),peers.size);
  }

  function link(person) {
    const pc=new RTCPeerConnection(config);
    const peer={pc,token:person.token,name:person.name};
    peers.set(person.uid,peer);
    const current=()=>!session.closed && peers.get(person.uid)===peer;
    const outgoing=doc(participants(room.id),person.uid,"signals",uid);
    const incoming=doc(mine,"signals",person.uid);
    const offerer=uid<person.uid;
    session.stream.getAudioTracks().forEach(track=>pc.addTrack(track,session.stream));
    pc.ontrack=event=>{
      if (!current()) return;
      peer.source=context.createMediaStreamSource(new MediaStream([event.track]));
      peer.source.connect(mix);
    };
    pc.onconnectionstatechange=()=>{if(current())status();};
    async function send() {
      const sdp=await gather(pc,config.iceServers.some(server=>server.username));
      if (current()) await setDoc(outgoing,{from:token,to:person.token,sdp,at:serverTimestamp()});
    }
    const error=()=>{if(current())fail("Couldn’t connect to "+person.name,false);};
    let handled=false;
    peer.stop=onSnapshot(incoming,async snap=>{
      const value=snap.data();
      if (!current() || handled || value?.from!==person.token || value.to!==token) return;
      handled=true;
      try {
        await pc.setRemoteDescription({type:offerer?"answer":"offer",sdp:value.sdp});
        if (!offerer && current()) await send();
        if (current()) deleteDoc(incoming).catch(()=>{});
      } catch { error(); }
    },error);
    if (offerer) send().catch(error);
  }

  published=true;
  await setDoc(mine,{token,name:room.myName,at:serverTimestamp()});
  if (session.closed) return;
  heartbeat=setInterval(()=>updateDoc(mine,{at:serverTimestamp()}).catch(()=>{
    if (!session.closed) fail("Lost group call connection.",true);
  }),20000);
  unsubscribe=watchGroup(room.id,people=>{
    if (session.closed) return;
    if (people.some(p=>p.uid===uid && p.token!==token)) return fail("Call joined on another device.",true);
    for (const [id,peer] of peers) {
      if (!people.some(p=>p.uid===id && p.token===peer.token)) {
        peers.delete(id);
        disconnect(peer);
      }
    }
    for (const person of people) if (person.uid!==uid && !peers.has(person.uid)) link(person);
    status();
  },()=>fail("Group call unavailable.",true));
}
