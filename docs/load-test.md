# Swipr · 1,000 simultaneous Firestore clients

All 1,000 clients received the new project. All 100 requests and 100 messages arrived. Under the combined write burst, half the messages took about 27 seconds or longer to appear. Do not use this as a production capacity estimate.

## Method

One Mac hosted the Node driver and Firestore emulator with the repository rules. The driver seeded 1,000 distinct simulated verified users, 100 open listings and 100 accepted collaborations in a demo project. It started all clients together, waited for initial server snapshots of private profiles, requests and owned projects, then switched the owned-project listeners to Explore. The 200 team members also watched their room messages. One client posted a new project. After its delivery, 100 applicants requested spots while 100 existing members each sent one message across 100 rooms. Each write used the app's atomic rate-limit record.

## Results in milliseconds

| Measurement | Samples | Median | 95th percentile | Maximum |
|---|---:|---:|---:|---:|
| homeReady | 1000 | 6989 | 7245 | 7280 |
| exploreReady | 1000 | 3664 | 4877 | 4990 |
| projectSeen | 1000 | 3381 | 3890 | 3938 |
| postAck | 1 | 1461 | 1461 | 1461 |
| chatAck | 100 | 27376 | 64755 | 66109 |
| messageSeen | 100 | 27379 | 64756 | 66112 |
| applyAck | 100 | 34216 | 65429 | 67452 |
| requestSeen | 100 | 8647 | 14593 | 15265 |

Ready measures the initial server snapshots for the modeled queries. Seen measures elapsed time from write initiation to the recipient listener. Ack measures when the sending SDK confirmed the commit. A listener can receive a change before the sender gets confirmation. There were zero client-reported failures. The emulator emitted four internal permission-trace serialization warnings. One Node process handled all clients and recorded a peak sampled resident memory of 2,457 MiB. Local resource contention and SDK retries may affect timings.

## First-page comparison

A separate run with a new emulator and the same user count limited the Explore query to the 20 newest projects. Initial documents fell from 100,000 to 20,000. Median Explore readiness fell from 3,664 ms to 833 ms and the 95th percentile from 4,877 ms to 1,266 ms. This run covered initial reads only. It did not measure write performance. The counts are delivered documents, not a billing estimate.

Before deploying pagination, handle skipped and already liked items, a separate Likes lookup, search across pages and required indexes. The full rerun below measures the implementation. This is one run per scenario, covering selected SDK operations only. Browser rendering, Firebase Auth, App Check, network delays, calls, photo traffic and sustained use were outside the test.

## Repeat from the project root with Java 21

```sh
export JAVA_TOOL_OPTIONS="-Xmx2304m -XX:ActiveProcessorCount=6"
node_modules/.bin/firebase emulators:exec --only firestore --project demo-swipr-load "node --max-old-space-size=2304 scripts/load-local.mjs 1000 --baseline"
node_modules/.bin/firebase emulators:exec --only firestore --project demo-swipr-load "node --max-old-space-size=2304 scripts/load-local.mjs 1000 --first-page"
```


## Full rerun with pagination

The same demo project, workload and heap limits ran against the new Explore and chat query builders. Run the full optimized workload with the following command using the same environment as above.

```sh
node_modules/.bin/firebase emulators:exec --only firestore --project demo-swipr-load "node --max-old-space-size=2304 scripts/load-local.mjs 1000"
```

Times are in milliseconds. Each run included 1,000 distinct client identities.

| Operation | Count in each | Before median | After median | Before p95 | After p95 | Before max | After max |
|---|---:|---:|---:|---:|---:|---:|---:|
| homeReady | 1000 | 6989 | 6798 | 7245 | 7063 | 7280 | 7089 |
| exploreReady | 1000 | 3664 | 784 | 4877 | 1171 | 4990 | 1196 |
| projectSeen | 1000 | 3381 | 796 | 3890 | 875 | 3938 | 889 |
| postAck | 1 | 1461 | 838 | 1461 | 838 | 1461 | 838 |
| chatAck | 100 | 27376 | 24724 | 64755 | 63306 | 66109 | 68115 |
| messageSeen | 100 | 27379 | 24725 | 64756 | 63306 | 66112 | 68116 |
| applyAck | 100 | 34216 | 34304 | 65429 | 65380 | 67452 | 68787 |
| requestSeen | 100 | 8647 | 4356 | 14593 | 10385 | 15265 | 12436 |

The first Explore page delivered 20,000 documents instead of 100,000. The sampled peak memory of the Node driver fell from 2,457 MiB to 1,880 MiB. These are test-machine measurements. Each test posted one project and measured its delivery to all 1,000 listeners. All 100 requests and all 100 messages arrived in both tests. Both returned zero client errors.

The long delays under simultaneous writes remain. Request acknowledgements barely changed and the slowest message took 68.116 seconds. Do not infer that production is ready for 1,000 simultaneous users from these two runs. The harness measures selected Firestore operations. It does not run React, simulate device networking or measure every notification subscription. It cannot attribute small timing differences to any specific code change. For further diagnosis, isolate the load driver from the database on a dedicated staging project with an agreed cost allowance.

Browser checks separately exercised Home, two full Explore pages, category and search results on a third page, Saved and Likes, a project post, approval, two-way messaging, receipts, unread counts, profile editing and a mobile background. The set of 20 compact theme variants occupies about 3.9 MiB total versus about 14.7 MiB of originals. A selected theme loads its matching variant. Desktop retains the original 4K assets.

## Chat delivery follow-up

The mixed run again connected 1,000 clients, including 200 chat participants. The same 100 members sent a message each while 100 other users applied to projects. The driver now calls the web app's commitMessage with auto-generated document IDs and verifies both the sender and text at the receiving end. The previous driver used a fixed ID per room. Both versions use atomic rate permits. The chat-only control omits the applications while keeping the clients and subscriptions.

| Scenario | Messages received | Median ms | p95 ms | Maximum ms |
|---|---:|---:|---:|---:|
| Previous mixed run | 100 | 24725 | 63306 | 68116 |
| Current mixed run | 100 | 21036 | 67650 | 69009 |
| Current chat-only control | 100 | 173 | 219 | 224 |
| Experimental split request listeners, mixed | 100 | 17807 | 69078 | 74195 |

All mixed runs delivered all 100 requests. No client errors occurred. The emulator logged warnings serializing permission traces. Separate incoming and outgoing subscriptions increased the worst delays and were discarded. The chat-only result is a diagnostic, not a before-and-after comparison. The mixed run showed a lower median and worse tail delays. The difference cannot be attributed to the browser changes. This simulation has no typing events, delivery receipts or React rendering. It does not test 1,000 simultaneous senders.

Run the previous full optimized command with the current code for the mixed workload. Append --chat-only after 1000 inside the quoted command for the control.

In a separate local two-browser test the typing signal appeared and cleared in both directions. The two messages appeared in 73 and 67 ms including the browser click. Read ticks, unread count and clearing passed. All 18 Firestore rules tests passed. No production load was generated.

An emulator-only variant checked request participant identity before session state. All 100 messages arrived, with median 28,901 ms, p95 65,685 ms and maximum 67,067 ms. Median request delivery rose to 22,873 ms. This variant was discarded. The production rules are unchanged. The mixed workload still had severe delays, so the browser changes were held locally pending validation on separate staging infrastructure.
