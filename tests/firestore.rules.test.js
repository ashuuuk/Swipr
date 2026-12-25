import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import { writeBatch, Bytes, serverTimestamp, updateDoc, collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, where } from "firebase/firestore";

const projectId = "swipr-rules-test";
function limited(ref,data) {
  const action=ref.path.startsWith('rooms/')?'chat':ref.path.startsWith('projects/')?'post':'apply';
  const uid=data.senderId || data.requesterId || data.ownerId;
  const batch=writeBatch(ref.firestore);
  batch.set(doc(ref.firestore,"limits",uid,"actions",action),{at:serverTimestamp(),target:ref});
  batch.set(ref,data);
  return batch.commit();
}
const pause = ms => new Promise(resolve=>setTimeout(resolve,ms));
let testEnv;
const account = (uid, claims = {}) => testEnv.authenticatedContext(uid, {email_verified:true,...claims});

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId,
    firestore: {
      host: "127.0.0.1",
      port: 8080,
      rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8"),
    },
  });
});

after(async () => {
  await testEnv?.cleanup();
});

test("signed-in users can publish a valid project and read listings", async () => {
  const db = account("creator-1").firestore();
  await assertSucceeds(limited(doc(db, "projects", "project-1"), {
    ownerId: "creator-1",
    ownerName: "Creator",
    title: "A real collaborative project",
    capacity: 2, filled: 0, description: "Detailed project goals and responsibilities. ".repeat(4),
    summary: "A clear description long enough to meet our project listing requirements.",
    stage: "Idea",
    projectType: "Software / Coding",
    tags: ["React"],
    rolesNeeded: ["Designer"],
    status: "open",
  }));
  await assertSucceeds(getDoc(doc(db, "projects", "project-1")));
  const reader = account("another-builder").firestore();
  const listings = await getDocs(query(collection(reader, "projects"), where("status", "==", "open")));
  assert.ok(listings.docs.some(item => item.id === "project-1"));
});

test("unauthenticated users cannot publish or read projects", async () => {
  const db = testEnv.unauthenticatedContext().firestore();
  await assertFails(setDoc(doc(db, "projects", "project-2"), {
    ownerId: "guest",
    title: "Not allowed",
    capacity: 2, filled: 0, description: "Detailed project goals and responsibilities. ".repeat(4),
    summary: "A clear description long enough to meet our project listing requirements.",
    stage: "Idea",
    projectType: "Other",
    tags: [],
    rolesNeeded: [],
    status: "open",
  }));
  await assertFails(getDoc(doc(db, "projects", "project-1")));
});

test("users cannot publish a project owned by another account", async () => {
  const db = account("creator-1").firestore();
  await assertFails(setDoc(doc(db, "projects", "project-3"), {
    ownerId: "someone-else",
    title: "Impersonated listing",
    capacity: 2, filled: 0, description: "Detailed project goals and responsibilities. ".repeat(4),
    summary: "A clear description long enough to meet our project listing requirements.",
    stage: "Idea",
    projectType: "Other",
    tags: [],
    rolesNeeded: [],
    status: "open",
  }));
});

test("owners may edit their projects but not transfer ownership", async () => {
  const ownerDb = account("creator-1").firestore();
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "projects", "existing"), {
      ownerId: "creator-1",
      title: "Existing project",
    });
  });
  await assertSucceeds(setDoc(doc(ownerDb, "projects", "existing"), {
    ownerId: "creator-1",
    title: "Updated project",
  }));
  await assertFails(setDoc(doc(ownerDb, "projects", "existing"), {
    ownerId: "creator-2",
    title: "Transferred project",
  }));
  const otherDb = account("creator-2").firestore();
  await assertFails(setDoc(doc(otherDb, "projects", "existing"), {
    ownerId: "creator-1",
    title: "Overwritten project",
  }));
});

test("only the owner can delete a project", async () => {
  const ownerDb = account("creator-1").firestore();
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "projects", "to-delete"), {
      ownerId: "creator-1",
      title: "Delete test",
    });
  });
  const otherDb = account("creator-2").firestore();
  await assertFails(deleteDoc(doc(otherDb, "projects", "to-delete")));
  await assertSucceeds(deleteDoc(doc(ownerDb, "projects", "to-delete")));
});

