import { PolicyLinks, GoogleAgreement } from "../components/Policies";
import { isIOSApp } from "../services/iphone";
import { profileSession, sessionRoute } from "../services/session";
import Wordmark from "../components/logo/Wordmark";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { signInWithGoogle } from "../services/authservice";
import styles from "./Auth.module.css";

export default function Auth() {
  const navigate = useNavigate();
  async function handleGoogleSignIn() {
    try {
      const { isNew } = await signInWithGoogle();
      const setup = isNew ? profileSession() : null;
      navigate(await sessionRoute(setup), { replace: true, state: { profileSession: setup } });
    } catch (error) {
      alert(error.message);
    }
  }

  return (
    <div className={"entryScreen "+styles.entry}>
    <div className={styles.page}>
      <header>
        <Wordmark className={styles.brand} />
      </header>
      <main>
        <section className="accountPanel">
          <h1>Find your<br/><em>people.</em></h1>
          <p>Discover projects you care about and meet the people to build them with.</p>
          <div className={styles.actions}>
            <Link to="/signup">Create account <ArrowRight size={21}/></Link>
            <Link className={styles.login} to="/login">Log in with email</Link>
            {!isIOSApp && <button onClick={()=>document.getElementById("googleAgreement").showModal()}><FcGoogle size={22}/> Continue with Google</button>}

          </div>
        <PolicyLinks/>
        {!isIOSApp && <GoogleAgreement onContinue={handleGoogleSignIn}/>}
      </section>
        <svg className={styles.print} viewBox="0 0 500 550" aria-hidden="true">
          <defs>
            <filter id="grain"><feTurbulence baseFrequency=".66" numOctaves="3" stitchTiles="stitch"/></filter>
          </defs>
          <rect width="500" height="550" fill="#ff5024"/>
          <circle cx="250" cy="275" r="195" fill="#ffcbac"/>
          {Array.from({length: 14}, (_, i) =>
            <ellipse key={i} cx="250" cy="160" rx="39" ry="135"
              transform={`rotate(${i * 360/14} 250 275)`} fill="#171312"/>)}
          <circle cx="250" cy="275" r="80" fill="#ffdc51"/>
          <path d="M216 283q34 52 68 0 M238 245v15 M262 245v15" stroke="#171312" strokeWidth="8" strokeLinecap="round" fill="none"/>
          <rect width="500" height="550" filter="url(#grain)" opacity=".18"/>
        </svg>
      </main>
    </div>
    </div>
  );
}
