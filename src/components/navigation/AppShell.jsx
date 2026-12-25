import ThemeMotion from "./ThemeMotion";
import { motion, useReducedMotion } from "framer-motion";
import Wordmark from "../logo/Wordmark";
import Ribbon from "./Ribbon";
import { useEffect, useState } from "react";
import BottomNav from "./BottomNav";
import { NAV_TABS } from "./navConfig";
import styles from "./AppShell.module.css";

export default function AppShell({
  activeTab,
  requestCount = 0,
  fullChat = false,
  onSelectTab,
  likesCount = 0,
  chatsCount = 0,
  profile,
  avatarUrl = "",
  children,
}) {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let timer;
    const activity = () => {
      clearTimeout(timer);
      setIdle(false);
      if (!document.hidden) timer = setTimeout(() => setIdle(true), 5000);
    };
    const events = ["pointerdown", "pointermove", "pointerup", "keydown", "input", "scroll", "wheel", "visibilitychange"];
    events.forEach(event => document.addEventListener(event, activity, {capture:true, passive:true}));
    activity();
    return () => {
      clearTimeout(timer);
      events.forEach(event => document.removeEventListener(event, activity, true));
    };
  }, []);
  const reduced = useReducedMotion();
  const [avatarErr, setAvatarErr] = useState(false);
  const counts = { home: requestCount, likes: likesCount, chats: chatsCount };
  const displayName = profile?.fullName || "Swipr Member";
  const subLabel = profile?.username
    ? `@${profile.username}`
    : profile?.college || "Builder";
  const initial = displayName[0]?.toUpperCase() || "S";

  return (
    <div className={styles.shell} data-conversation={fullChat} style={{ "--ribbon-state": idle ? "running" : "paused" }}>
      <div aria-hidden="true" className="appArt"/>
      <Ribbon className={styles.sideRibbon} />
      <a className={styles.skipLink} href="#main-content">Skip to content</a>
      {/* Desktop Left Sidebar */}
      <aside className={styles.sidebar} aria-label="Primary navigation">
        <ThemeMotion/>
        <div className={styles.sidebarBrand}>
          <Wordmark className={styles.wordmark} />
        </div>

        <nav className={styles.navList}>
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
                className={`${styles.navItem} ${
                  isActive ? styles.navItemActive : ""
                }`}
              >
                {isActive && <motion.span aria-hidden="true" className={styles.sideLens}
                  layoutId="swipr-side-lens"
                  transition={reduced ? {duration:0} : {type:"spring", stiffness:540, damping:36, mass:0.78}} />}
                <span className={styles.tabIcon}><Icon active={isActive} /></span>
                <span>{tab.label}</span>
                {count > 0 && <span className={styles.navBadge}>{count}</span>}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => onSelectTab("profile")}
          className={styles.sidebarFooter}
        >
          <div className={styles.footerAvatar}>
            {avatarUrl && !avatarErr ? (
              <img
                src={avatarUrl}
                alt={displayName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarErr(true)}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <span>{initial}</span>
            )}
          </div>
          <div className={styles.footerMeta}>
            <div className={styles.footerName}>{displayName}</div>
            <div className={styles.footerSub}>{subLabel}</div>
          </div>
        </button>
      </aside>

      {/* Mobile Top Header */}
      <header className={styles.mobileHeader}>
        <div className={styles.mobileBrand}>
          <Wordmark className={styles.wordmark} />
        </div>

        <button
          type="button"
          onClick={() => onSelectTab("profile")}
          className={styles.mobileProfileBtn}
          aria-label="Open Profile"
        >
          <span>{initial}</span>
        </button>
      </header>

      {/* Main Content */}
      <main className={styles.main} id="main-content" tabIndex={-1}>
        <div key={activeTab} className={styles.tabPage}>{children}</div>
      </main>

      {/* Mobile Bottom Nav */}
      <div className={styles.bottomNavHolder}>
        <BottomNav
          activeTab={activeTab}
          onSelectTab={onSelectTab}
          requestCount={requestCount}
          likesCount={likesCount}
          chatsCount={chatsCount}
        />
      </div>
    </div>
  );
}