test("invalid and oversized projects are rejected", async () => {
  const db = account("creator-1").firestore();
  await assertFails(limited(doc(db, "projects", "empty-title"), {
    ownerId: "creator-1",
    title: "",
    capacity: 2, filled: 0, description: "Detailed project goals and responsibilities. ".repeat(4),
    summary: "A clear description long enough to meet our project listing requirements.",
    stage: "Idea",
    projectType: "Other",
    tags: [],
    rolesNeeded: [],
    status: "open",
  }));
  await assertFails(limited(doc(db, "projects", "long-title"), {
    ownerId: "creator-1",
    title: "x".repeat(81),
    capacity: 2, filled: 0, description: "Detailed project goals and responsibilities. ".repeat(4),
    summary: "A clear description long enough to meet our project listing requirements.",
    stage: "Idea",
    projectType: "Other",
    tags: [],
    rolesNeeded: [],
    status: "open",
  }));
});

test("only the profile owner can load and save their onboarding data", async () => {
  const profile = uid => doc(account(uid).firestore(), "users", "alice");
  await assertSucceeds(setDoc(profile("alice"), { uid: "alice", fullName: "Alice" }));
  await assertSucceeds(setDoc(profile("alice"), { onboardingCompleted: true }, { merge: true }));
  assert.equal((await getDoc(profile("alice"))).data().onboardingCompleted, true);
  await assertFails(getDoc(profile("bob")));
  await assertFails(setDoc(profile("bob"), { uid: "alice" }));
  await assertFails(getDoc(doc(testEnv.unauthenticatedContext().firestore(), "users", "alice")));
});

test("project choices are private to the signed-in account", async () => {
  const profile = uid => doc(account(uid).firestore(), "users", "liker");
  await assertSucceeds(setDoc(profile("liker"), { uid: "liker", projectChoices: { example: "Liked" } }, { merge: true }));
  await assertFails(getDoc(profile("another")));
  await assertFails(setDoc(profile("another"), { projectChoices: {} }, { merge: true }));
  assert.equal((await getDoc(profile("liker"))).data().projectChoices.example, "Liked");
});

