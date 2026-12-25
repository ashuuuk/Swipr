import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import OnboardingHeader from "../components/onboarding/OnboardingHeader";
import SocialLinksEditor from "../components/profile/SocialLinksEditor";
import {
  getCachedOnboardingProfile,
  loadUserProfile,
  saveUserProfilePatch,
} from "../services/userService";
import { normalizeGitHub, normalizeInstagram, normalizeLinkedIn } from "../utils/socialLinks";

export default function ConnectSocials() {
  const navigate = useNavigate();
  const cached = getCachedOnboardingProfile();

  const edited = useRef(new Set());
  const [linkedin, setLinkedin] = useState(cached.socials?.linkedin || "");
  const [instagram,setInstagram] = useState(cached.socials?.instagram || "");
  const [github, setGithub] = useState(cached.socials?.github || "");
  const [showValidation, setShowValidation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [actionState, setActionState] = useState(""); // "" | "connected" | "skipped"

  useEffect(() => {
    let active = true;
    loadUserProfile().then((profile) => {
      if (!active || !profile?.socials) return;
      if (!edited.current.has("linkedin")) setLinkedin(profile.socials.linkedin);
      if (!edited.current.has("instagram")) setInstagram(profile.socials.instagram || "");
      if (!edited.current.has("github")) setGithub(profile.socials.github);
    });
    return () => {
      active = false;
    };
  }, []);

  const parsedLinkedIn = normalizeLinkedIn(linkedin);
  const parsedGitHub = normalizeGitHub(github);
  const parsedInstagram = normalizeInstagram(instagram);
  const hasAnyInput = !parsedLinkedIn.empty || !parsedGitHub.empty || !parsedInstagram.empty;

  const handleSaveApps = async () => {
    setShowValidation(true);

    if (!parsedLinkedIn.valid || !parsedGitHub.valid || !parsedInstagram.valid) {
      toast.error("Please fix the highlighted link before continuing.");
      return;
    }

    if (!hasAnyInput) {
      toast("Add a link or tap Skip for now.");
      return;
    }

    try {
      setLoading(true);
      await saveUserProfilePatch({
        socials: {
          linkedin: parsedLinkedIn.url,
          github: parsedGitHub.url,
          instagram: parsedInstagram.url,
        },
        socialsSkipped: false,
      }, {requireSync:true});

      setLinkedin(parsedLinkedIn.url);
      setGithub(parsedGitHub.url);
      setInstagram(parsedInstagram.url);
      setActionState("connected");
      toast.success("Profile links saved!");
    } catch (error) {
      toast.error(error.message || "Could not save social links.");
    } finally {
      setLoading(false);
    }
  };

  const handleSkipForLater = async () => {
    try {
      setLoading(true);
      await saveUserProfilePatch({
        socialsSkipped: true,
      }, {requireSync:true});
      setActionState("skipped");
      toast("Skipped — you can add social links later in Profile.");
    } catch (error) {
      toast.error(error.message || "Could not skip right now.");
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
          step={4}
          totalSteps={4}
          title="Add social links"
          subtitle="Signed-in users can open these links. Adding them is optional and you can remove them in Profile."
          onBack={() => navigate("/preferences")}
        />

        <SocialLinksEditor
          linkedinValue={linkedin}
          githubValue={github}
          instagramValue={instagram}
          onChangeInstagram={(val) => {
            edited.current.add("instagram");
            setInstagram(val);
            if (actionState) setActionState("");
          }}
          onChangeLinkedIn={(val) => {
            edited.current.add("linkedin");
            setLinkedin(val);
            if (actionState) setActionState("");
          }}
          onChangeGitHub={(val) => {
            edited.current.add("github");
            setGithub(val);
            if (actionState) setActionState("");
          }}
          showValidation={showValidation}
        />

        <div style={styles.privacyNote}>
          <ShieldCheck size={16} color="var(--primary)" style={{ flexShrink: 0 }} />
          <span>
            Only your public profile links are shown on your Swipr card. We never
            post or access private repositories.
          </span>
        </div>

        <footer style={styles.footer}>
          <AnimatePresence mode="wait">
            {actionState ? (
              <motion.div
                key="next-ready"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
                style={styles.nextWrapper}
              >
                <div style={styles.statusBanner}>
                  <CheckCircle2 size={16} color="var(--primary)" />
                  <span>
                    {actionState === "connected"
                      ? "Your links are ready to share."
                      : "Skipped for now — you can add them anytime in Profile."}
                  </span>
                </div>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => navigate("/ready")}
                  style={styles.primaryButton}
                >
                  <span>Next</span>
                  <ArrowRight size={18} />
                </motion.button>
              </motion.div>
            ) : (
              <motion.div
                key="connect-actions"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <motion.button
                  type="button"
                  whileHover={hasAnyInput && !loading ? { scale: 1.01 } : {}}
                  whileTap={hasAnyInput && !loading ? { scale: 0.985 } : {}}
                  disabled={!hasAnyInput || loading}
                  onClick={handleSaveApps}
                  style={{
                    ...styles.primaryButton,
                    opacity: !hasAnyInput || loading ? 0.45 : 1,
                    cursor: !hasAnyInput || loading ? "not-allowed" : "pointer",
                  }}
                >
                  <span>
                    {loading ? "Saving..." : "Save profile links"}
                  </span>
                </motion.button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleSkipForLater}
                  style={styles.skipButton}
                >
                  Skip for now — Add later in Profile
                </button>
              </motion.div>
            )}
          </AnimatePresence>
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
  privacyNote: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    marginTop: 18,
    padding: "12px 14px",
    borderRadius: 14,
    background: "var(--surface-raised)",
    border: "1px solid var(--border)",
    color: "var(--text-secondary)",
    fontSize: 12.5,
    lineHeight: 1.5,
  },
  footer: {
    marginTop: 26,
  },
  nextWrapper: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  statusBanner: {
    display: "flex",
    alignItems: "center",
    gap: 9,
    padding: "12px 14px",
    borderRadius: 14,
    background: "rgba(79, 124, 130, 0.3)",
    border: "1px solid var(--border-strong)",
    color: "var(--primary)",
    fontSize: 13.5,
    fontWeight: 600,
  },
  primaryButton: {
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
    cursor: "pointer",
  },
  skipButton: {
    display: "block",
    width: "100%",
    marginTop: 12,
    height: 48,
    borderRadius: 14,
    border: "1px solid var(--border)",
    background: "var(--surface-raised)",
    color: "var(--text)",
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer",
  },
};
