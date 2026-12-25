import ThemeMotion from "./ThemeMotion";
import Ribbon from "./Ribbon";
import glass from "./AppShell.module.css";
import { motion, useReducedMotion } from "framer-motion";
import { NAV_TABS } from "./navConfig";

export default function BottomNav({ requestCount = 0, activeTab = "home", onSelectTab, likesCount = 0, chatsCount = 0 }) {
  const reduced = useReducedMotion();
  const counts = { home: requestCount, likes: likesCount, chats: chatsCount };

  return (
    <nav className={glass.dockWrap} style={styles.dockWrap} aria-label="Main navigation">
      <Ribbon className={glass.dockRibbon} />
      <div className={glass.dock} style={styles.dock}>
        <ThemeMotion/>
        {NAV_TABS.map((tab) => {
          const { Icon } = tab;
          const isActive = activeTab === tab.id;
          const count = counts[tab.id] || 0;
          return (
            <button
              key={tab.id}
                data-tour-tab={tab.id}
              type="button"
              onClick={() => !tab.disabled && onSelectTab(tab.id)}
              disabled={tab.disabled}
              aria-disabled={tab.disabled || undefined}
              aria-current={isActive ? "page" : undefined}
              style={{ ...styles.tabBtn, color: isActive ? "var(--primary-hover)" : "var(--text)", opacity: tab.disabled ? 0.45 : 1, cursor: tab.disabled ? "not-allowed" : "pointer" }}
            >
              {isActive && <motion.span layoutId="swipr-bottom-nav-pill" className={glass.lens} transition={reduced ? {duration:0} : {type:"spring", stiffness:540, damping:36, mass:0.78}} />}
              <span className={glass.tabIcon} style={styles.iconWrap}>
                <Icon active={isActive} aria-hidden="true" />
                {count > 0 && <span style={styles.badge}>{count > 99 ? "99+" : count}</span>}
              </span>
              <span style={{ ...styles.label, fontWeight: isActive ? 700 : 500 }}>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

const styles = {
  dockWrap: {
    position: "fixed",
    left: 0,
    right: 0,
    bottom: "max(12px, env(safe-area-inset-bottom, 0px))",
    display: "flex",
    justifyContent: "center",
    padding: "0 max(12px, env(safe-area-inset-left, 0px)) 0 max(12px, env(safe-area-inset-right, 0px))",
    pointerEvents: "none",
    zIndex: 30,
  },
  dock: {
    pointerEvents: "auto",
    width: "100%",
    maxWidth: 460,
    borderRadius: 38,
    padding: 6,
    display: "grid",
    gridTemplateColumns: `repeat(${NAV_TABS.length}, minmax(0, 1fr))`,
    alignItems: "center",

  },
  tabBtn: {
    position: "relative",
    minHeight: 52,
    border: "none",
    background: "transparent",
    borderRadius: 30,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    cursor: "pointer",
    padding: 0,
    zIndex: 1,
  },
  iconWrap: {
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -11,
    minWidth: 16,
    height: 15,
    padding: "0 4px",
    borderRadius: 999,
    background: "var(--primary)",
    color: "var(--on-primary)",
    fontSize: 9,
    fontWeight: 700,
    lineHeight: "15px",
    textAlign: "center",
  },
  label: {
    fontSize: 10.5,
    letterSpacing: "0.01em",
  },
};
