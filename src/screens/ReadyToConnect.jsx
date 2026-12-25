import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Wordmark from "../components/logo/Wordmark";
import { saveUserProfilePatch } from "../services/userService";

const READY_WORDS = ["Ready", "to", "connect?"];

export default function ReadyToConnect() {
  const navigate = useNavigate();
  const [showButton, setShowButton] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShowButton(true), 1000);
    return () => clearTimeout(timer);
  }, []);

  const handleYes = async () => {
    await saveUserProfilePatch({ onboardingCompleted: true });
    navigate("/how-it-works");
  };

  return (
    <main style={styles.page}>
      <div style={styles.content}>
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          style={{ width: 154, marginBottom: 26 }}
        >
          <Wordmark />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.18 }}
          style={styles.eyebrow}
        >
          SETUP COMPLETE
        </motion.div>

        <h1 style={styles.heading}>
          {READY_WORDS.map((word, index) => (
            <motion.span
              key={word}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.42,
                delay: 0.32 + index * 0.14,
                ease: "easeOut",
              }}
              style={{
                ...styles.word,
                ...(index === READY_WORDS.length - 1 ? styles.accentWord : {}),
              }}
            >
              {word}
            </motion.span>
          ))}
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.78 }}
          style={styles.subtitle}
        >
          See how
          project discovery works on Swipr.
        </motion.p>

        <div style={styles.buttonSlot}>
          {showButton && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              onClick={handleYes}
              style={styles.yesButton}
            >
              <span>Yes</span>
              <ArrowRight size={17} />
            </motion.button>
          )}
        </div>
      </div>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100dvh",
    background: "var(--background)",
    color: "var(--text)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "32px 24px",
    boxSizing: "border-box",
  },
  content: {
    width: "100%",
    maxWidth: 420,
    textAlign: "center",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: "1.8px",
    color: "var(--primary)",
    marginBottom: 12,
  },
  heading: {
    margin: "0 0 14px",
    fontSize: "clamp(34px, 7vw, 44px)",
    fontWeight: 700,
    letterSpacing: "-0.03em",
    lineHeight: 1.12,
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: "0 10px",
  },
  word: {
    display: "inline-block",
  },
  accentWord: {
    color: "var(--primary)",
  },
  subtitle: {
    margin: 0,
    fontSize: 15,
    lineHeight: 1.65,
    color: "var(--text-secondary)",
    maxWidth: 360,
  },
  buttonSlot: {
    width: "100%",
    minHeight: 64,
    marginTop: 30,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  yesButton: {
    width: "100%",
    maxWidth: 240,
    height: 52,
    borderRadius: 14,
    border: "none",
    background: "var(--primary)",
    color: "var(--on-primary)",
    fontSize: 16,
    fontWeight: 700,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    cursor: "pointer",
  },
};