test("only accepted participants can chat, and only owners can decide", async () => {
  const as = uid => account(uid).firestore();
  const owner = as("host"), guest = as("guest"), outsider = as("outsider");
  await testEnv.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(),"projects","alpha"), {
      ownerId:"host",ownerName:"Host",title:"Alpha",status:"open"
    });
  });
  const ref = db => doc(db,"requests","alpha_guest");
  const message = db => doc(ref(db),"messages","first");
  const payload = {senderId:"guest",text:"Hello",createdAt:serverTimestamp()};
  const request = {projectId:"alpha",title:"Alpha",ownerId:"host",ownerName:"Host",
    requesterId:"guest",requesterName:"Guest",status:"pending",createdAt:serverTimestamp()};
  await assertFails(limited(ref(guest),{...request,status:"accepted"}));
  await assertSucceeds(limited(ref(guest),request));
  await assertFails(getDoc(ref(outsider)));
  await assertFails(setDoc(message(guest),payload));
  await assertFails(updateDoc(ref(guest),{status:"accepted"}));
  await assertFails(updateDoc(ref(owner),{status:"accepted",requesterId:"outsider"}));
  await assertSucceeds(deleteDoc(ref(guest)));
  await pause(850);
  await assertSucceeds(limited(ref(guest),request));
  const photoRef = db => doc(ref(db),"messages","photo");
  const photo = {...payload,text:"",photo:Bytes.fromUint8Array(new Uint8Array([1,2,3]))};
  await assertFails(setDoc(photoRef(guest),photo));
  const receipt = db => doc(ref(db),"receipts","guest");
  await assertFails(setDoc(receipt(guest),{read:serverTimestamp()}));
  const typing = db => doc(ref(db),"typing","guest");
  await assertFails(setDoc(typing(guest),{at:serverTimestamp()}));
  const call = db => doc(ref(db),"calls","one");
  const offer = {caller:"guest",status:"ringing",offer:"audio offer",createdAt:serverTimestamp()};
  await assertFails(setDoc(call(guest),offer));
  await assertSucceeds(updateDoc(ref(owner),{status:"accepted"}));
  await assertSucceeds(setDoc(receipt(guest),{delivered:serverTimestamp()}));
  await assertSucceeds(updateDoc(receipt(guest),{read:serverTimestamp()}));
  await assertSucceeds(getDoc(receipt(owner)));
  await assertFails(getDoc(receipt(outsider)));
  await assertFails(updateDoc(receipt(owner),{read:serverTimestamp()}));
  await assertFails(updateDoc(receipt(guest),{read:new Date(0)}));
  await assertFails(updateDoc(receipt(guest),{read:new Date(Date.now()+86400000)}));
  await assertFails(setDoc(receipt(guest),{text:"draft"}));
  await assertSucceeds(setDoc(typing(guest),{at:serverTimestamp()}));
  await assertSucceeds(getDoc(typing(owner)));
  await assertFails(getDoc(typing(outsider)));
  await assertFails(setDoc(typing(owner),{at:serverTimestamp()}));
  await assertFails(setDoc(typing(guest),{at:serverTimestamp(),text:"draft"}));
  await assertFails(deleteDoc(typing(owner)));
  await assertSucceeds(deleteDoc(typing(guest)));
  await assertFails(setDoc(call(owner),offer));
  await assertSucceeds(setDoc(call(guest),offer));
  await assertFails(getDoc(call(outsider)));
  await assertFails(deleteDoc(call(outsider)));
  const answer = {status:"answered",answer:"audio answer"};
  await assertFails(updateDoc(call(guest),answer));
  await assertFails(updateDoc(call(outsider),answer));
  await assertSucceeds(updateDoc(call(owner),answer));
  await assertFails(updateDoc(call(owner),answer));
  await assertSucceeds(deleteDoc(call(guest)));
  await assertFails(setDoc(photoRef(guest),{...photo,photo:"invalid"}));
  await assertFails(setDoc(photoRef(guest),{...photo,photo:Bytes.fromUint8Array(new Uint8Array(350001))}));
  await assertFails(setDoc(photoRef(outsider),{...photo,senderId:"outsider"}));
  await assertSucceeds(setDoc(photoRef(guest),photo));
  await assertSucceeds(getDoc(photoRef(owner)));
  await assertFails(getDoc(photoRef(outsider)));
  await assertFails(setDoc(message(owner),payload));
  await assertSucceeds(setDoc(message(guest),payload));
  await assertSucceeds(getDoc(message(owner)));
  await assertFails(getDoc(message(outsider)));
  await assertFails(setDoc(doc(ref(outsider),"messages","other"),{...payload,senderId:"outsider"}));
  const notice = {text:"",deleted:true};
  await assertFails(deleteDoc(photoRef(guest)));
  await assertFails(deleteDoc(message(owner)));
  await assertFails(deleteDoc(message(outsider)));
  await assertFails(updateDoc(message(guest),notice));
  await assertSucceeds(deleteDoc(message(guest)));
  assert.equal((await getDoc(message(owner))).exists(),false);
  await testEnv.withSecurityRulesDisabled(async context=>{
    await setDoc(message(context.firestore()),{...payload,createdAt:new Date(Date.now()-61000)});
  });
  await assertFails(deleteDoc(message(guest)));
  await assertFails(updateDoc(message(owner),notice));
  await assertFails(updateDoc(message(guest),{...notice,text:"changed"}));
  await assertFails(updateDoc(message(guest),{...notice,createdAt:serverTimestamp()}));
  await assertSucceeds(updateDoc(message(guest),notice));
  assert.equal((await getDoc(message(owner))).data().text,"");
  await assertFails(updateDoc(message(guest),{deleted:false,text:"restore"}));
  await assertFails(deleteDoc(ref(guest)));
  const rejected = db => doc(db,"requests","alpha_outsider");
  await assertSucceeds(limited(rejected(outsider),{...request,requesterId:"outsider"}));
  await assertSucceeds(updateDoc(rejected(owner),{status:"rejected"}));
  await assertFails(updateDoc(rejected(owner),{status:"accepted"}));
  await assertFails(setDoc(doc(rejected(outsider),"calls","one"),{...offer,caller:"outsider"}));
  await assertFails(setDoc(doc(rejected(outsider),"messages","first"),{...payload,senderId:"outsider"}));
});

