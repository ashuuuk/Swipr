import { useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import AnimatedLogo from "../components/logo/AnimatedLogo";

export default function EnterSwipr() {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate("/home",{replace:true,state:{tour:true}});
    }, 4300);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      style={styles.page}
    >
      <div style={styles.centerStack}>
        <AnimatedLogo />

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 2.35, ease: "easeOut" }}
          style={styles.tagline}
        >
          Swipe and connect
        </motion.p>
      </div>
    </motion.div>
  );
}

const styles = {
  page: {
    width: "100%",
    minHeight: "100dvh",
    height: "auto",
    background: "var(--background)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  centerStack: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 20,
  },
  tagline: {
    margin: 0,
    fontSize: 16,
    fontWeight: 500,
    letterSpacing: "0.06em",
    color: "var(--primary)",
  },
};
