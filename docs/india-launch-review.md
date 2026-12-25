# Swipr India launch review · 25 December 2026

Scope is the current free web service. India is the intended market. The site does not enforce a geographic boundary. This is an engineering review and draft copy for Indian counsel, not legal clearance.

## Decisions before publication

1. Identify the operator. Confirm legal name, business structure, address and any applicable registrations. Only ashutoshymi@gmail.com was supplied. Make sure someone monitors reports. Swipr hosts user content and messages. Assess its intermediary classification, grievance officer name and contact publication, complaint handling, response deadlines, lawful orders, preservation and appeals under the [current IT Rules](https://www.meity.gov.in/documents/guidelines/information-technology-intermediary-guidelines-and-digital-media-ethics-code-rules-2021-it-rules-2021-IjM5QjMtQWa). Email alone does not establish that process. Add in-app reporting, blocking and escalation for abuse and intimate imagery.
2. Decide who can join. There is no age gate. Review capacity under the [Indian Contract Act, sections 10–11](https://www.indiacode.nic.in/bitstream/123456789/2187/2/A187209.pdf#page=13). Consider an adults-only launch with appropriate age assurance. For younger users, review under-18 safeguards, verifiable parental consent and exceptions under the [DPDP Act, sections 2 and 9](https://www.meity.gov.in/static/uploads/2024/02/Digital-Personal-Data-Protection-Act-2023.pdf). A signup checkbox cannot verify age.
3. Plan for phased commencement. The [13 November 2025 notification](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf) schedules most DPDP processing and individual rights provisions 18 months later, in May 2027. Recheck amendments and implementing rules before release. Review existing [IT SPDI Rules](https://meity.gov.in/sites/upload_files/dit/files/GSR313E_10511%281%29.pdf#page=2) with counsel now, including privacy disclosures and applicable safeguards. Provide understandable notices and language options as applicable.
4. Establish retention by record type, lawful holds, deletion and recovery procedures. Include old email copies, accounts, published member snapshots, projects, requests, chats, photos, call signalling, logs and backups. Removing a project does not recursively delete its subcollections. Implement and test identity-checked access, correction, consent withdrawal and erasure. Email is currently the request channel. No guaranteed deletion deadline is advertised.
5. Verify [Firebase processing and locations](https://firebase.google.com/support/privacy), Metered terms and logs, administrator access and backup policies. Check applicability of [CERT-In directions](https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf), including six-hour reporting for covered incidents and 180-day ICT log preservation in India for covered entities. These are not blanket retention periods for chat content.
6. Signed-in accounts can read projects, member profiles and memberships under the repository rules, including accounts without verified email. Review these permissions before growth. The signup record is a client-written version and server timestamp in the user's editable document. It is not tamper-proof. Firebase account creation and this write are separate operations. Add server-enforced, versioned evidence, recovery for interrupted signups and a reviewed migration for existing users. Separate optional purposes and provide easy withdrawal.
7. Before charging, review Indian consumer and e-commerce obligations, pricing and taxes, cancellation, refund process and timing, payment processor disclosures and grievance handling. Reassess each new country before targeting it.

## Storage and third parties

No separate cookie banner recommended for this India-only build on the observed facts. No audience analytics, replay, ads, tracking pixels or embedded third-party content found on the tested public paths. No new tracking was added. This is not a general exemption for all cookies or storage. Re-evaluate before enabling any new SDK, marketing purpose or external embed.

- Clean Chrome public checks covered entry, login, signup and five policy/contact pages. They inspected request hosts, cookies, local storage keys and iframes. They did not exercise real Google OAuth, inspect all IndexedDB records or audit provider-side logs.
- Firebase authentication can persist sessions. Firestore handles profiles, projects, requests, messages and signalling. Google sign-in is user-initiated. Calls can disclose IP information through direct WebRTC, Google STUN and Metered TURN. Social links are external navigations.
- Legacy swipr_onboarding_ browser copies are removed at app startup where accessible. New profile cache is in memory. This does not erase existing server data. New theme persistence requires a user choice. Existing saved choices can be cleared in Settings. Forced TURN is per tab.

## Accessibility and content

Use [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/) for ongoing regression checks. Repeat keyboard-only signup and login, visible focus, 200% zoom, 320px reflow, screen readers, dark and custom glass backgrounds, live calls and chat with real devices. Automated checks cannot verify those interactions. A photo without a caption has a sender-based fallback, which cannot describe the scene.

No customer testimonials or fake reviews were found. Intro screenshots are labelled examples. Unsupported location and interest matching claims were revised.

## Asset evidence

- Keep the source licence or written ownership evidence for src/assets/images/logo.png and logoText.png. Check name and logo trademark availability separately.
- Theme atlases under src/styles/kit/art and the 20 wallpaper derivatives trace to the supplied theme kit and the two prompt documents here. Verify commercial redistribution and derivative rights for the inputs. AI restoration does not establish permission.
- src/assets/intro contains three app captures with example content. Keep evidence that the names, chat and projects are illustrative. Recheck future screenshots for private data.
- Verify icon and brand usage, including React Icons, Lucide and Google sign-in marks. Retain applicable dependency notices. Exclude unused starter artwork from distribution. No licence chain or reverse image search was established. See the [Indian Copyright Office handbook](https://copyright.gov.in/Documents/handbook.html).
