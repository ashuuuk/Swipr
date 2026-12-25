import { commitMessage } from "../src/services/chatWrite.js";
// Local only. Run via firebase emulators:exec --only firestore --project demo-swipr-load "node scripts/load-local.mjs".
import {
  explorePage,
  recentChat,
  PAGE_SIZE,
} from "../src/services/feedQueries.js";
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import {
  doc,
  collection,
  query,
  where,
  or,
  onSnapshot,
  writeBatch,
  serverTimestamp,
  setLogLevel,
} from "firebase/firestore";
import { readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
const projectId = "demo-swipr-load";
if (
  !/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST || "") ||
  process.env.GCLOUD_PROJECT !== projectId
)
  throw Error("Use a fresh local demo-swipr-load Firestore emulator");
const count = Number(process.argv[2] || 1000);
if (!Number.isInteger(count) || count < 10 || count > 1000 || count % 10)
  throw Error("Choose 10 to 1000 in tens");
const chatOnly = process.argv.includes("--chat-only");
const compare = process.argv.includes("--first-page");
const baseline = process.argv.includes("--baseline");
const n = count / 10,
  index = Array.from({ length: count }, (_, i) => i),
  owners = index.slice(0, n);
const env = await initializeTestEnvironment({
  projectId,
  firestore: {
    host: "127.0.0.1",
    port: Number(process.env.FIRESTORE_EMULATOR_HOST.split(":")[1]),
    rules: readFileSync("firestore.rules", "utf8"),
  },
});
const uid = (i) => "builder" + i,
  pid = (i) => "project" + i;
const listing = (i) => ({
  ownerId: uid(i),
  ownerName: uid(i),
  title: "Example project " + i,
  summary: "Create a digital library for students.",
  description: "Research and build a catalogue of campus resources. ".repeat(8),
  capacity: 5,
  filled: 0,
  tags: ["Research"],
  rolesNeeded: ["Designer"],
  stage: "Idea",
  projectType: "Software / Coding",
  status: "open",
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});
const pair = (i, j, status) => ({
  projectId: pid(i),
  ownerId: uid(i),
  ownerName: uid(i),
  requesterId: uid(j),
  requesterName: uid(j),
  title: listing(i).title,
  status,
  createdAt: serverTimestamp(),
});
const now = () => performance.now(),
  start = now(),
  stats = {},
  errors = {},
  stops = [],
  seen = new Set();
let total = 0,
  peak = 0;
function log(...args) {
  console.log(Math.round((now() - start) / 1000) + "s", ...args);
}
function sample(label, t) {
  (stats[label] ??= []).push(Math.round(now() - t));
}
function summary() {
  return Object.fromEntries(
    Object.entries(stats).map(([label, v]) => {
      const x = v.slice().sort((a, b) => a - b);
      return [
        label,
        {
          count: x.length,
          medianMs: x[Math.ceil(x.length * 0.5) - 1],
          p95Ms: x[Math.ceil(x.length * 0.95) - 1],
          maxMs: x.at(-1),
        },
      ];
    })
  );
}
function error(key, e) {
  const label = key + " " + (e.code || e.message);
  errors[label] = (errors[label] || 0) + 1;
  if (errors[label] === 1) log("ERROR", label, e.message.slice(0, 120));
}
const monitor = setInterval(() => {
  peak = Math.max(peak, Math.round(process.memoryUsage().rss / 1048576));
  log(
    "samples",
    Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, v.length])),
    "peak Node MiB",
    peak
  );
}, 5000);
const watchdog = setTimeout(() => {
  log("Timeout", summary(), errors);
  process.exit(2);
}, 230000);
setLogLevel("error");
function listen(ref, cb) {
  return new Promise((resolve) => {
    let ready = false;
    const stop = onSnapshot(
      ref,
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
        cb?.(snap, ready);
        if (!ready) {
          ready = true;
          resolve(stop);
        }
      },
      (e) => {
        error("listen", e);
        resolve(null);
      }
    );
    stops.push(stop);
  });
}
function once(label, id, t) {
  if (!t || seen.has(label + id)) return;
  seen.add(label + id);
  sample(label, t);
}
async function waitFor(label, target, ms = 20000) {
  const t = now();
  while ((stats[label]?.length || 0) < target && now() - t < ms)
    await delay(100);
}
const applyTimes = [],
  messageTimes = [];