test("only verified participants in the accepted chat may get its unexpired TURN credentials", async () => {
  const as = (uid, verified=true) => account(uid,{email_verified:verified}).firestore();
  const relay = (db,id="pair") => doc(db,"requests",id,"voiceConfig","relay");
  await testEnv.withSecurityRulesDisabled(async context=>{
    const db=context.firestore();
    for (const id of ["pair","pending","rejected","expired"]) {
      await setDoc(doc(db,"requests",id),{ownerId:"a",requesterId:"b",status:["pair","expired"].includes(id)?"accepted":id});
      await setDoc(relay(db,id),{expiresAt:new Date(Date.now()+(id==="expired"?-60000:60000))});
    }
  });
  for (const uid of ["a","b"]) await assertSucceeds(getDoc(relay(as(uid))));
  for (const id of ["pending","rejected","expired"]) await assertFails(getDoc(relay(as("a"),id)));
  await assertFails(getDoc(relay(as("other"))));
  await assertFails(getDoc(relay(as("a",false))));
  await assertFails(getDoc(relay(testEnv.unauthenticatedContext().firestore())));
  await assertFails(setDoc(relay(as("a")),{servers:"[]"}));
  await assertFails(getDocs(collection(as("a"),"requests","pair","voiceConfig")));
  await assertFails(getDoc(doc(as("a"),"voiceConfig","relay")));
});

test("only an atomic acceptance fills a spot and the last spot cannot be double booked", async () => {
  const as = uid => account(uid).firestore();
  const owner = as("lead");
  const project = doc(owner,"projects","team");
  const listing = {ownerId:"lead",ownerName:"Lead",title:"Team",status:"open",summary:"A short summary of our project",
    projectType:"Other",stage:"Idea",rolesNeeded:[],tags:[],capacity:1,filled:0,description:"Goals and timeline. ".repeat(10)};
  for (const invalid of [{capacity:0},{capacity:1.5},{description:"short"},{filled:1}]) {
    await assertFails(limited(project,{...listing,...invalid}));
  }
  await assertSucceeds(limited(project,listing));
  const apply = uid => limited(doc(as(uid),"requests","team_"+uid),{ownerId:"lead",ownerName:"Lead",title:"Team",
    projectId:"team",requesterId:uid,requesterName:uid,status:"pending",createdAt:serverTimestamp()});
  await assertSucceeds(apply("one"));
  await assertSucceeds(apply("two"));
  const ref = uid => doc(owner,"requests","team_"+uid);
  await assertFails(updateDoc(ref("one"),{status:"accepted"}));
  await assertFails(updateDoc(project,{filled:1}));
  function accept(ids,filled) {
    const batch = writeBatch(owner);
    batch.update(project,{filled});
    batch.set(doc(project,"private","allocation"),{requestId:"team_"+ids[0]});
    for (const uid of ids) batch.update(ref(uid),{status:"accepted"});
    return batch.commit();
  }
  await assertFails(accept(["one","two"],1));
  await assertSucceeds(accept(["one"],1));
  await assertFails(accept(["two"],2));
  await assertFails(apply("late"));
  await assertSucceeds(updateDoc(ref("two"),{status:"rejected"}));
  assert.equal((await getDoc(project)).data().filled,1);
});

