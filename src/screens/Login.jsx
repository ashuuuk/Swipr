import { PolicyLinks, GoogleAgreement } from "../components/Policies";
import { isIOSApp } from "../services/iphone";
import { motion } from "framer-motion";
import { login, resetPassword, signInWithGoogle } from "../services/authservice";
import { profileSession, sessionRoute } from "../services/session";
import toast from "react-hot-toast";
import { useLocation, useNavigate } from "react-router-dom";
import { FaArrowLeft, FaEye, FaEyeSlash } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { useRef, useState } from "react";

export default function Login() {
  const navigate = useNavigate();

  const { state } = useLocation();
  const form=useRef(null);
  const [showExisting,setShowExisting]=useState(Boolean(state?.existingEmail));
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");

  async function submit(method) {
    if (busy) return;
    const fields=form.current.elements;
    const email=fields.namedItem("email").value.trim();
    if (method!=="google" && !fields.namedItem("email").reportValidity()) return;
    setFailure("");
    setBusy(true);
    try {
      if (method === "reset") {
        await resetPassword(email);
        toast.success("If an account exists, check your inbox for a reset link.");
        return;
      }
      let isNew = false;
      if (method === "google") ({ isNew } = await signInWithGoogle());
      else await login(email, fields.namedItem("password").value);
      const setup = isNew ? profileSession() : null;
      navigate(await sessionRoute(setup), { replace: true, state: { profileSession: setup } });
    } catch (error) {
      setFailure(["auth/invalid-credential","auth/user-not-found","auth/wrong-password","auth/user-disabled"].includes(error.code)
        ? "Check your email and password and try again."
        : error.message);
    } finally {
      setBusy(false);
    }
  }

  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="accountScreen">
      <div className="accountPanel">
        {/* Back */}
        <button
          onClick={() => navigate("/auth")}
          aria-label="Go back"
          type="button"
          style={{
            background: "transparent",
            border: "none",
            color: "var(--text-secondary)",
            fontSize: 22,
            cursor: "pointer",
            marginBottom: 35,
          }}
        >
          <FaArrowLeft />
        </button>

        <h1
          style={{
            color: "var(--text)",
            fontSize: 34,
            marginBottom: 8,
          }}
        >
          Welcome Back
        </h1>

        <p
          style={{
            color: "var(--text-secondary)",
            marginBottom: 35,
          }}
        >
          {showExisting
            ? <strong role="status">An account already exists with this email. Please log in.</strong>
            : "Log in to continue."}
        </p>

        {failure && <p role="alert" style={{ color: "var(--danger)", marginBottom: 16 }}>{failure}</p>}
        <form ref={form} autoComplete="on" onSubmit={event => { event.preventDefault(); submit("email"); }}>
        <label className="accountLabel" htmlFor="login-email">Email</label>
        <input
          type="email"
          aria-label="Email" placeholder="Email" name="email" id="login-email"
          autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false}
          inputMode="email" enterKeyHint="next" required defaultValue={state?.existingEmail || ""}
          onInput={()=>{setShowExisting(false);setFailure("");}}
          onKeyDown={event=>{
            if(event.key==="Enter" && !event.nativeEvent.isComposing && event.currentTarget.validity.valid) {
              event.preventDefault();
              form.current.elements.namedItem("password").focus();
            }
          }}
          className="accountInput"
        />

        {/* Password */}
        <label className="accountLabel" htmlFor="login-password">Password</label>
        <div
          style={{
            position: "relative",
            marginTop: 18,
          }}
        >
          <input
            type={showPassword ? "text" : "password"}
            aria-label="Password" placeholder="Password" name="password" id="login-password"
            autoComplete="current-password" enterKeyHint="go" required onInput={()=>setFailure("")}
            className="accountInput"
          />

          <button
            type="button" aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword(!showPassword)}
            style={{
              position: "absolute",
              right: 20,
              top: 18,
              background: "transparent",
              border: "none",
              cursor: "pointer",
              color: "var(--text-secondary)",
            }}
          >
            {showPassword ? <FaEyeSlash /> : <FaEye />}
          </button>
        </div>

        <button type="button" disabled={busy} onClick={() => submit("reset")}
          style={{
            width: "100%", background: "transparent", border: 0,
            textAlign: "right",
            marginTop: 14,
            color: "var(--primary)",
            cursor: "pointer",
            fontSize: 14,
          }}
        >
          Forgot Password?
        </button>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          type="submit" disabled={busy} style={loginButton}
        >
          {busy ? "Please wait…" : "Log In"}
        </motion.button>
        </form>

        {!isIOSApp && <>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            margin: "30px 0",
          }}
        >
          <div style={divider}></div>

          <span
            style={{
              color: "var(--text-secondary)",
              margin: "0 15px",
            }}
          >
            OR
          </span>

          <div style={divider}></div>
        </div>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          disabled={busy} onClick={()=>document.getElementById("googleAgreement").showModal()} style={googleButton}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: 12,
            }}
          >
            <FcGoogle size={22} />
            Continue with Google
          </div>
        </motion.button>

        </>}
        <p
          style={{
            color: "var(--text-secondary)",
            textAlign: "center",
            marginTop: 35,
          }}
        >
          Don't have an account?
        </p>

        <button
          onClick={() => navigate("/signup")}
          style={{
            background: "transparent",
            border: "none",
            color: "var(--primary)",
            fontWeight: 600,
            fontSize: 17,
            cursor: "pointer",
            display: "block",
            margin: "10px auto 0",
          }}
        >
          Create Account
        </button>
      <PolicyLinks/>
        {!isIOSApp && <GoogleAgreement onContinue={() => submit("google")}/>}
      </div>
    </div>
  );
}



const loginButton = {
  width: "100%",
  height: 58,
  border: "none",
  borderRadius: 16,
  marginTop: 30,
  background: "var(--primary)",
  color: "var(--on-primary)",
  fontWeight: 700,
  fontSize: 17,
  cursor: "pointer",
};

const googleButton = {
  width: "100%",
  height: 58,
  borderRadius: 16,
  border: "1px solid var(--border)",
  background: "var(--field-glass)",
  color: "var(--text)",
  cursor: "pointer",
};

const divider = {
  flex: 1,
  height: 1,
  background: "var(--border)",
};