let postTime;
try {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    for (let k = 0; k < count; k += 200) {
      const b = writeBatch(db);
      for (const i of index.slice(k, k + 200)) {
        b.set(doc(db, "users", uid(i)), {
          uid: uid(i),
          fullName: uid(i),
          onboardingCompleted: true,
          interests: ["Design"],
        });
        if (i < n) {
          b.set(doc(db, "projects", pid(i)), { ...listing(i), filled: 1 });
          b.set(
            doc(db, "requests", pid(i) + "_" + uid(n + i)),
            pair(i, n + i, "accepted")
          );
        }
      }
      await b.commit();
    }
  });
  const clients = index.map((i) =>
    env.authenticatedContext(uid(i), { email_verified: true }).firestore()
  );
  log("Starting", count, "clients", n, "projects");
  const db = (i) => clients[i],
    col = (i, path) => collection(db(i), path);
  const homeStart = now();
  const mine = await Promise.all(
    index.map(async (i) => {
      const t = now();
      const subs = await Promise.all([
        listen(doc(db(i), "users", uid(i))),
        listen(
          query(
            col(i, "requests"),
            or(
              where("ownerId", "==", uid(i)),
              where("requesterId", "==", uid(i))
            )
          ),
          (snap) => {
            if (
              i < n &&
              applyTimes[i] &&
              snap.docs.some((d) => d.get("status") === "pending")
            )
              once("requestSeen", i, applyTimes[i]);
          }
        ),
        listen(query(col(i, "projects"), where("ownerId", "==", uid(i)))),
        ...(i < 2 * n
          ? [
              listen(recentChat(db(i), pid(i % n)), (snap) => {
                if (
                  i < n &&
                  snap.docs.some(
                    (d) =>
                      d.get("senderId") === uid(n + i) &&
                      d.get("text") === "Test chat delivery"
                  )
                )
                  once("messageSeen", i, messageTimes[i]);
              }),
            ]
          : []),
      ]);
      if (subs.every(Boolean)) sample("homeReady", t);
      return subs[2];
    })
  );
  log("Home settled ms", Math.round(now() - homeStart), summary());
  mine.forEach((stop) => stop?.());
  const exploreStart = now();
  await Promise.all(
    index.map(async (i) => {
      const t = now();
      await listen(
        baseline
          ? query(col(i, "projects"), where("status", "==", "open"))
          : explorePage(db(i)),
        (snap, ready) => {
          if (!ready) {
            total += snap.size;
            if (snap.size === (baseline ? n : Math.min(n, PAGE_SIZE)))
              sample("exploreReady", t);
            else error("explore", Error("wrong count"));
          } else if (snap.docChanges().some((d) => d.doc.id === pid(count - 1)))
            once("projectSeen", i, postTime);
        }
      );
    })
  );
  log(
    "Explore settled ms",
    Math.round(now() - exploreStart),
    "initial docs",
    total,
    summary()
  );
  if (compare) {
    const ok =
      stats.homeReady?.length === count &&
      stats.exploreReady?.length === count &&
      !Object.keys(errors).length;
    console.log(
      "RESULT",
      JSON.stringify({
        ok,
        chatOnly,
        baseline,
        count,
        projects: n,
        pageSize: 20,
        initialExploreDocuments: total,
        errors,
        metrics: summary(),
      })
    );
    if (!ok) process.exitCode = 1;
  } else {
    async function commit(i, action, target, data, extra) {
      const batch = writeBatch(db(i));
      batch.set(doc(db(i), "limits", uid(i), "actions", action), {
        target,
        at: serverTimestamp(),
      });
      batch.set(target, data);
      if (extra) batch.set(doc(db(i), "users", uid(i)), extra, { merge: true });
      const t = now();
      try {
        await batch.commit();
        sample(action + "Ack", t);
      } catch (e) {
        error(action, e);
      }
    }
    postTime = now();
    await commit(
      count - 1,
      "post",
      doc(db(count - 1), "projects", pid(count - 1)),
      listing(count - 1)
    );
    await waitFor("projectSeen", count);
    log("Project reached", stats.projectSeen?.length);
    await Promise.all(
      owners.flatMap((i) => {
        const j = i + 2 * n,
          k = i + n;
        applyTimes[i] = messageTimes[i] = now();
        return [
          !chatOnly &&
            commit(
              j,
              "apply",
              doc(db(j), "requests", pid(i) + "_" + uid(j)),
              pair(i, j, "pending"),
              { uid: uid(j), projectChoices: { [pid(i)]: "Liked" } }
            ),
          commitMessage(db(k), pid(i), {
            senderId: uid(k),
            senderName: uid(k),
            text: "Test chat delivery",
          }).then(
            () => sample("chatAck", messageTimes[i]),
            (e) => error("chat", e)
          ),
        ];
      })
    );
    await Promise.all([
      !chatOnly && waitFor("requestSeen", n),
      waitFor("messageSeen", n),
    ]);
    await delay(2000);
    const ok =
      Object.keys(errors).length === 0 &&
      ["homeReady", "exploreReady", "projectSeen"].every(
        (k) => stats[k]?.length === count
      ) &&
      (chatOnly
        ? ["chatAck", "messageSeen"]
        : ["applyAck", "chatAck", "requestSeen", "messageSeen"]
      ).every((k) => stats[k]?.length === n);
    console.log(
      "RESULT",
      JSON.stringify({
        ok,
        chatOnly,
        baseline,
        count,
        projects: n,
        initialExploreDocuments: total,
        errors,
        metrics: summary(),
      })
    );
    if (!ok) process.exitCode = 1;
  }
} finally {
  clearInterval(monitor);
  stops.forEach((stop) => stop());
  await env.cleanup();
  clearTimeout(watchdog);
}