test("project chat is shared only with accepted members and private history stays private", async () => {
  const as = uid=>account(uid).firestore();
  const room = db=>collection(db,"rooms","group","messages");
  await testEnv.withSecurityRulesDisabled(async ctx=>{
    const db = ctx.firestore();
    await setDoc(doc(db,"projects","group"),{ownerId:"host",ownerName:"Host"});
    for (const uid of ["a","b","c","d","pending","rejected"]) {
      await setDoc(doc(db,"requests","group_"+uid),{projectId:"group",ownerId:"host",requesterId:uid,
        requesterName:uid,status:uid.length===1?"accepted":uid});
    }
    await setDoc(doc(db,"requests","group_a","messages","old"),{text:"private"});
  });
  const a=as("a"), b=as("b"), host=as("host");
  const roster = db=>getDocs(query(collection(db,"requests"),where("projectId","==","group"),where("status","==","accepted")));
  assert.equal((await assertSucceeds(roster(a))).size,4);
  await assertFails(roster(as("pending")));
  await assertFails(roster(as("stranger")));
  await assertFails(getDocs(query(collection(a,"requests"),where("projectId","==","group"))));
  const payload={senderName:"a",senderId:"a",text:"hi team",createdAt:serverTimestamp()};
  await assertSucceeds(limited(doc(room(a),"one"),payload));
  for (const uid of ["host","a","b","c","d"]) {
    await assertSucceeds(getDocs(room(as(uid))));
  }
  for (const uid of ["pending","rejected","stranger"]) {
    await assertFails(getDocs(room(as(uid))));
    await assertFails(limited(doc(room(as(uid)),"other"),{...payload,senderId:uid,senderName:uid}));
  }
  await assertFails(getDoc(doc(b,"requests","group_a","messages","old")));
  await assertFails(limited(doc(room(b),"spoof"),{...payload,senderId:"b"}));
  await assertSucceeds(updateDoc(doc(room(b),"one"),{"reactions.b":"❤️"}));
  await assertSucceeds(updateDoc(doc(room(a),"one"),{"reactions.a":"😂"}));
  await assertFails(updateDoc(doc(room(b),"one"),{"reactions.a":"🔥"}));
  await assertFails(updateDoc(doc(room(b),"one"),{reactions:{b:"🔥"}}));
  await assertFails(updateDoc(doc(room(a),"one"),{"reactions.a":"invalid"}));
  await assertFails(updateDoc(doc(room(as("pending")),"one"),{"reactions.pending":"🔥"}));
  await assertFails(deleteDoc(doc(room(host),"one")));
  await assertSucceeds(deleteDoc(doc(room(a),"one")));
  await assertSucceeds(limited(doc(room(host),"photo"),{...payload,senderId:"host",senderName:"Host",photo:Bytes.fromUint8Array(new Uint8Array([1]))}));
  await assertSucceeds(setDoc(doc(a,"rooms","group","typing","a"),{at:serverTimestamp(),name:"a"}));
  await assertFails(setDoc(doc(b,"rooms","group","typing","a"),{at:serverTimestamp(),name:"a"}));
  await assertSucceeds(getDocs(collection(b,"rooms","group","typing")));
  await assertSucceeds(setDoc(doc(a,"rooms","group","receipts","a"),{read:serverTimestamp()}));
  const status=doc(a,"rooms","group","receipts","a");
  await assertSucceeds(updateDoc(status,{delivered:serverTimestamp()}));
  await assertFails(updateDoc(status,{delivered:new Date(0)}));
  await assertFails(setDoc(status,{delivered:serverTimestamp()}));
  await assertFails(updateDoc(doc(b,"rooms","group","receipts","a"),{delivered:serverTimestamp()}));
  await assertFails(getDocs(collection(as("pending"),"rooms","group","receipts")));
});

test("member profile fields are separate from private data and project links require acceptance", async ()=>{
  const me=account("member").firestore();
  const visitor=account("viewer").firestore();
  const profile = db=>doc(db,"members","member");
  const data={fullName:"Example",username:"name",bio:"Hello",interests:["Music"],linkedin:"",instagram:"",github:""};
  await assertSucceeds(setDoc(profile(me),data));
  await assertSucceeds(getDoc(profile(visitor)));
  await assertFails(getDoc(profile(testEnv.unauthenticatedContext().firestore())));
  await assertFails(getDocs(collection(visitor,"members")));
  await assertFails(setDoc(profile(visitor),data));
  await assertFails(updateDoc(profile(me),{email:"private@example.com"}));
  await assertFails(getDoc(doc(visitor,"users","member")));
  const link=doc(me,"members","member","projects","example");
  await assertFails(setDoc(link,{joined:true}));
  await testEnv.withSecurityRulesDisabled(async ctx=>{
    await setDoc(doc(ctx.firestore(),"requests","example_member"),{projectId:"example",status:"accepted",requesterId:"member",ownerId:"host"});
  });
  await assertSucceeds(setDoc(link,{joined:true}));
  await assertSucceeds(getDocs(collection(visitor,"members","member","projects")));
});

