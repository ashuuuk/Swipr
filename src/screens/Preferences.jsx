import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Check, MessageSquareQuote } from "lucide-react";
import OnboardingHeader from "../components/onboarding/OnboardingHeader";
import {
  DISCOVERY_SCOPES,
  GOAL_OPTIONS,
  PROMPT_QUESTIONS,
  VIBE_OPTIONS,
} from "../data/onboardingOptions";
import {
  getCachedOnboardingProfile,
  loadUserProfile,
  saveUserProfilePatch,
} from "../services/userService";

const MAX_GOALS = 3;

export default function Preferences() {
  const navigate = useNavigate();
  const cached = getCachedOnboardingProfile();

  const [goals, setGoals] = useState(cached.goals || []);
  const [vibe, setVibe] = useState(cached.vibe || "");
  const [discoveryScope, setDiscoveryScope] = useState(
    cached.discoveryScope || "open"
  );
  const [promptQuestion, setPromptQuestion] = useState(
    cached.prompt?.question || PROMPT_QUESTIONS[0]
  );
  const [promptAnswer, setPromptAnswer] = useState(
    cached.prompt?.answer || ""
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    loadUserProfile().then((profile) => {
      if (!active || !profile) return;
      if (Array.isArray(profile.goals)) setGoals(profile.goals.slice(0, MAX_GOALS));
      if (profile.vibe) setVibe(profile.vibe);
      if (profile.discoveryScope) setDiscoveryScope(profile.discoveryScope);
      if (profile.prompt?.question) setPromptQuestion(profile.prompt.question);
      if (profile.prompt?.answer) setPromptAnswer(profile.prompt.answer);
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleGoal = (goalId) => {
    setGoals((previous) => {
      if (previous.includes(goalId)) {
        return previous.filter((id) => id !== goalId);
      }
      if (previous.length >= MAX_GOALS) {
        toast.error(`Choose up to ${MAX_GOALS} connection goals.`);
        return previous;
      }
      return [...previous, goalId];
    });
  };

  const isReady = goals.length >= 1 && Boolean(vibe);

  const handleFinish = async () => {
    if (goals.length < 1) {
      toast.error("Pick at least 1 connection goal.");
      return;
    }
    if (!vibe) {
      toast.error("Choose the vibe that fits you best.");
      return;
    }

    try {
      setLoading(true);
      await saveUserProfilePatch({
        goals,
        vibe,
        discoveryScope,
        prompt: promptAnswer.trim()
          ? { question: promptQuestion, answer: promptAnswer.trim() }
          : null,
      }, {requireSync:true});

      navigate("/connect-socials");
    } catch (error) {
      toast.error(error.message || "Could not save your preferences.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.main
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      style={styles.page}
    >
      <div style={styles.container}>
        <OnboardingHeader
          step={3}
          totalSteps={4}
          title="Set your vibe & goals"
          subtitle="Choose what brings you to Swipr and how you like to connect. These choices do not change who can see your profile."
          onBack={() => navigate("/interests")}
        />

        {/* Goals */}
        <section style={styles.section}>
          <div style={styles.sectionHead}>
            <span style={styles.sectionLabel}>WHAT ARE YOU HERE FOR?</span>
            <span style={styles.sectionMeta}>{goals.length} / {MAX_GOALS}</span>
          </div>

          <div style={styles.goalList}>
            {GOAL_OPTIONS.map((item) => {
              const Icon = item.icon;
              const isSelected = goals.includes(item.id);
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  onClick={() => toggleGoal(item.id)}
                  aria-pressed={isSelected}
                  style={{
                    ...styles.goalCard,
                    ...(isSelected ? styles.cardSelected : {}),
                  }}
                >
                  <div
                    style={{
                      ...styles.iconBox,
                      ...(isSelected ? styles.iconBoxSelected : {}),
                    }}
                  >
                    <Icon size={18} color={isSelected ? "var(--text)" : "var(--primary)"} />
                  </div>

                  <div style={styles.goalCopy}>
                    <div style={styles.goalTitle}>{item.label}</div>
                    <div style={styles.goalDesc}>{item.description}</div>
                  </div>

                  <span
                    style={{
                      ...styles.checkCircle,
                      ...(isSelected ? styles.checkCircleActive : {}),
                    }}
                  >
                    {isSelected && <Check size={12} strokeWidth={3} />}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* Social Vibe */}
        <section style={styles.section}>
          <div style={styles.sectionHead}>
            <span style={styles.sectionLabel}>YOUR SOCIAL ENERGY</span>
            <span style={styles.sectionMeta}>Pick 1</span>
          </div>

          <div style={styles.vibeGrid}>
            {VIBE_OPTIONS.map((item) => {
              const Icon = item.icon;
              const isSelected = vibe === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setVibe(item.id)}
                  aria-pressed={isSelected}
                  style={{
                    ...styles.vibeCard,
                    ...(isSelected ? styles.cardSelected : {}),
                  }}
                >
                  <div style={styles.vibeTop}>
                    <Icon size={17} color={isSelected ? "var(--primary)" : "var(--text-secondary)"} />
                    <span
                      style={{
                        ...styles.checkCircle,
                        ...(isSelected ? styles.checkCircleActive : {}),
                      }}
                    >
                      {isSelected && <Check size={12} strokeWidth={3} />}
                    </span>
                  </div>
                  <div style={styles.vibeTitle}>{item.label}</div>
                  <div style={styles.vibeTagline}>{item.tagline}</div>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* Discovery Scope */}
        <section style={styles.section}>
          <div style={styles.sectionHead}>
            <span style={styles.sectionLabel}>WHO WOULD YOU LIKE TO WORK WITH? (Doesn’t filter Explore)</span>
          </div>

          <div style={styles.scopeList}>
            {DISCOVERY_SCOPES.map((scope) => {
              const Icon = scope.icon;
              const isSelected = discoveryScope === scope.id;
              return (
                <button
                  key={scope.id}
                  type="button"
                  onClick={() => setDiscoveryScope(scope.id)}
                  aria-pressed={isSelected}
                  style={{
                    ...styles.scopeButton,
                    ...(isSelected ? styles.cardSelected : {}),
                  }}
                >
                  <Icon size={16} color={isSelected ? "var(--primary)" : "var(--text-secondary)"} />
                  <div style={styles.goalCopy}>
                    <div style={styles.scopeTitle}>{scope.label}</div>
                    <div style={styles.scopeDesc}>{scope.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Optional Prompt */}
        <section style={styles.promptBox}>
          <div style={styles.promptHeader}>
            <MessageSquareQuote size={16} color="var(--primary)" />
            <span style={styles.sectionLabel}>PROFILE ICEBREAKER (OPTIONAL)</span>
          </div>

          <div style={styles.promptPills}>
            {PROMPT_QUESTIONS.map((q) => {
              const active = promptQuestion === q;
              return (
                <button
                  key={q}
                  type="button"
                  aria-pressed={active} onClick={() => setPromptQuestion(q)}
                  style={{
                    ...styles.promptPill,
                    ...(active ? styles.promptPillActive : {}),
                  }}
                >
                  {q}
                </button>
              );
            })}
          </div>

          <textarea
            value={promptAnswer}
            onChange={(e) => setPromptAnswer(e.target.value)}
            maxLength={120}
            aria-label="Your answer" placeholder="Write a quick answer that sparks a conversation..."
            style={styles.promptTextarea}
          />
          <div style={styles.charCount}>{promptAnswer.length}/120</div>
        </section>

        {/* Finish Footer */}
        <footer style={styles.footer}>
          <motion.button
            type="button"
            whileHover={isReady && !loading ? { scale: 1.01 } : {}}
            whileTap={isReady && !loading ? { scale: 0.985 } : {}}
            disabled={!isReady || loading}
            onClick={handleFinish}
            style={{
              ...styles.finishButton,
              opacity: !isReady || loading ? 0.45 : 1,
              cursor: !isReady || loading ? "not-allowed" : "pointer",
            }}
          >
            <Check size={17} />
            <span>{loading ? "Saving..." : "Continue to Socials"}</span>
          </motion.button>

          <button
            type="button"
            onClick={() => navigate("/connect-socials")}
            style={styles.skipButton}
          >
            Skip for now
          </button>
        </footer>
      </div>
    </motion.main>
  );
}

const styles = {
  page: {
    minHeight: "100dvh",
    background: "var(--background)",
    color: "var(--text)",
    padding: "32px 20px 56px",
    boxSizing: "border-box",
    display: "flex",
    justifyContent: "center",
  },
  container: {
    width: "100%",
    maxWidth: 520,
  },
  section: {
    marginBottom: 26,
  },
  sectionHead: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionLabel: {
    fontSize: 11,
    letterSpacing: "0.09em",
    color: "var(--text-secondary)",
    fontWeight: 700,
  },
  sectionMeta: {
    fontSize: 12,
    color: "var(--text-secondary)",
    fontWeight: 600,
  },
  goalList: {
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },
  goalCard: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    gap: 14,
    padding: "13px 14px",
    borderRadius: 10,
    border: "1px solid var(--border)",
    background: "var(--surface-raised)",
    color: "var(--text)",
    textAlign: "left",
    cursor: "pointer",
    transition: "all 0.18s ease",
  },
  cardSelected: {
    background: "var(--primary-soft)",
    borderColor: "var(--primary)",
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    background: "var(--surface-muted)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  iconBoxSelected: {
    background: "var(--primary)",
  },
  goalCopy: {
    flex: 1,
    minWidth: 0,
  },
  goalTitle: {
    fontSize: 14.5,
    fontWeight: 600,
    color: "var(--text)",
    marginBottom: 2,
  },
  goalDesc: {
    fontSize: 12.5,
    color: "var(--text-secondary)",
    lineHeight: 1.4,
  },
  checkCircle: {
    width: 19,
    height: 19,
    borderRadius: "50%",
    border: "1px solid var(--border-strong)",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    color: "var(--text)",
  },
  checkCircleActive: {
    color:"var(--on-primary)",
    background: "var(--primary)",
    borderColor: "var(--primary)",
  },
  vibeGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 10,
  },
  vibeCard: {
    padding: "14px",
    borderRadius: 10,
    border: "1px solid var(--border)",
    background: "var(--surface-raised)",
    color: "var(--text)",
    textAlign: "left",
    cursor: "pointer",
    transition: "all 0.18s ease",
  },
  vibeTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  vibeTitle: {
    fontSize: 14,
    fontWeight: 600,
    marginBottom: 4,
  },
  vibeTagline: {
    fontSize: 12,
    color: "var(--text-secondary)",
    lineHeight: 1.45,
  },
  scopeList: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },
  scopeButton: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "12px 14px",
    borderRadius: 10,
    border: "1px solid var(--border)",
    background: "var(--surface-raised)",
    color: "var(--text)",
    textAlign: "left",
    cursor: "pointer",
  },
  scopeTitle: {
    fontSize: 14,
    fontWeight: 600,
  },
  scopeDesc: {
    fontSize: 12,
    color: "var(--text-secondary)",
    marginTop: 2,
  },
  promptBox: {
    background: "var(--surface-raised)",
    border: "1px solid var(--border)",
    borderRadius: 10,
    padding: "16px",
    marginBottom: 24,
  },
  promptHeader: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  promptPills: {
    display: "flex",
    flexWrap: "wrap",
    gap: 7,
    marginBottom: 12,
  },
  promptPill: {
    padding: "6px 11px",
    borderRadius: 999,
    border: "1px solid var(--border)",
    background: "var(--surface-muted)",
    color: "var(--text-secondary)",
    fontSize: 12,
    cursor: "pointer",
  },
  promptPillActive: {
    borderColor: "var(--primary)",
    background: "var(--primary-soft)",
    color: "var(--text)",
    fontWeight: 600,
  },
  promptTextarea: {
    width: "100%",
    minHeight: 78,
    borderRadius: 9,
    border: "1px solid var(--border-strong)",
    background: "var(--surface-muted)",
    color: "var(--text)",
    padding: "12px 14px",
    fontSize: 14,
    outline: "none",
    resize: "none",
    boxSizing: "border-box",
    fontFamily: "inherit",
  },
  charCount: {
    textAlign: "right",
    fontSize: 11.5,
    color: "var(--text-secondary)",
    marginTop: 6,
  },
  footer: {
    marginTop: 8,
  },
  finishButton: {
    width: "100%",
    height: 54,
    background: "var(--primary)",
    color: "var(--on-primary)",
    border: "none",
    borderRadius: 10,
    fontSize: 15.5,
    fontWeight: 700,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  skipButton: {
    display: "block",
    margin: "16px auto 0",
    background: "transparent",
    border: "none",
    color: "var(--text-secondary)",
    fontSize: 13.5,
    cursor: "pointer",
  },
};
