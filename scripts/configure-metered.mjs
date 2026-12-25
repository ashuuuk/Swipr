// Trusted operator process. Never import this file into the browser build.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { parseRelay } from "../src/services/voiceRelay.js";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const emulator = process.env.FIRESTORE_EMULATOR_HOST;
if (emulator && emulator !== "127.0.0.1:8080") throw new Error("Unexpected emulator");
const project = emulator ? "demo-swipr" : "swipr-35069";
const base = emulator ? "http://"+emulator : "https://firestore.googleapis.com";
const root = base+"/v1/projects/"+project+"/databases/(default)/documents";
const lifetime = 14400;
const domain = (process.env.METERED_DOMAIN || "").trim().replace(/^https:\/\//,"").replace(/\/$/,"");
const secret = process.env.METERED_SECRET_KEY;
if (!emulator && (!/^[a-z0-9-]+\.metered\.(live|ca)$/.test(domain) || !secret)) {
  throw new Error("Missing Metered developer domain or secret key.");
}

async function issue() {
  if (emulator) return parseRelay(process.env.TEST_ICE_JSON);
  const endpoint = new URL("https://"+domain+"/api/v1/turn/credential");
  endpoint.searchParams.set("secretKey",secret);
  const response = await fetch(endpoint,{method:"POST",redirect:"error",signal:AbortSignal.timeout(15000),
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({expiryInSeconds:lifetime,label:"Swipr voice"})
  }).catch(()=>{throw new Error("Could not reach Metered");});
  if (!response.ok) throw new Error("Metered returned HTTP "+response.status);
  const data = await response.json().catch(()=>null);
  if (Number(data?.expiryInSeconds)!==lifetime || !data.username || !data.password)
    throw new Error("Metered did not confirm the requested expiration.");
  return parseRelay(JSON.stringify({username:data.username,credential:data.password,urls:[
    "turn:global.relay.metered.ca:80","turn:global.relay.metered.ca:80?transport=tcp",
    "turn:global.relay.metered.ca:443","turns:global.relay.metered.ca:443?transport=tcp"
  ]}));
}

async function refresh() {
  const token=emulator?"owner":execFileSync("gcloud",["auth","print-access-token"],{encoding:"utf8"}).trim();
  async function firestore(path,method="GET",body) {
    const res=await fetch(root+path,{method,redirect:"error",headers:{Authorization:"Bearer "+token,
      "Content-Type":"application/json"},body:JSON.stringify(body)});
    if (res.status===404 && method==="GET") return null;
    if (!res.ok) throw new Error("Firestore returned HTTP "+res.status);
    return res.json();
  }
  const rows=await firestore(":runQuery","POST",{structuredQuery:{
    select:{fields:[{fieldPath:"__name__"}]},from:[{collectionId:"requests"}],
    where:{fieldFilter:{field:{fieldPath:"status"},op:"EQUAL",value:{stringValue:"accepted"}}}
  }});
  const pairs=rows.filter(r=>r.document);
  let issued=0;
  const due=[];
  for (const row of pairs) {
    const id=encodeURIComponent(row.document.name.split("/").pop());
    const path="/requests/"+id+"/voiceConfig/relay";
    const old=await firestore(path);
    const expiry=Date.parse(old?.fields?.expiresAt?.timestampValue) || 0;
    // Give missing and expired pairs priority on plans with a credential cap.
    if (expiry<=Date.now()+15*60*1000) due.push({path,expiry});
  }
  for (const {path} of due.sort((a,b)=>a.expiry-b.expiry)) {
    const expiresAt=new Date(Date.now()+lifetime*1000).toISOString();
    const servers=await issue();
    const fields={servers:{stringValue:JSON.stringify(servers)},expiresAt:{timestampValue:expiresAt}};
    await firestore(path,"PATCH",{fields});
    const stored=await firestore(path);
    if (stored.fields.servers.stringValue!==fields.servers.stringValue) throw new Error("Readback failed");
    issued++;
  }
  console.log("Accepted chats:",pairs.length,"Temporary credentials issued:",issued);
}
do {
  try {
    await refresh();
  } catch (error) {
    if (!process.argv.includes("--watch")) throw error;
    console.warn("Relay refresh failed. Retrying in two minutes.");
  }
  if (!process.argv.includes("--watch")) break;
  await sleep(120000);
} while(true);
