import { profileSession } from "../services/session";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Check, Plus, Search, X } from "lucide-react";
import OnboardingHeader from "../components/onboarding/OnboardingHeader";
import {
  INTEREST_CATEGORIES,
  INTEREST_ITEMS,
} from "../data/onboardingOptions";
import {
  getCachedOnboardingProfile,
  loadUserProfile,
  saveUserProfilePatch,
} from "../services/userService";

const MIN_INTERESTS = 3;
const MAX_INTERESTS = 10;

export default function Interests() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(
    () => getCachedOnboardingProfile().interests || []
  );
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    loadUserProfile().then((profile) => {
      if (active && Array.isArray(profile?.interests) && profile.interests.length) {
        setSelected(profile.interests.slice(0, MAX_INTERESTS));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const iconByLabel = useMemo(() => {
    const map = new Map();
    for (const item of INTEREST_ITEMS) {
      map.set(item.label.toLowerCase(), item.icon);
    }
    return map;
  }, []);

  const normalizedQuery = searchQuery.trim();
  const queryLower = normalizedQuery.toLowerCase();

  const filteredItems = useMemo(() => {
    return INTEREST_ITEMS.filter((item) => {
      const matchesCategory =
        activeCategory === "all" || item.category === activeCategory;
      const matchesSearch =
        !queryLower || item.label.toLowerCase().includes(queryLower);
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, queryLower]);

  const canAddCustom = useMemo(() => {
    if (normalizedQuery.length < 2 || normalizedQuery.length > 28) return false;
    const existsInCatalog = INTEREST_ITEMS.some(
      (item) => item.label.toLowerCase() === queryLower
    );
    const existsInSelected = selected.some(
      (item) => item.toLowerCase() === queryLower
    );
    return !existsInCatalog && !existsInSelected;
  }, [normalizedQuery, queryLower, selected]);

  const toggleInterest = (label) => {
    setSelected((previous) => {
      if (previous.includes(label)) {
        return previous.filter((item) => item !== label);
      }

      if (previous.length >= MAX_INTERESTS) {
        toast.error(`You can pick up to ${MAX_INTERESTS} interests.`);
        return previous;
      }

      return [...previous, label];
    });
  };

  const handleAddCustom = () => {
    if (!canAddCustom) return;
    if (selected.length >= MAX_INTERESTS) {
      toast.error(`You can pick up to ${MAX_INTERESTS} interests.`);
      return;
    }

    const formatted = normalizedQuery
      .split(/\s+/)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

    setSelected((previous) => [...previous, formatted]);
    setSearchQuery("");
    toast.success(`Added "${formatted}"`);
  };

  const handleContinue = async () => {
    if (selected.length < MIN_INTERESTS) {
      toast.error(`Select at least ${MIN_INTERESTS} interests to continue.`);
      return;
    }

    try {
      setLoading(true);
      await saveUserProfilePatch({ interests: selected }, {requireSync:true});
      navigate("/preferences");
    } catch (error) {
      toast.error(error.message || "Could not save your interests.");
    } finally {
      setLoading(false);
    }
  };

  const remainingForMin = Math.max(0, MIN_INTERESTS - selected.length);
  const ready = selected.length >= MIN_INTERESTS;

  return (
    <motion.main
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      style={styles.page}
    >
      <div style={styles.container}>
        <OnboardingHeader
          step={2}
          totalSteps={4}
          title="What are you into?"
          subtitle="Choose 3 to 10 interests to show on your member profile, or skip this step."
          onBack={() => navigate("/complete-profile", { state: { profileSession: profileSession() } })}
        />

        {/* Search + Custom Add */}
        <div style={styles.searchWrap}>
          <Search size={16} color="var(--text-secondary)" style={styles.searchIcon} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && canAddCustom) {
                e.preventDefault();
                handleAddCustom();
              }
            }}
            aria-label="Search or add interests" placeholder="Search or type your own interest..."
            style={styles.searchInput}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              style={styles.clearSearchBtn}
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Category Filter Pills */}
        <div style={styles.categoryRow} role="group" aria-label="Interest categories">
          {INTEREST_CATEGORIES.map((category) => {
            const isActive = activeCategory === category.id;
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveCategory(category.id)}
                style={{
                  ...styles.categoryTab,
                  ...(isActive ? styles.categoryTabActive : {}),
                }}
              >
                {category.label}
              </button>
            );
          })}
        </div>

        {/* Selected Tray */}
        <section style={styles.selectedPanel}>
          <div style={styles.selectionHeader}>
            <span style={styles.sectionLabel}>
              {ready
                ? "GREAT MIX — READY TO CONTINUE"
                : `PICK ${remainingForMin} MORE TO SAVE INTERESTS`}
            </span>

            <div style={styles.counterGroup}>
              {selected.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelected([])}
                  style={styles.clearAllBtn}
                >
                  Clear
                </button>
              )}
              <span
                style={{
                  ...styles.counterBadge,
                  color: ready ? "var(--primary)" : "var(--text-secondary)",
                  borderColor: ready ? "var(--primary)" : "var(--border-strong)",
                }}
              >
                {selected.length} / {MAX_INTERESTS}
              </span>
            </div>
          </div>

          {selected.length > 0 ? (
            <div style={styles.selectedChips}>
              <AnimatePresence initial={false}>
                {selected.map((label) => (
                  <motion.button
                    key={label}
                    type="button"
                    layout
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ duration: 0.16 }}
                    onClick={() => toggleInterest(label)}
                    style={styles.selectedChip}
                    aria-label={"Remove "+label}
                  >
                    <span>{label}</span>
                    <X size={13} style={{flexShrink:0}} />
                  </motion.button>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <p style={styles.emptySelectedHint}>
              Tap any topics below — or type your own above.
            </p>
          )}
        </section>

        {/* Choices Grid */}
        <section>
          {canAddCustom && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={handleAddCustom}
              style={styles.customAddButton}
            >
              <Plus size={16} />
              <span>Add &ldquo;{normalizedQuery}&rdquo; as a custom interest</span>
            </motion.button>
          )}

          <div style={styles.chipsGrid}>
            {filteredItems.map((item) => {
              const Icon = item.icon || Search;
              const isSelected = selected.includes(item.label);

              return (
                <motion.button
                  key={item.label}
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => toggleInterest(item.label)}
                  aria-pressed={isSelected}
                  style={{
                    ...styles.interestChip,
                    ...(isSelected ? styles.interestChipSelected : {}),
                  }}
                >
                  <span style={styles.chipLeft}>
                    <Icon
                      size={16}
                      color={isSelected ? "var(--primary)" : "var(--text-secondary)"}
                      style={{ flexShrink: 0 }}
                    />
                    <span>{item.label}</span>
                  </span>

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

            {/* Show custom selected items when viewing All */}
            {activeCategory === "all" &&
              selected
                .filter((label) => !iconByLabel.has(label.toLowerCase()))
                .filter(
                  (label) =>
                    !queryLower || label.toLowerCase().includes(queryLower)
                )
                .map((customLabel) => (
                  <motion.button
                    key={`custom-${customLabel}`}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => toggleInterest(customLabel)}
                    aria-pressed={true}
                    style={{
                      ...styles.interestChip,
                      ...styles.interestChipSelected,
                    }}
                  >
                    <span style={styles.chipLeft}>
                      <Search size={16} style={{flexShrink:0}} color="var(--primary)" />
                      <span>{customLabel}</span>
                    </span>
                    <span
                      style={{
                        ...styles.checkCircle,
                        ...styles.checkCircleActive,
                      }}
                    >
                      <Check size={12} strokeWidth={3} />
                    </span>
                  </motion.button>
                ))}
          </div>

          {filteredItems.length === 0 && !canAddCustom && (
            <div style={styles.noResults}>
              No matching interests found. Try another keyword to add your own.
            </div>
          )}
        </section>

        {/* Footer */}
        <footer style={styles.footer}>
          <motion.button
            type="button"
            whileHover={ready && !loading ? { scale: 1.01 } : {}}
            whileTap={ready && !loading ? { scale: 0.985 } : {}}
            disabled={!ready || loading}
            onClick={handleContinue}
            style={{
              ...styles.continueButton,
              opacity: !ready || loading ? 0.45 : 1,
              cursor: !ready || loading ? "not-allowed" : "pointer",
            }}
          >
            {loading
              ? "Saving choices..."
              : ready
              ? "Continue to Vibe & Goals"
              : `Select ${remainingForMin} more`}
          </motion.button>

          <button
            type="button"
            onClick={() => navigate("/preferences")}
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
    maxWidth: 650,
    minWidth: 0,
  },
  searchWrap: {
    position: "relative",
    marginBottom: 14,
  },
  searchIcon: {
    position: "absolute",
    left: 15,
    top: "50%",
    transform: "translateY(-50%)",
    pointerEvents: "none",
  },
  searchInput: {
    width: "100%",
    height: 48,
    borderRadius: 14,
    border: "1px solid var(--border)",
    background: "var(--surface-raised)",
    color: "var(--text)",
    padding: "0 40px 0 42px",
    fontSize: 14.5,
    outline: "none",
    boxSizing: "border-box",
  },
  clearSearchBtn: {
    position: "absolute",
    right: 12,
    top: "50%",
    transform: "translateY(-50%)",
    background: "transparent",
    border: "none",
    color: "var(--text-secondary)",
    cursor: "pointer",
    padding: 4,
    display: "inline-flex",
  },
  categoryRow: {
    display: "flex",
    gap: 8,
    flexWrap: "wrap",
    paddingBottom: 6,
    marginBottom: 16,
  },
  categoryTab: {
    flexShrink: 0,
    padding: "8px 14px",
    borderRadius: 8,
    background: "var(--surface-muted)",
    border: "1px solid var(--border)",
    color: "var(--text-secondary)",
    fontSize: 13,
    fontWeight: 500,
    cursor: "pointer",
    transition: "all 0.18s ease",
  },
  categoryTabActive: {
    background: "var(--primary-soft)",
    border: "1px solid var(--primary)",
    color: "var(--primary-hover)",
    fontWeight: 600,
  },
  selectedPanel: {
    background: "var(--surface-raised)",
    border: "1px solid var(--border)",
    borderRadius: 12,
    padding: "14px 16px",
    marginBottom: 18,
  },
  selectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  sectionLabel: {
    fontSize: 11,
    letterSpacing: "0.08em",
    color: "var(--text-secondary)",
    fontWeight: 700,
  },
  counterGroup: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    flexShrink: 0,
  },
  clearAllBtn: {
    background: "transparent",
    border: "none",
    color: "var(--text-secondary)",
    fontSize: 12,
    cursor: "pointer",
    padding: "2px 6px",
  },
  counterBadge: {
    fontSize: 12,
    fontWeight: 700,
    padding: "3px 9px",
    borderRadius: 999,
    border: "1px solid var(--border)",
    background: "var(--surface-muted)",
  },
  selectedChips: {
    display: "flex",
    flexWrap: "wrap",
    gap: 7,
    marginTop: 12,
  },
  selectedChip: {
    maxWidth: "100%",
    overflowWrap: "anywhere",
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "6px 10px",
    borderRadius: 999,
    border: "1px solid var(--border-strong)",
    background: "var(--primary-soft)",
    color: "var(--text)",
    fontSize: 12.5,
    fontWeight: 600,
    cursor: "pointer",
  },
  emptySelectedHint: {
    fontSize: 13,
    color: "var(--text-secondary)",
    margin: "8px 0 0",
  },
  customAddButton: {
    overflowWrap: "anywhere",
    width: "100%",
    marginBottom: 12,
    padding: "12px 14px",
    borderRadius: 14,
    border: "1px dashed var(--border-strong)",
    background: "var(--primary-soft)",
    color: "var(--text)",
    fontSize: 13.5,
    fontWeight: 600,
    display: "flex",
    alignItems: "center",
    gap: 8,
    cursor: "pointer",
  },
  chipsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 204px), 1fr))",
    gap: 10,
  },
  interestChip: {
    minHeight: 50,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    padding: "10px 13px",
    borderRadius: 9,
    border: "1px solid var(--border)",
    background: "var(--surface-raised)",
    color: "var(--text)",
    fontSize: 13.5,
    fontWeight: 500,
    textAlign: "left",
    cursor: "pointer",
    transition: "background 0.18s ease, border-color 0.18s ease",
  },
  interestChipSelected: {
    background: "var(--primary-soft)",
    border: "1px solid var(--primary)",
    color: "var(--primary-hover)",
  },
  chipLeft: {
    overflowWrap: "anywhere",
    display: "flex",
    alignItems: "center",
    gap: 9,
    minWidth: 0,
  },
  checkCircle: {
    width: 18,
    height: 18,
    borderRadius: "50%",
    border: "1px solid var(--border-strong)",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    color: "var(--text)",
  },
  checkCircleActive: {
    color: "var(--on-primary)",
    background: "var(--primary)",
    border: "1px solid var(--primary)",
  },
  noResults: {
    textAlign: "center",
    padding: "28px 16px",
    color: "var(--text-secondary)",
    fontSize: 13.5,
    border: "1px solid var(--border)",
    borderRadius: 14,
    marginTop: 8,
  },
  footer: {
    marginTop: 28,
  },
  continueButton: {
    width: "100%",
    height: 54,
    background: "var(--primary)",
    color: "var(--on-primary)",
    border: "none",
    borderRadius: 10,
    fontSize: 15.5,
    fontWeight: 700,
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
