import { motion } from "framer-motion";
import { CheckCircle2, ExternalLink, X } from "lucide-react";
import { FaGithub, FaInstagram, FaLinkedin } from "react-icons/fa";
import { normalizeGitHub, normalizeInstagram, normalizeLinkedIn } from "../../utils/socialLinks";

const PROVIDERS = [
  {
    key: "linkedin",
    name: "LinkedIn",
    subtitle: "Share your background, college, or work journey",
    placeholder: "linkedin.com/in/your-handle or your-handle",
    icon: FaLinkedin,
    normalize: normalizeLinkedIn,
  },
  {
    key: "github",
    name: "GitHub",
    subtitle: "Show off projects, repos, and what you are building",
    placeholder: "github.com/username or @username",
    icon: FaGithub,
    normalize: normalizeGitHub,
  },
  {
    key: "instagram",
    name: "Instagram",
    subtitle: "Share your creative work and updates",
    placeholder: "instagram.com/username or @username",
    icon: FaInstagram,
    normalize: normalizeInstagram,
  },
];

export default function SocialLinksEditor({
  linkedinValue,
  githubValue,
  instagramValue,
  onChangeInstagram,
  onChangeLinkedIn,
  onChangeGitHub,
  showValidation = false,
}) {
  const values = { linkedin: linkedinValue, github: githubValue, instagram: instagramValue };
  const handlers = { linkedin: onChangeLinkedIn, github: onChangeGitHub, instagram: onChangeInstagram };

  const palette = {
    cardBg: "var(--surface-raised)",
    cardBorder: "var(--border)",
    cardConnectedBorder: "var(--primary)",
    cardErrorBorder: "var(--danger)",
    iconBoxBg: "var(--primary-soft)",
    iconColor: "var(--text)",
    titleColor: "var(--text)",
    subColor: "var(--text-secondary)",
    connectedBg: "var(--primary-soft)",
    connectedColor: "var(--text)",
    optionalBg: "var(--surface-muted)",
    optionalColor: "var(--text-secondary)",
    inputBg: "var(--surface-muted)",
    inputBorder: "var(--border-strong)",
    inputColor: "var(--text)",
    previewColor: "var(--text-secondary)",
    linkColor: "var(--primary-hover)",
    errorColor: "var(--danger)",
  };

  return (
    <div style={styles.stack}>
      {PROVIDERS.map((provider) => {
        const Icon = provider.icon;
        const raw = values[provider.key] || "";
        const parsed = provider.normalize(raw);
        const isConnected = !parsed.empty && parsed.valid;
        const hasError = !parsed.empty && !parsed.valid && showValidation;

        return (
          <motion.div
            key={provider.key}
            layout
            style={{
              ...styles.card,
              background: palette.cardBg,
              borderColor: hasError
                ? palette.cardErrorBorder
                : isConnected
                ? palette.cardConnectedBorder
                : palette.cardBorder,
            }}
          >
            <div style={styles.cardTop}>
              <div style={styles.brandGroup}>
                <div
                  style={{
                    ...styles.iconBox,
                    background: palette.iconBoxBg,
                  }}
                >
                  <Icon size={20} color={palette.iconColor} />
                </div>

                <div>
                  <div
                    style={{ ...styles.brandName, color: palette.titleColor }}
                  >
                    {provider.name}
                  </div>
                  <div style={{ ...styles.brandSub, color: palette.subColor }}>
                    {provider.subtitle}
                  </div>
                </div>
              </div>

              {isConnected ? (
                <span
                  style={{
                    ...styles.connectedBadge,
                    background: palette.connectedBg,
                    color: palette.connectedColor,
                  }}
                >
                  <CheckCircle2 size={13} />
                  <span>Ready</span>
                </span>
              ) : (
                <span
                  style={{
                    ...styles.optionalBadge,
                    background: palette.optionalBg,
                    color: palette.optionalColor,
                  }}
                >
                  Optional
                </span>
              )}
            </div>

            <div style={styles.inputRow}>
              <input aria-label={provider.name+" profile link"}
                type="text"
                value={raw}
                onChange={(e) => handlers[provider.key](e.target.value)}
                placeholder={provider.placeholder}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                style={{
                  ...styles.input,
                  background: palette.inputBg,
                  borderColor: palette.inputBorder,
                  color: palette.inputColor,
                }}
              />

              {raw && (
                <button
                  type="button"
                  onClick={() => handlers[provider.key]("")}
                  aria-label={`Clear ${provider.name}`}
                  style={{ ...styles.clearButton, color: palette.subColor }}
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {isConnected && (
              <div
                style={{ ...styles.previewRow, color: palette.previewColor }}
              >
                <span style={styles.previewText}>
                  Links to <strong>{parsed.url}</strong>
                </span>
                <a
                  href={parsed.url}
                  target="_blank"
                  aria-label={"Open link to "+provider.name+" in new tab"} rel="noreferrer"
                  style={{ ...styles.previewLink, color: palette.linkColor }}
                >
                  <span>Open link</span>
                  <ExternalLink size={12} />
                </a>
              </div>
            )}

            {hasError && (
              <div style={{ ...styles.errorText, color: palette.errorColor }}>
                {parsed.error}
              </div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}

const styles = {
  stack: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  card: {
    border: "1px solid",
    borderRadius: 10,
    padding: 16,
    transition: "border-color 0.2s ease",
  },
  cardTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 12,
  },
  brandGroup: {
    display: "flex",
    alignItems: "center",
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 11,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  brandName: {
    fontSize: 15,
    fontWeight: 700,
    marginBottom: 2,
  },
  brandSub: {
    fontSize: 12.5,
    lineHeight: 1.4,
  },
  connectedBadge: {
    display: "inline-flex",
    alignItems: "center",
    gap: 5,
    padding: "4px 9px",
    borderRadius: 999,
    fontSize: 11.5,
    fontWeight: 700,
    flexShrink: 0,
  },
  optionalBadge: {
    padding: "4px 9px",
    borderRadius: 999,
    fontSize: 11.5,
    fontWeight: 600,
    flexShrink: 0,
  },
  inputRow: {
    position: "relative",
  },
  input: {
    width: "100%",
    height: 46,
    borderRadius: 11,
    border: "1px solid",
    padding: "0 42px 0 13px",
    fontSize: 14,
    outline: "none",
    boxSizing: "border-box",
  },
  clearButton: {
    position: "absolute",
    right: 4,
    top: "50%",
    transform: "translateY(-50%)",
    background: "transparent",
    border: "none",
    cursor: "pointer",
    padding: 9,
    display: "inline-flex",
  },
  previewRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    marginTop: 10,
    fontSize: 12,
  },
  previewText: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  previewLink: {
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    textDecoration: "none",
    fontWeight: 600,
    flexShrink: 0,
  },
  errorText: {
    marginTop: 8,
    fontSize: 12,
  },
};
