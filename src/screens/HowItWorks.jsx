import discover from "../assets/intro/discover.webp";
import connect from "../assets/intro/connect.webp";
import build from "../assets/intro/build.webp";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { saveUserProfilePatch } from "../services/userService";

const SLIDES = [
  {
    id: "discover",
    title: "Discover projects",
    image: discover,
    alt: "Campus Atlas project card with four open spots and pass, save and like buttons",
    description: "Check how many spots are open. Swipe right to request a spot, or tap the star to save the project for later.",
  },
  {
    id: "connect",
    title: "Connect & collaborate",
    image: connect,
    alt: "A request from Kabir Shah with Accept and Reject buttons",
    description: "When you post a project, requests appear under My Projects. Tap a name to see their profile before you decide.",
  },
  {
    id: "build",
    title: "Build together",
    image: build,
    alt: "Two teammates planning a library meetup in their project chat",
    description: "Once you’re accepted, open the project chat to share ideas, send photos and plan your first call.",
  },
];

const slideVariants = {
  enter: (direction) => ({
    x: direction > 0 ? 48 : -48,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction) => ({
    x: direction > 0 ? -48 : 48,
    opacity: 0,
  }),
};

export default function HowItWorks() {
  const navigate = useNavigate();
  const [[index, direction], setSlide] = useState([0, 1]);
  const [finishing, setFinishing] = useState(false);

  const isFirst = index === 0;
  const isLast = index === SLIDES.length - 1;
  const current = SLIDES[index];

  const goToSlide = (targetIndex) => {
    if (targetIndex < 0 || targetIndex >= SLIDES.length || targetIndex === index) {
      return;
    }
    setSlide([targetIndex, targetIndex > index ? 1 : -1]);
  };

  const finishWalkthrough = async (targetRoute = "/home") => {
    try {
      setFinishing(true);
      await saveUserProfilePatch({
        walkthroughCompleted: true,
        onboardingCompleted: true,
      });
      navigate(targetRoute,{replace:true});
    } finally {
      setFinishing(false);
    }
  };

  const handleNext = () => {
    if (isLast) {
      finishWalkthrough("/enter-swipr");
    } else {
      goToSlide(index + 1);
    }
  };

  const handleLeftAction = () => {
    if (isFirst) {
      finishWalkthrough("/home");
    } else {
      goToSlide(index - 1);
    }
  };

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        {/* Top segmented progress pills */}
        <div
          style={styles.progressRow}
          role="tablist"
          aria-label="Walkthrough steps"
        >
          {SLIDES.map((slide, i) => {
            const active = i === index;
            const passed = i < index;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Slide ${i + 1}: ${slide.title}`}
                onClick={() => goToSlide(i)}
                style={{
                  ...styles.progressSegment,
                  background: active
                    ? "var(--primary)"
                    : passed
                    ? "var(--primary)"
                    : "var(--border-strong)",
                }}
              />
            );
          })}
        </div>

        {/* Animated Slide Content */}
        <div style={styles.slideViewport}>
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={current.id}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: "easeOut" }}
              style={styles.slideBody}
            >
              <div style={styles.preview}>
                <img src={current.image} alt={current.alt} style={styles.image}/>
              </div>
              <div style={styles.copyBlock}>
                <small>Example screen</small>
                <h1 style={styles.title}>{current.title}</h1>
                <p style={styles.description}>{current.description}</p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer Controls */}
        <footer style={styles.footer}>
          <button
            type="button"
            disabled={finishing}
            onClick={handleLeftAction}
            style={styles.secondaryBtn}
          >
            {isFirst ? "Skip" : "Back"}
          </button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            disabled={finishing}
            onClick={handleNext}
            style={styles.primaryBtn}
          >
            {finishing ? "Entering..." : isLast ? "Enter Swipr" : "Next"}
          </motion.button>
        </footer>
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
    justifyContent: "center",
    padding: "28px 20px 36px",
    boxSizing: "border-box",
  },
  container: {
    width: "100%",
    maxWidth: 420,
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    minHeight: "calc(100dvh - 64px)",
  },
  progressRow: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: 8,
    maxWidth: 168,
    width: "100%",
    margin: "0 auto 22px",
  },
  progressSegment: {
    height: 4,
    borderRadius: 999,
    border: "none",
    padding: 0,
    cursor: "pointer",
    transition: "background 0.25s ease",
  },
  slideViewport: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  slideBody: {
    width: "100%",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  preview: {
    width:"100%",height:"clamp(185px,44dvh,390px)",display:"grid",placeItems:"center",
    background:"radial-gradient(ellipse,var(--primary-soft),transparent 73%)",
    marginBottom:24,
  },
  image: {
    display:"block",maxWidth:"94%",maxHeight:"clamp(185px,44dvh,390px)",
    borderRadius:18,boxShadow:"0 8px 22px #190c051a",background:"#faf6ef"
  },
  copyBlock: {
    width: "100%",
    marginTop: 0,
    textAlign: "center",
    padding: "0 6px",
  },
  title: {
    margin: "0 0 10px",
    fontSize: "clamp(24px, 5.5vw, 29px)",
    fontWeight: 700,
    letterSpacing: "-0.02em",
    color: "var(--text)",
  },
  description: {
    margin: 0,
    fontSize: 14,
    lineHeight: 1.65,
    color: "var(--text-secondary)",
    maxWidth: 360,
    marginInline:"auto",
  },
  footer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    marginTop: 28,
    paddingTop: 8,
  },
  secondaryBtn: {
    background: "transparent",
    border: "none",
    color: "var(--text-secondary)",
    fontSize: 15,
    fontWeight: 600,
    padding: "12px 14px",
    cursor: "pointer",
  },
  primaryBtn: {
    minWidth: 132,
    height: 46,
    padding: "0 22px",
    borderRadius: 14,
    border: "none",
    background: "var(--primary)",
    color: "var(--on-primary)",
    fontSize: 15,
    fontWeight: 700,
    cursor: "pointer",
  },
};