test("group audio, sender aliases and reply references stay inside accepted rooms", async ()=>{
  const as=uid=>account(uid).firestore();
  const a=as("caller"), b=as("other"), guest=as("outsider");
  await testEnv.withSecurityRulesDisabled(async ctx=>{
    const db=ctx.firestore();
    await setDoc(doc(db,"projects","audio"),{ownerId:"caller",ownerName:"Alex"});
    await setDoc(doc(db,"requests","audio_other"),{projectId:"audio",requesterName:"Robin",requesterId:"other",ownerId:"caller",status:"accepted"});
  });
  const participant=(db,id)=>doc(db,"rooms","audio","participants",id);
  const presence=(name,key)=>({name,token:key.repeat(36),at:serverTimestamp()});
  await assertSucceeds(setDoc(doc(a,"users","caller"),{uid:"caller",chatName:"Ace"}));
  await assertFails(setDoc(participant(guest,"outsider"),presence("Alex","b")));
  await assertFails(setDoc(participant(a,"other"),presence("Ace","a")));
  await assertSucceeds(setDoc(participant(a,"caller"),presence("Ace","a")));
  await assertSucceeds(setDoc(participant(b,"other"),presence("Robin","b")));
  const signal=db=>doc(participant(db,"other"),"signals","caller");
  const offer={from:"a".repeat(36),to:"b".repeat(36),at:serverTimestamp(),sdp:"audio"};
  await assertFails(setDoc(signal(b),offer));
  await assertFails(setDoc(signal(a),{...offer,to:"x".repeat(36)}));
  await assertSucceeds(setDoc(signal(a),offer));
  await assertSucceeds(getDoc(signal(b)));
  await assertFails(getDoc(signal(guest)));
  await assertFails(deleteDoc(participant(a,"other")));
  const msg=(db,id)=>doc(db,"rooms","audio","messages",id);
  const text={text:"hello",senderName:"Ace",senderId:"caller",createdAt:serverTimestamp()};
  await assertSucceeds(limited(msg(a,"first"),text));
  await assertFails(limited(msg(a,"missing"),{...text,replyTo:"unknown"}));
  await assertFails(limited(msg(a,"invalid"),{...text,senderName:"Other"}));
  await assertSucceeds(limited(msg(b,"reply"),{...text,senderId:"other",senderName:"Robin",replyTo:"first"}));
  await pause(350);
  const mention=id=>limited(msg(a,"mention-"+id),{...text,text:"@Robin hello",mentions:[{id,start:0,end:6}]});
  await assertFails(mention("outsider"));
  await assertFails(mention("caller"));
  await assertSucceeds(mention("other"));
  const tags=Array.from({length:5},(_,i)=>({id:"other",start:7*i,end:7*i+6}));
  await pause(350);
  await assertSucceeds(limited(msg(a,"multi"),{...text,text:"@Robin ".repeat(5),mentions:tags}));
  await assertSucceeds(deleteDoc(msg(a,"first")));
  assert.equal((await getDoc(msg(b,"reply"))).data().replyTo,"first");
});

test("departures release exactly one seat and revoke room access",async()=>{
  const as=uid=>account(uid).firestore();
  const host=as("host"), a=as("a"), b=as("b");
  const project=db=>doc(db,"projects","departure");
  const pair=(db,id)=>doc(db,"requests","departure_"+id);
  const room=db=>collection(db,"rooms","departure","messages");
  await testEnv.withSecurityRulesDisabled(async ctx=>{
    const db=ctx.firestore();
    await setDoc(project(db),{ownerId:"host",status:"open",capacity:2,filled:2,title:"Demo"});
    for(const id of ["a","b"]){
      await setDoc(pair(db,id),{ownerId:"host",requesterId:id,requesterName:id,projectId:"departure",status:"accepted"});
      await setDoc(doc(db,"members",id,"projects","departure"),{joined:true});
    }
  });
  function release(db,id,filled){
    const batch=writeBatch(db);
    batch.update(project(db),{filled});
    batch.set(doc(project(db),"private","allocation"),{requestId:"departure_"+id});
    batch.update(pair(db,id),{status:"departed"});
    batch.delete(doc(db,"members",id,"projects","departure"));
    return batch.commit();
  }
  await assertSucceeds(getDocs(room(a)));
  await assertSucceeds(limited(doc(room(b),"active"),{senderName:"b",senderId:"b",createdAt:serverTimestamp(),text:"@a",mentions:[{id:"a",start:0,end:2}]}));
  await assertFails(updateDoc(pair(a,"a"),{status:"departed"}));
  await assertFails(release(a,"b",1));
  await assertFails(release(a,"a",0));
  await assertSucceeds(release(a,"a",1));
  await assertFails(limited(doc(room(b),"stale"),{senderName:"b",senderId:"b",createdAt:serverTimestamp(),text:"@a",mentions:[{id:"a",start:0,end:2}]}));
  await assertFails(getDocs(room(a)));
  await assertFails(release(host,"a",0));
  await assertSucceeds(getDocs(room(b)));
  await assertSucceeds(release(host,"b",0));
  await assertFails(getDocs(room(b)));
  assert.equal((await getDoc(project(host))).get("filled"),0);
  await assertFails(updateDoc(pair(b,"b"),{status:"accepted"}));
  await assertSucceeds(limited(pair(b,"b"),{ownerId:"host",ownerName:"Project owner",requesterId:"b",requesterName:"B",projectId:"departure",title:"Demo",createdAt:serverTimestamp(),status:"pending"}));
  await assertFails(getDocs(room(b)));
});

