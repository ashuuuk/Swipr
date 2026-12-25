import { PolicyLinks, Agreement } from "../components/Policies";
import { isIOSApp } from "../services/iphone";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { FaArrowLeft, FaEye, FaEyeSlash } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import { signUp, signInWithGoogle, logout } from "../services/authservice";
import { profileSession, sessionRoute } from "../services/session";

export default function Signup() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  function existingAccount(address) {
    navigate("/login", { replace: true, state: { existingEmail: address } });
  }

  async function handleGoogle() {
    if (!document.getElementById("agreement").reportValidity()) return;
    setLoading(true);
    try {
      const {user, isNew} = await signInWithGoogle();
      if (!isNew) {
        await logout();
        return existingAccount(user.email);
      }
      const setup = profileSession(user);
      navigate(await sessionRoute(setup), { replace: true, state: { profileSession: setup } });
    } catch (error) {
      if (["auth/email-already-in-use", "auth/account-exists-with-different-credential"].includes(error.code)) {
        return existingAccount(error.customData?.email || email.trim());
      }
      alert(error.message);
    } finally {
      setLoading(false);
    }
  }

  const handleSignup = async () => {
    if (!fullName.trim()) {
      alert("Please enter your full name.");
      return;
    }

    if (!email.trim()) {
      alert("Please enter your email.");
      return;
    }

    if (password.length < 15) {
      alert("Password must be at least 15 characters.");
      return;
    }

    if (password !== confirmPassword) {
      alert("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const user = await signUp(email.trim(), password, fullName.trim());

      alert(
        "Verification email sent! Please check your inbox before logging in."
      );

      navigate("/verify-email", { state: { profileSession: profileSession(user) } });
    } catch (error) {
      if (["auth/email-already-in-use", "auth/account-exists-with-different-credential"].includes(error.code)) {
        return existingAccount(error.customData?.email || email.trim());
      }
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div className="accountScreen"
      initial={{ opacity: 0, x: 25 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="accountPanel">
        {/* Back */}
        <button
          onClick={() => navigate("/")}
          aria-label="Go back"
          type="button"
          style={{
            background: "transparent",
            border: "none",
            color: "var(--text-secondary)",
            fontSize: 22,
            cursor: "pointer",
            marginBottom: 30,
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
          Create Account
        </h1>

        <p
          style={{
            color: "var(--text-secondary)",
            marginBottom: 35,
          }}
        >
          Join Swipr and start building your circle.
        </p>

        <form onSubmit={event=>{event.preventDefault();handleSignup();}}>
        <label className="accountLabel" htmlFor="signup-full-name">Full Name</label>
        <input
          required autoComplete="name" id="signup-full-name" aria-label="Full Name" placeholder="Full Name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="accountInput"
        />

        {/* Email */}
        <label className="accountLabel" htmlFor="signup-email">Email</label>
        <input
          required autoComplete="email" id="signup-email" aria-label="Email" placeholder="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="accountInput"
        />

        {/* Password */}
        <label className="accountLabel" htmlFor="signup-password">Password (15 characters minimum)</label>
        <div
          style={{
            position: "relative",
            marginTop: 18,
          }}
        >
          <input
            id="signup-password" placeholder="Password"
            required minLength={15} autoComplete="new-password" type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="accountInput"
          />

          <button
            type="button"
            aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}
            style={eyeStyle}
          >
            {showPassword ? <FaEyeSlash /> : <FaEye />}
          </button>
        </div>

        {/* Confirm Password */}
        <label className="accountLabel" htmlFor="signup-confirm-password">Confirm Password</label>
        <div
          style={{
            position: "relative",
            marginTop: 18,
          }}
        >
          <input
            id="signup-confirm-password" aria-label="Confirm Password" placeholder="Confirm Password"
            required minLength={15} autoComplete="new-password" type={showConfirm ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="accountInput"
          />

          <button
            type="button"
            aria-label={showConfirm ? "Hide password confirmation" : "Show password confirmation"} onClick={() => setShowConfirm(!showConfirm)}
            style={eyeStyle}
          >
            {showConfirm ? <FaEyeSlash /> : <FaEye />}
          </button>
        </div>

        <Agreement/>
{/* Create Account */}
        <motion.button
          disabled={loading} type="submit"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          style={createButton}
        >
          {loading ? "Creating Account..." : "Create Account"}
        </motion.button>

        </form>
        {!isIOSApp && <>
        {/* Divider */}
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

        {/* Google */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          disabled={loading} onClick={handleGoogle} style={googleButton}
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
          Already have an account?
        </p>

        <button
          onClick={() => navigate("/login")}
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
          Log In
        </button>
        <PolicyLinks/>
      </div>
    </motion.div>
  );
}



const eyeStyle = {
  position: "absolute",
  right: 20,
  top: 18,
  background: "transparent",
  border: "none",
  color: "var(--text-secondary)",
  cursor: "pointer",
};

const createButton = {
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