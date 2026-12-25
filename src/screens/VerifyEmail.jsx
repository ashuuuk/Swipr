import { motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { sessionRoute } from "../services/session";
import { auth } from "../firebase/config";
import { sendEmailVerification } from "firebase/auth";

export default function VerifyEmail() {
  const navigate = useNavigate();
  const { state } = useLocation();

  const handleResend = async () => {
    try {
      await auth.authStateReady();
      if (!auth.currentUser) return navigate("/login");
      {
        await sendEmailVerification(auth.currentUser);
        alert("Verification email sent again.");
      }
    } catch (error) {
      alert(error.message);
    }
  };

  const checkVerification = async () => {
    try {
      await auth.authStateReady();
      if (!auth.currentUser) return navigate("/login");
      await auth.currentUser.reload();

      if (auth.currentUser.emailVerified) {
        await auth.currentUser.getIdToken(true);
        navigate(await sessionRoute(state?.profileSession), { replace: true, state });
      } else {
        alert("Your email hasn't been verified yet.");
      }
    } catch (error) {
      alert(error.message);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{
        minHeight: "100dvh",
        background: "var(--background)",
        color: "var(--text)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: 24,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 390,
          textAlign: "center",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            width: 56,
            height: 56,
            margin: "0 auto 24px",
            border: "1px solid var(--border-strong)",
            borderRadius: 12,
            color: "var(--primary)",
            display: "grid",
            placeItems: "center",
            fontSize: 24,
            fontWeight: 700,
          }}
        >
          @
        </div>

        <h1
          style={{
            color: "var(--text)",
            marginBottom: 12,
          }}
        >
          Verify your email
        </h1>

        <p
          style={{
            color: "var(--text-secondary)",
            lineHeight: 1.6,
            marginBottom: 40,
          }}
        >
          We've sent a verification link to your email address.
          <br />
          Please verify your email before continuing.
        </p>

        <button
          onClick={handleResend}
          style={secondaryButton}
        >
          Resend Email
        </button>

        <button
          onClick={checkVerification}
          style={primaryButton}
        >
          I've Verified
        </button>
      </div>
    </motion.div>
  );
}

const primaryButton = {
  width: "100%",
  height: 54,
  marginTop: 18,
  border: "none",
  borderRadius: 10,
  background: "var(--primary)",
  color: "var(--on-primary)",
  fontWeight: 700,
  cursor: "pointer",
  fontSize: 16,
};

const secondaryButton = {
  width: "100%",
  height: 54,
  border: "1px solid var(--border)",
  borderRadius: 10,
  background: "var(--surface-raised)",
  color: "var(--text)",
  cursor: "pointer",
  fontSize: 16,
};