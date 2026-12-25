import ProfileSettings from "../components/ThemeToggle";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { LogOut, Pencil, Save } from "lucide-react";
import SocialLinksEditor from "../components/profile/SocialLinksEditor";
import {
  DISCOVERY_SCOPES,
  GOAL_OPTIONS,
  VIBE_OPTIONS,
} from "../data/onboardingOptions";
import { auth } from "../firebase/config";
import { logout } from "../services/authservice";
import {
  saveUserProfilePatch,
} from "../services/userService";
import { normalizeGitHub, normalizeInstagram, normalizeLinkedIn } from "../utils/socialLinks";

export default function Profile({ profile }) {
  const navigate = useNavigate();
  const cached = profile;


  const [loggingOut,setLoggingOut]=useState(false);
  const [draft, setDraft] = useState(null);
  const [savingDetails, setSavingDetails] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const edited = useRef(new Set());
  const [linkedin, setLinkedin] = useState(cached.socials?.linkedin || "");
  const [instagram,setInstagram] = useState(cached.socials?.instagram || "");
  const [github, setGithub] = useState(cached.socials?.github || "");
  const [showValidation, setShowValidation] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!edited.current.has("linkedin")) setLinkedin(profile.socials?.linkedin || "");
    if (!edited.current.has("instagram")) setInstagram(profile.socials?.instagram || "");
    if (!edited.current.has("github")) setGithub(profile.socials?.github || "");
  }, [profile.socials]);

  const user = auth.currentUser;
  const displayName = profile?.fullName || user?.displayName || "Swipr Member";
  const displayEmail = profile?.email || user?.email || "";
  const avatarUrl = profile?.photoPreview?.startsWith("blob:") ? profile.photoPreview : "";
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  const selectedVibe = VIBE_OPTIONS.find((item) => item.id === profile?.vibe);
  const selectedGoals = GOAL_OPTIONS.filter((item) =>
    profile?.goals?.includes(item.id)
  );
  const selectedScope = DISCOVERY_SCOPES.find(
    (item) => item.id === profile?.discoveryScope
  );
  const interests = profile?.interests || [];


  async function saveDetails(event) {
    event.preventDefault();
    if (savingDetails) return;
    const patch = Object.fromEntries(Object.entries(draft).map(([key, value]) =>
      [key, value.trim()]
    ));
    if ("fullName" in patch && !patch.fullName) return toast.error("Enter your name.");
    if ("username" in patch) {
      patch.username = patch.username.replace(/^@+/, "").trim().toLowerCase();
      if (!patch.username) return toast.error("Enter a username.");
    }
    if (!Object.keys(patch).length) return setDraft(null);
    setSavingDetails(true);
    try {
      await saveUserProfilePatch(patch, { requireSync: true });

      setDraft(null);
      toast.success("Profile saved.");
    } catch {
      toast.error("Couldn’t save your profile. Please try again.");
    } finally {
      setSavingDetails(false);
    }
  }

  function field(key, label, fallback = "") {
    return (
      <label style={{ display: "grid", gap: 6, fontSize: 14 }}>
        {label}
        <input
          maxLength={key==="chatName" ? 40 : undefined}
          style={styles.detailInput}
          value={draft[key] ?? profile[key] ?? fallback}
          onChange={event => setDraft({ ...draft, [key]: event.target.value })}
        />
      </label>
    );
  }

  const handleSaveSocials = async () => {
    setShowValidation(true);

    const parsedLinkedIn = normalizeLinkedIn(linkedin);
    const parsedGitHub = normalizeGitHub(github);
    const parsedInstagram = normalizeInstagram(instagram);

    if (!parsedLinkedIn.valid || !parsedGitHub.valid || !parsedInstagram.valid) {
      toast.error("Please fix the highlighted link before saving.");
      return;
    }

    try {
      setSaving(true);
      await saveUserProfilePatch({
        socials: {
          linkedin: parsedLinkedIn.url,
          github: parsedGitHub.url,
          instagram: parsedInstagram.url,
        },
        socialsSkipped: !parsedLinkedIn.url && !parsedGitHub.url && !parsedInstagram.url,
      }, {requireSync:true});

      setLinkedin(parsedLinkedIn.url);
      setGithub(parsedGitHub.url);
      setInstagram(parsedInstagram.url);
      toast.success("Profile links saved.");
    } catch (error) {
      toast.error(error.message || "Could not update social links.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      toast.success("Logged out");
      navigate("/login",{replace:true});
    } catch (error) {
      setLoggingOut(false);
      toast.error(error.message || "Could not log out.");
    }
  };

  return (
      <div style={styles.wrapper}>
        <header style={styles.header}>
          <div>
            <h1 style={styles.pageTitle}>Your Profile</h1>
            <p style={styles.pageSub}>
              Manage your personal details, interests, and connected links.
            </p>
          </div>

          {user && (
            <button
              type="button"
              disabled={loggingOut}
              onClick={handleLogout}
              style={styles.logoutBtn}
            >
              <LogOut size={14} />
              <span>Log out</span>
            </button>
          )}
        </header>

        {/* User Identity Details */}
        <section style={styles.card}>
          <div style={styles.identityTop}>
            <div style={styles.avatarCircle}>
              {avatarUrl && !photoError ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setPhotoError(true)}
                  style={styles.avatarImg}
                />
              ) : (
                <span style={styles.initialsText}>{initials || "S"}</span>
              )}
            </div>

            <div style={styles.identityMeta}>
              <h2 style={styles.name}>{displayName}</h2>
              {profile.chatName && <div style={styles.subText}>Chat name · {profile.chatName}</div>}
              {profile?.username && (
                <div style={styles.username}>@{profile.username}</div>
              )}
              {displayEmail && <div style={styles.subText}>{displayEmail}</div>}
              {profile?.college && (
                <div style={styles.subText}>{profile.college}</div>
              )}
            </div>

            {!draft && <div style={{display:"grid",gap:6,justifyItems:"center"}}><button
              type="button"
              onClick={() => setDraft({})}
              style={styles.editMiniBtn}
              aria-label="Edit profile details"
            >
              <Pencil size={13} />
              <span>Edit</span>
            </button><ProfileSettings onLogout={handleLogout} loggingOut={loggingOut}/></div>}
          </div>

          {draft && (
            <form onSubmit={saveDetails}>
              <fieldset disabled={savingDetails} style={{ display: "grid", gap: 14, minWidth: 0, border: 0, margin: "18px 0 0", padding: 0 }}>
                {field("fullName", "Full name", user?.displayName)}
                {field("username", "Username")}
                {field("chatName", "Display name in chat")}
                <small>Shown on new messages and while typing. Leave blank to use the name you joined the project with.</small>
                <details>
                  <summary style={{ cursor: "pointer" }}>Bio and college</summary>
                  {field("bio", "Bio")}
                  {field("college", "College or company")}
                </details>
                <div style={{ display: "flex", gap: 12 }}>
                  <button type="button" style={styles.editMiniBtn} onClick={() => setDraft(null)}>Cancel</button>
                  <button type="submit" style={{ ...styles.saveButton, marginTop: 0 }}>
                    {savingDetails ? "Saving…" : "Save"}
                  </button>
                </div>
              </fieldset>
            </form>
          )}
          {profile?.bio ? (
            <p style={styles.bio}>{profile.bio}</p>
          ) : (
            <p style={styles.mutedHint}>
              No bio added yet. Tap Edit to add a short introduction.
            </p>
          )}

          {profile?.prompt?.answer && (
            <div style={styles.promptBox}>
              <div style={styles.promptQ}>{profile.prompt.question}</div>
              <div style={styles.promptA}>{profile.prompt.answer}</div>
            </div>
          )}
        </section>

        {/* Interests */}
        <section style={styles.card}>
          <div style={styles.cardHeader}>
            <h3 style={styles.cardTitle}>Interests ({interests.length})</h3>
            <button
              type="button"
              onClick={() => navigate("/interests")}
              style={styles.linkBtn}
            >
              Edit
            </button>
          </div>

          {interests.length > 0 ? (
            <div style={styles.pillRow}>
              {interests.map((item) => (
                <span key={item} style={styles.interestPill}>
                  {item}
                </span>
              ))}
            </div>
          ) : (
            <p style={styles.mutedHint}>No interests selected yet.</p>
          )}
        </section>

        {/* Vibe, Goals & Discovery Scope */}
        <section style={styles.card}>
          <div style={styles.cardHeader}>
            <h3 style={styles.cardTitle}>Collaboration Preferences</h3>
            <button
              type="button"
              onClick={() => navigate("/preferences")}
              style={styles.linkBtn}
            >
              Edit
            </button>
          </div>

          <div style={styles.detailGrid}>
            <div style={styles.detailItem}>
              <div style={styles.detailLabel}>SOCIAL ENERGY</div>
              <div style={styles.detailValue}>
                {selectedVibe ? selectedVibe.label : "Not set"}
              </div>
            </div>

            <div style={styles.detailItem}>
              <div style={styles.detailLabel}>DISCOVERY PRIORITY</div>
              <div style={styles.detailValue}>
                {selectedScope ? selectedScope.label : "Open to Everyone"}
              </div>
            </div>
          </div>

          <div style={{ marginTop: 14 }}>
            <div style={styles.detailLabel}>GOALS</div>
            {selectedGoals.length > 0 ? (
              <div style={styles.pillRow}>
                {selectedGoals.map((goal) => (
                  <span key={goal.id} style={styles.goalPill}>
                    {goal.label}
                  </span>
                ))}
              </div>
            ) : (
              <p style={styles.mutedHint}>No goals selected yet.</p>
            )}
          </div>
        </section>

        {/* Connected Accounts */}
        <section style={styles.section}>
          <div style={styles.sectionHeader}>
            <h3 style={styles.sectionTitle}>Connected Accounts</h3>
            <p style={styles.sectionDesc}>
              Signed-in Swipr members can see your bio, interests, projects and the links you share here.
            </p>
          </div>

          <SocialLinksEditor
            linkedinValue={linkedin}
            githubValue={github}
            instagramValue={instagram}
            onChangeInstagram={value=>{edited.current.add("instagram"); setInstagram(value);}}
            onChangeLinkedIn={value=>{edited.current.add("linkedin"); setLinkedin(value);}}
            onChangeGitHub={value=>{edited.current.add("github"); setGithub(value);}}
            showValidation={showValidation}
          />

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveSocials}
            style={{
              ...styles.saveButton,
              opacity: saving ? 0.65 : 1,
            }}
          >
            <Save size={15} />
            <span>{saving ? "Saving links..." : "Save Connected Accounts"}</span>
          </button>
        </section>
      </div>

  );
}