test("unverified accounts may create only the initial signup acknowledgement", async()=>{
  const uid="new-signup";
  const db=account(uid,{email_verified:false}).firestore();
  const self=doc(db,"users",uid);
  const agreement={uid,termsVersion:"2026-12-25",termsAcceptedAt:serverTimestamp()};
  await assertFails(setDoc(self,{...agreement,fullName:"Name"}));
  await assertFails(setDoc(doc(db,"users","other"),agreement));
  await assertSucceeds(setDoc(self,agreement));
  await assertFails(getDoc(self));
  await assertFails(getDocs(collection(db,"projects")));
  await assertFails(getDoc(doc(db,"members","alice")));
  await assertFails(getDoc(doc(db,"requests","alpha_new-signup")));
  const verified=account(uid).firestore();
  const profile=doc(verified,"users",uid);
  await assertSucceeds(updateDoc(profile,{username:"builder",updatedAt:serverTimestamp()}));
  await assertFails(updateDoc(profile,{termsVersion:"changed"}));
  await assertFails(getDocs(collection(verified,"users")));
  for(const field of ["role","admin","password","passwordHash","accessToken","email"])
    await assertFails(updateDoc(profile,{[field]:"invalid"}));
});

test("public projects reject private fields and invalid updates",async()=>{
  const db=account("publisher").firestore();
  const ref=doc(db,"projects","safe-listing");
  const data={ownerId:"publisher",ownerName:"Publisher",title:"Team",status:"open",
    summary:"A short summary of our project",projectType:"Other",stage:"Idea",
    rolesNeeded:[],tags:[],capacity:1,filled:0,description:"Goals and timeline. ".repeat(10)};
  await assertFails(limited(ref,{...data,ownerEmail:"private@example.com"}));
  await assertFails(setDoc(ref,data));
  await assertSucceeds(limited(ref,data));
  await assertFails(limited(doc(db,"projects","too-fast"),data));
  await assertFails(updateDoc(ref,{password:"invalid"}));
  await assertFails(updateDoc(ref,{status:"invalid"}));
  await assertSucceeds(updateDoc(ref,{status:"completed",updatedAt:serverTimestamp()}));
});

test("session history is private and sign-out cuts off old authentication times",async()=>{
  const uid="secure";
  const now=Math.floor(Date.now()/1000);
  const old=account(uid,{auth_time:now-60}).firestore();
  const cutoff=doc(old,"security",uid);
  const event=doc(cutoff,"logins",String(now-60));
  await assertSucceeds(setDoc(event,{time:now-60,device:"Mobile"}));
  await assertFails(getDoc(doc(account("other").firestore(),event.path)));
  await assertFails(setDoc(doc(cutoff,"logins","wrong"),{time:now,device:"Desktop"}));
  await assertSucceeds(setDoc(cutoff,{revokedAt:serverTimestamp()}));
  await assertFails(getDoc(doc(old,"users",uid)));
  await assertFails(getDocs(collection(old,"projects")));
  await assertFails(deleteDoc(cutoff));
  const fresh=account(uid,{auth_time:now+60}).firestore();
  await assertSucceeds(getDoc(doc(fresh,"users",uid)));
});
