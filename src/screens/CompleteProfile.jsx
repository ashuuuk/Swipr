import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { FaCamera } from "react-icons/fa";
import OnboardingHeader from "../components/onboarding/OnboardingHeader";
import { auth } from "../firebase/config";
import {
  getCachedOnboardingProfile,
  loadUserProfile,
  saveUserProfilePatch,
} from "../services/userService";

export default function CompleteProfile() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const cached = getCachedOnboardingProfile();

  const [photo, setPhoto] = useState(
    null
  );
  const [photoError, setPhotoError] = useState(false);
  const [fullName, setFullName] = useState(
    cached.fullName || auth.currentUser?.displayName || ""
  );
  const [username, setUsername] = useState(cached.username || "");
  const [bio, setBio] = useState(cached.bio || "");
  const [college, setCollege] = useState(cached.college || "");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    loadUserProfile().then((profile) => {
      if (!active || !profile) return;
      if (profile.fullName && !fullName) setFullName(profile.fullName);
      if (profile.username) setUsername(profile.username);
      if (profile.bio) setBio(profile.bio);
      if (profile.college) setCollege(profile.college);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(false);
    setPhoto(URL.createObjectURL(file));
  };

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);

  const handleContinue = async () => {
    if (!fullName.trim()) {
      toast.error("Please enter your full name.");
      return;
    }

    const cleanUsername = username.trim().replace(/^@+/, "");
    if (!cleanUsername) {
      toast.error("Please choose a username.");
      return;
    }

    try {
      setLoading(true);
      await saveUserProfilePatch({
        fullName: fullName.trim(),
        username: cleanUsername.toLowerCase(),
        bio: bio.trim(),
        college: college.trim(),
      }, {requireSync:true});
      navigate("/interests");
    } catch (error) {
      toast.error(error.message || "Could not save profile.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38 }}
      style={{
        minHeight: "100dvh",
        background: "var(--background)",
        color: "var(--text)",
        justifyContent: "center",
        padding: "32px 20px 56px",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 520,
          marginInline: "auto",
        }}
      >
        <OnboardingHeader
          step={1}
          totalSteps={4}
          title="Complete your profile"
          subtitle="This is how people will discover you on Swipr."
          onBack={() => navigate("/auth")}
        />

        {/* Profile Photo */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            marginBottom: 28,
          }}
        >
          <button
            onClick={() => fileInputRef.current?.click()}
            aria-label="Preview a profile photo"
            type="button"
            style={{
              width: 112,
              height: 112,
              borderRadius: "50%",
              background: "var(--surface-muted)",
              border: "2px solid var(--border-strong)",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              cursor: "pointer",
              overflow: "hidden",
              position: "relative",
            }}
          >
            {photo && !photoError ? (
              <img
                src={photo}
                alt="Selected profile photo preview"
                referrerPolicy="no-referrer"
                onError={() => setPhotoError(true)}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
            ) : (
              <FaCamera size={30} color="var(--primary)" />
            )}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handlePhotoSelect}
          />

          <p
            style={{
              color: "var(--text-secondary)",
              marginTop: 10,
              fontSize: 13.5,
            }}
          >
            Preview a photo on this device (not saved)
          </p>
        </div>

        <form onSubmit={event=>{event.preventDefault();handleContinue();}}>
        <p>Signed-in users can see your name, username and bio.</p>
        <input
          type="text"
          required autoComplete="name" aria-label="Full name" placeholder="Full Name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          style={inputStyle}
        />

        {/* Username */}
        <input
          type="text"
          required autoComplete="username" aria-label="Username" placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          style={{
            ...inputStyle,
            marginTop: 14,
          }}
        />

        {/* Bio */}
        <textarea
          aria-label="Bio" placeholder="Tell people about yourself..."
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={150}
          style={textAreaStyle}
        />

        <div
          style={{
            textAlign: "right",
            color: "var(--text-secondary)",
            fontSize: 12.5,
            marginTop: 6,
          }}
        >
          {bio.length}/150
        </div>

        {/* College */}
        <input
          type="text"
          aria-label="College or company (optional)" placeholder="College / Company (Optional)"
          value={college}
          onChange={(e) => setCollege(e.target.value)}
          style={{
            ...inputStyle,
            marginTop: 14,
          }}
        />

        {/* Continue Button */}
        <motion.button
          type="submit"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.985 }}
          disabled={loading}

          style={{
            ...continueButton,
            opacity: loading ? 0.65 : 1,
          }}
        >
          {loading ? "Saving..." : "Continue to Interests"}
        </motion.button>
        </form>
      </div>
    </motion.div>
  );
}

const inputStyle = {
  width: "100%",
  height: 54,
  borderRadius: 15,
  border: "1px solid var(--border-strong)",
  background: "var(--surface-raised)",
  color: "var(--text)",
  padding: "0 18px",
  fontSize: 16,
  outline: "none",
  boxSizing: "border-box",
};

const textAreaStyle = {
  width: "100%",
  minHeight: 112,
  borderRadius: 15,
  border: "1px solid var(--border-strong)",
  background: "var(--surface-raised)",
  color: "var(--text)",
  padding: "16px 18px",
  fontSize: 16,
  outline: "none",
  resize: "none",
  marginTop: 14,
  boxSizing: "border-box",
  fontFamily: "inherit",
};

const continueButton = {
  width: "100%",
  height: 54,
  marginTop: 26,
  border: "none",
  borderRadius: 15,
  background: "var(--primary)",
  color: "var(--on-primary)",
  fontSize: 16,
  fontWeight: 700,
  cursor: "pointer",
};
