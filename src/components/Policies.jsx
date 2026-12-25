import { useEffect, useRef } from "react";
import "./policies.css";

const email = "ashutoshymi@gmail.com";
const pages = {
  privacy: ["Privacy policy", [
    ["Your account", "Swipr helps people in India find projects and work together. Google Firebase Authentication handles your email, password or Google sign-in, account ID and verification. We use your name and account ID to attribute projects, requests and messages. If you choose Google, it shares account details such as your name, email and profile picture with Firebase."],
    ["What other people can see", "Signed-in users can see project details, owner names and member profiles, including usernames, bios, interests, project memberships and social links you add. Other setup details such as college and preferences are stored with your account. Leave optional fields blank if you prefer. A collaboration request shares your identity and project choice with the owner. For account security we use Google reCAPTCHA Enterprise through Firebase App Check and keep sign-in times, general device type and activity timestamps to detect unusual sign-ins and limit abuse. For new accounts we record the agreement version and time. We store project choices to maintain your likes and saved projects."],
    ["Chats and calls", "Project members, including people who join later, can see chat history. Messages, photos, mentions, reactions, typing activity, delivery and read times help the room work. Recipients can copy what you share. Removing a member does not erase past messages. Calls use your microphone with permission. WebRTC can expose network addresses to peers, Google STUN and the Metered relay when used. Swipr stores call setup data in Firestore and does not record call audio."],
    ["Service providers", "Google Firebase hosts the site, authenticates users and stores app data in Firestore. Providers may process IP addresses, device information and service logs for operation and security, including outside India. Opening a social link takes you to another provider with its own privacy practices."],
    ["Retention and your choices", "Signing out does not delete your account. Account, project, request and chat records can persist without automatic expiry. Deleting a project does not necessarily erase its chats or requests. You can edit your profile, remove links and revoke microphone permission in your device settings. Email the contact below to request access, correction, deletion, withdrawal of consent or a grievance review. Identify your account and request without sending a password. Identity checks and legal preservation requirements may apply. Withdrawing necessary account permissions may prevent continued use."]
  ]],
  terms: ["Terms and conditions", [
    ["Using Swipr", "Use Swipr to share projects and collaborate in India only if you can legally enter this agreement. Keep your account secure, provide accurate information and report unauthorised access. Swipr does not verify each member or guarantee a match, job, payment or successful project."],
    ["Community rules", "Do not impersonate others, harass or threaten anyone, share private or intimate material without permission, exploit children, distribute malware, spam, commit fraud, bypass access controls or post unlawful or infringing material. Do not upload confidential work without permission."],
    ["Your work", "You keep your rights to your content. You give Swipr permission to store, format and display it as needed to run the service for its intended audience. Only share material you have rights to use. Agree separately with collaborators on ownership, credit, confidentiality and any payments before starting work."],
    ["Complaints and enforcement", "Report abuse, impersonation, copyright concerns or other grievances using the email below. Include the project or message location, what happened and how to contact you. Avoid forwarding sensitive images. Content or access may be restricted for violations or legal requirements. You can request review by email. These terms do not limit mandatory rights under Indian law."]
  ]],
  cookies: ["Cookie policy", [
    ["Sign-in and storage", "Firebase Authentication uses browser storage such as IndexedDB to keep you signed in across visits. Google reCAPTCHA Enterprise can use device and browser signals and security cookies to prevent abuse. Google sign-in may use cookies or other storage on Google services when you choose it. Signing out ends your Swipr session on this device."],
    ["Your preferences", "Theme choices can be saved in local storage for your account on this device. Uncheck “Remember my themes” in Profile settings to remove the saved preference. The optional forced call relay setting uses session storage for the tab. Your browser may also cache site files."],
    ["Tracking and controls", "This build does not include advertising pixels or audience analytics. To remove local preferences and sign-in data, clear site data for Swipr in your browser settings. Blocking storage may interrupt login. Clearing browser data does not erase your projects or account."]
  ]],
  refunds: ["Refund policy", [
    ["Swipr is currently free", "Swipr does not currently charge for accounts, subscriptions or features. There is no Swipr checkout or purchase to refund. Swipr does not process payments between collaborators."],
    ["Unexpected charge", "If you see a charge using the Swipr name, contact your bank or payment provider promptly and email us the date, amount and merchant label. Never send card numbers, PINs, passwords or one-time codes. Your statutory rights remain unaffected."]
  ]],
  contact: ["Contact Swipr", [
    ["Service information", "Swipr is a free project discovery and collaboration service intended for users in India."],
    ["Support, accessibility and grievances", "Use the email below for account help, privacy requests, accessibility barriers or safety and copyright reports. Include the screen or project involved and a brief explanation. Never include passwords or verification codes."]
  ]]
};

export function PolicyLinks({sameTab=false}) {
  return <nav className="policyLinks" aria-label="Policies and support">
    {Object.keys(pages).map((key,i)=><a key={key} href={"/"+key} target={sameTab ? "_self" : "_blank"} rel="noopener noreferrer">
      {["Privacy","Terms","Cookies","Refunds","Contact"][i]}
    </a>)}
  </nav>;
}

export function PolicyPage({page}) {
  const [title, sections] = pages[page];
  useEffect(()=>{document.title=title+" · Swipr";},[title]);
  return <main className="policyPage"><article>
    <a href="/">← Back to Swipr</a>
    <h1>{title}</h1>
    <p>Swipr · India · Updated 25 December 2026</p>
    {sections.map(([heading,body])=><section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}
    <address>Swipr support and grievances · <a href={"mailto:"+email}>{email}</a></address>
    <PolicyLinks sameTab/>
  </article></main>;
}

export function Agreement() {
  return <label className="agreement"><input id="agreement" required type="checkbox"/>
    <span>I agree to the <a href="/terms" target="_blank" rel="noopener noreferrer">Terms</a> and consent to Swipr using my account details to run the service as described in the <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>. Signed-in users can see my member profile.</span>
  </label>;
}

export function GoogleAgreement({onContinue}) {
  const ref=useRef(null);
  return <dialog className="settingsSheet" ref={ref} id="googleAgreement" aria-labelledby="googleTitle">
    <h2 id="googleTitle">Continue with Google</h2>
    <p>Google sign-in creates an account if you’re new.</p>
    <form onSubmit={e=>{e.preventDefault();ref.current.close();onContinue();}}>
      <Agreement/>
      <div className="agreementActions">
        <button type="button" onClick={()=>ref.current.close()}>Cancel</button>
        <button type="submit">Continue with Google</button>
      </div>
    </form>
  </dialog>;
}