const styles = {
  wrapper: {
    display: "flex",
    flexDirection: "column",
    gap: 16,
    maxWidth: 680,
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 4,
  },
  pageTitle: {
    margin: "0 0 4px",
    fontSize: "clamp(24px, 4vw, 28px)",
    fontWeight: 700,
    letterSpacing: "-0.02em",
    color: "var(--text)",
  },
  pageSub: {
    margin: 0,
    fontSize: 14,
    color: "var(--text-secondary)",
  },
  logoutBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "10px 15px",
    minHeight: 44,
    borderRadius: 10,
    border: "1px solid var(--border)",
    background: "var(--panel-glass)",
    color: "var(--danger)",
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer",
    flexShrink: 0,
  },
  card: {
    background: "var(--panel-glass)",
    backdropFilter: "var(--panel-blur)",
    WebkitBackdropFilter: "var(--panel-blur)",
    border: "1px solid var(--border)",
    borderRadius: 10,
    padding: 18,
  },
  identityTop: {
    display: "flex",
    alignItems: "flex-start",
    gap: 14,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 16,
    background: "var(--primary-soft)",
    border: "1px solid var(--border)",
    overflow: "hidden",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  avatarImg: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },
  initialsText: {
    fontSize: 20,
    fontWeight: 700,
    color: "var(--text)",
  },
  identityMeta: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    margin: 0,
    fontSize: 19,
    fontWeight: 700,
    color: "var(--text)",
  },
  username: {
    marginTop: 2,
    fontSize: 13.5,
    fontWeight: 600,
    color: "var(--text-secondary)",
  },
  subText: {
    marginTop: 3,
    fontSize: 12.5,
    color: "var(--text-secondary)",
    wordBreak: "break-word",
  },
  editMiniBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: 5,
    padding: "7px 12px",
    borderRadius: 10,
    border: "1px solid var(--border)",
    background: "var(--surface-muted)",
    color: "var(--text)",
    fontSize: 12.5,
    fontWeight: 600,
    cursor: "pointer",
    flexShrink: 0,
  },
  bio: {
    margin: "14px 0 0",
    fontSize: 14,
    lineHeight: 1.6,
    color: "var(--text)",
  },
  mutedHint: {
    margin: "10px 0 0",
    fontSize: 13.5,
    color: "var(--text-secondary)",
  },
  promptBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    background: "var(--surface-muted)",
    border: "1px solid var(--border)",
  },
  promptQ: {
    fontSize: 11.5,
    color: "var(--text-secondary)",
    marginBottom: 4,
  },
  promptA: {
    fontSize: 13.5,
    color: "var(--text)",
    fontWeight: 600,
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  cardTitle: {
    margin: 0,
    fontSize: 15,
    fontWeight: 700,
    color: "var(--text)",
  },
  linkBtn: {
    background: "transparent",
    border: "none",
    color: "var(--text)",
    fontSize: 13,
    fontWeight: 700,
    cursor: "pointer",
    padding: 0,
    textDecoration: "underline",
    textUnderlineOffset: "3px",
  },
  pillRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 7,
  },
  interestPill: {
    padding: "5px 11px",
    borderRadius: 999,
    background: "var(--primary-soft)",
    border: "1px solid var(--border)",
    color: "var(--text)",
    fontSize: 12.5,
    fontWeight: 600,
  },
  goalPill: {
    padding: "5px 11px",
    borderRadius: 999,
    background: "var(--surface-muted)",
    border: "1px solid var(--border)",
    color: "var(--text)",
    fontSize: 12.5,
    fontWeight: 600,
  },
  detailGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 12,
  },
  detailItem: {
    padding: 12,
    borderRadius: 12,
    background: "var(--surface-muted)",
    border: "1px solid var(--border)",
  },
  detailLabel: {
    fontSize: 10.5,
    fontWeight: 700,
    letterSpacing: "0.08em",
    color: "var(--text-secondary)",
    marginBottom: 5,
  },
  detailValue: {
    fontSize: 13.5,
    fontWeight: 600,
    color: "var(--text)",
  },
  section: {
    marginTop: 4,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitle: {
    margin: "0 0 4px",
    fontSize: 16,
    fontWeight: 700,
    color: "var(--text)",
  },
  sectionDesc: {
    margin: 0,
    fontSize: 13,
    lineHeight: 1.5,
    color: "var(--text-secondary)",
  },
  detailInput: {
    width: "100%", minWidth: 0, boxSizing: "border-box", padding: "12px 14px",
    borderRadius: 12, border: "1px solid var(--border-strong)",
    background: "var(--surface-raised)", color: "var(--text)", fontSize: 16,
  },
  saveButton: {
    width: "100%",
    height: 48,
    marginTop: 14,
    border: "none",
    borderRadius: 12,
    background: "var(--primary)",
    color: "var(--on-primary)",
    fontSize: 14.5,
    fontWeight: 700,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    cursor: "pointer",
  },
};
