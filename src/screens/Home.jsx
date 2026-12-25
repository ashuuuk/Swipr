import PanelTour from "../components/navigation/PanelTour";
import VoiceCall from "./VoiceCall";
import useNotifications from "../services/useNotifications";
import { Chats } from "./Collaborations";
import useProjectChoices from "../services/useProjectChoices";
import Profile from "./Profile";
import Explore from "./Explore";
import ProjectFeed, { JoinedProjects } from "./ProjectFeed";
import { useMemo, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Calendar, Plus } from "lucide-react";
import AppShell from "../components/navigation/AppShell";
import { auth } from "../firebase/config";

import layoutStyles from "./Home.module.css";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function getFormattedDate() {
  return new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export default function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const voice = useRef(null);
  const decisions = useProjectChoices();
  const {pairs,threads} = useMemo(()=>{
    const pairs = decisions.requests.filter(r=>r.status==="accepted");
    const rooms = new Map();
    for (const pair of pairs) {
      if (!rooms.has(pair.projectId)) rooms.set(pair.projectId,{
        id:pair.projectId, title:pair.title, status:"accepted", pairs:[],
        myName:decisions.chatName || (pair.ownerId===auth.currentUser.uid ? pair.ownerName : pair.requesterName)
      });
      rooms.get(pair.projectId).pairs.push(pair);
    }
    return {pairs,threads:[...rooms.values()]};
  },[decisions.requests,decisions.chatName]);

  const pending = decisions.requests.filter(r=>r.status==="pending" && r.ownerId===auth.currentUser.uid);
  function openChat(threadId) {
    navigate("/home", {state:{tab:"chats",threadId:pairs.find(p=>p.id===threadId)?.projectId ?? threadId},replace:true});
    window.scrollTo(0,0);
  }
  const profile = decisions.profile;
  const activeTab = location.pathname === "/profile" ? "profile" : location.state?.tab || "home";
  const selected = location.state?.threadId;
  const chatId = activeTab==="chats" ? pairs.find(p=>p.id===selected)?.projectId ?? selected : null;
  const fullChat = threads.some(t=>t.id===chatId);
  const {unread,groups} = useNotifications(threads,decisions.readThrough,chatId);
  const viewingProfile = activeTab === "profile";
  const user = auth.currentUser;
  const fullName = profile?.fullName || user?.displayName || "Builder";
  const firstName = fullName.split(/\s+/)[0] || "Builder";
  const avatarUrl = profile?.photoPreview?.startsWith("blob:") ? profile.photoPreview : "";
  const handleTabSelect = (tab) => {
    if (tab === activeTab) return;
    navigate(tab === "profile" ? "/profile" : "/home", {
      state: { tab },
      replace: !viewingProfile && tab !== "profile",
    });
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  return (
    <>
    {location.state?.tour && <PanelTour onFinish={()=>navigate("/home",{replace:true,state:{tab:"home"}})}/>}
    <VoiceCall ref={voice} threads={pairs}/>
    <AppShell
      activeTab={activeTab}
      onSelectTab={handleTabSelect}
      likesCount={Object.values(decisions.choices).filter(value => value === "Liked").length}
      chatsCount={threads.reduce((sum,t)=>sum+(unread[t.id] || 0),0)}
      requestCount={pending.length}
      fullChat={fullChat}
      profile={profile}
      avatarUrl={avatarUrl}
    >
      {viewingProfile ? <Profile profile={profile} /> : <div className={layoutStyles.dashboard}>
      {decisions.failed && <p role="alert">Couldn’t sync requests. Check your Firebase permissions.</p>}
      <div hidden={fullChat || activeTab === "explore" || activeTab === "likes"}><div className={layoutStyles.topGreeting}>
        <div>
          <h1 style={styles.greetingHeading}>
            {activeTab === "home" ? <>{getGreeting()}, <em>{firstName}</em></> : { explore: "Explore projects", likes: "Likes", chats: "Chats" }[activeTab]}
          </h1>
          <p style={styles.greetingSub}>
            {activeTab === "home" && "Discover project ideas and connect with collaborators."}
            {activeTab === "explore" && "Browse open projects by stack, role, or topic."}
            {activeTab === "likes" && "Projects you expressed interest in collaborating on."}
            {activeTab === "chats" && "One shared chat for each project team."}
          </p>
        </div>

        <div style={styles.headerActions}>
          {activeTab === "home" && (
            <button type="button" onClick={() => navigate("/projects/new")} style={styles.createProjectButton}>
              <Plus size={17} aria-hidden="true" />
              <span className={layoutStyles.createProjectLabel}>Create project</span>
            </button>
          )}
          <div className={layoutStyles.dateChip}>
            <Calendar size={14} color="var(--text-secondary)" />
            <span>{getFormattedDate()}</span>
          </div>
        </div>
      </div>

      </div>
      {/* HOME TAB */}
      {activeTab === "home" && (
        <>
          <div className={layoutStyles.homeGrid}>
            <section>
              <div style={styles.sectionHeader}>
                <h2 style={styles.sectionTitle}>My Projects</h2>
              </div>


              <ProjectFeed requests={decisions.requests} openChat={openChat} onCreate={() => navigate("/projects/new")} onExplore={() => handleTabSelect("explore")} />
            </section>

            <aside className={layoutStyles.sideColumn}>
              <div style={styles.softCard}>
                <div style={styles.sectionHeader}>
                  <h2 style={styles.sectionTitle}>Collaborations</h2>
                  <button
                    type="button"
                    onClick={() => handleTabSelect("chats")}
                    style={styles.textLink}
                  >
                    All chats
                  </button>
                </div>

                <JoinedProjects requests={decisions.requests} projects={decisions.joined} openChat={openChat}/>
              </div>
            </aside>
          </div>
        </>
      )}

      {/* EXPLORE TAB */}
      {(activeTab === "explore" || activeTab === "likes") && (
        <Explore key={activeTab} openChat={openChat} {...decisions} likes={activeTab === "likes"} onExplore={() => handleTabSelect("explore")} />
      )}
      {activeTab === "chats" && (
        <Chats groups={groups} groupCall={room=>voice.current.group(room)} readThrough={decisions.readThrough} call={thread=>voice.current.start(thread)} unread={unread} threads={threads} selected={chatId} openChat={openChat}/>
      )}


      </div>}
    </AppShell>
    </>
  );
}

const styles = {
  headerActions: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 12,
    flexShrink: 0,
  },
  createProjectButton: {
    minHeight: 42,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: "0 16px",
    border: "none",
    borderRadius: 30,
    background: "var(--primary)",
    color: "var(--on-primary)",
    fontSize: 14,
    fontWeight: 700,
    whiteSpace: "nowrap",
    cursor: "pointer",
  },
  greetingHeading: {
    fontFamily: "Avenir Next, Avenir, sans-serif",
    margin: "0 0 4px",
    fontSize: "clamp(30px, 3.5vw, 48px)",
    fontWeight: 700,
    letterSpacing: "-0.03em",
    color: "var(--text)",
  },
  greetingSub: {
    margin: 0,
    fontSize: 14,
    color: "var(--text-secondary)",
  },
  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    margin: 0,
    fontSize: 16,
    fontWeight: 700,
    color: "var(--text)",
  },
  filterBar: {
    display: "flex",
    gap: 8,
    overflowX: "auto",
    paddingBottom: 6,
    marginBottom: 12,
  },
  filterPill: {
    flexShrink: 0,
    padding: "6px 13px",
    borderRadius: 999,
    border: "1px solid var(--border)",
    background: "var(--surface-raised)",
    color: "var(--text-secondary)",
    fontSize: 12.5,
    fontWeight: 500,
    cursor: "pointer",
  },
  filterPillActive: {
    background: "var(--primary)",
    borderColor: "var(--primary)",
    color: "var(--on-primary)",
    fontWeight: 600,
  },
  projectCard: {
    background: "var(--surface-raised)",
    border: "1px solid var(--border)",
    borderRadius: 16,
    padding: 18,
  },
  cardTopRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  stageBadge: {
    fontSize: 11.5,
    fontWeight: 600,
    color: "var(--text)",
    background: "var(--primary-soft)",
    border: "1px solid var(--border)",
    padding: "4px 10px",
    borderRadius: 999,
  },
  bookmarkBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    border: "1px solid var(--border)",
    background: "var(--surface-muted)",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
  },
  creatorMeta: {
    fontSize: 12.5,
    fontWeight: 500,
    color: "var(--text-secondary)",
    marginBottom: 4,
  },
  projectTitle: {
    margin: "0 0 8px",
    fontSize: 21,
    fontWeight: 700,
    color: "var(--text)",
  },
  projectSummary: {
    margin: "0 0 16px",
    fontSize: 14,
    lineHeight: 1.6,
    color: "var(--text-secondary)",
  },
  rolesSection: {
    marginBottom: 12,
  },
  metaLabel: {
    fontSize: 10.5,
    fontWeight: 700,
    letterSpacing: "0.08em",
    color: "var(--text-secondary)",
    marginBottom: 6,
  },
  pillRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 6,
  },
  rolePill: {
    padding: "5px 10px",
    borderRadius: 8,
    background: "var(--primary-soft)",
    border: "1px solid var(--border)",
    color: "var(--text)",
    fontSize: 12,
    fontWeight: 600,
  },
  tagPill: {
    padding: "5px 10px",
    borderRadius: 8,
    background: "var(--surface-muted)",
    border: "1px solid var(--border)",
    color: "var(--text-secondary)",
    fontSize: 12,
  },
  cardActions: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    marginTop: 18,
    paddingTop: 14,
    borderTop: "1px solid #E4F0F2",
  },
  passBtn: {
    height: 44,
    padding: "0 16px",
    borderRadius: 12,
    border: "1px solid var(--border)",
    background: "var(--surface-muted)",
    color: "var(--text-secondary)",
    fontSize: 13.5,
    fontWeight: 600,
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    cursor: "pointer",
  },
  connectBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    border: "none",
    background: "var(--primary)",
    color: "var(--on-primary)",
    fontSize: 14,
    fontWeight: 700,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    cursor: "pointer",
  },
  softCard: {
    background: "var(--panel-glass)",
    backdropFilter: "var(--panel-blur)",
    WebkitBackdropFilter: "var(--panel-blur)",
    border: "1px solid var(--border)",
    borderRadius: 16,
    padding: 16,
  },
  textLink: {
    background: "transparent",
    border: "none",
    color: "var(--text)",
    fontSize: 12.5,
    fontWeight: 700,
    cursor: "pointer",
    padding: 0,
  },
  miniList: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },
  miniItem: {
    width: "100%",
    padding: "11px 12px",
    borderRadius: 12,
    border: "1px solid #CFE5E8",
    background: "var(--surface-raised)",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    textAlign: "left",
    cursor: "pointer",
  },
  miniTitle: {
    fontSize: 13.5,
    fontWeight: 700,
    color: "var(--text)",
  },
  miniSub: {
    fontSize: 12,
    color: "var(--text-secondary)",
    marginTop: 2,
  },
  softHint: {
    margin: 0,
    fontSize: 13,
    lineHeight: 1.5,
    color: "var(--text-secondary)",
  },
  emptyCard: {
    background: "var(--surface-raised)",
    border: "1px solid var(--border)",
    borderRadius: 16,
    padding: "36px 22px",
    textAlign: "center",
  },
  emptyTitle: {
    margin: "0 0 8px",
    fontSize: 18,
    fontWeight: 700,
    color: "var(--text)",
  },
  emptyCopy: {
    margin: "0 0 18px",
    fontSize: 14,
    lineHeight: 1.6,
    color: "var(--text-secondary)",
  },
  secondaryBtn: {
    height: 42,
    padding: "0 18px",
    borderRadius: 11,
    border: "1px solid var(--border)",
    background: "var(--primary-soft)",
    color: "var(--text)",
    fontSize: 13.5,
    fontWeight: 700,
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    cursor: "pointer",
  },
  searchWrap: {
    position: "relative",
    marginBottom: 14,
  },
  searchIcon: {
    position: "absolute",
    left: 14,
    top: "50%",
    transform: "translateY(-50%)",
    pointerEvents: "none",
  },
  searchInput: {
    width: "100%",
    height: 46,
    borderRadius: 12,
    border: "1px solid var(--border)",
    background: "var(--surface-raised)",
    color: "var(--text)",
    padding: "0 14px 0 40px",
    fontSize: 14,
    outline: "none",
    boxSizing: "border-box",
  },
  listStack: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  listCard: {
    background: "var(--surface-raised)",
    border: "1px solid var(--border)",
    borderRadius: 16,
    padding: 16,
  },
  listTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 8,
  },
  listTitle: {
    fontSize: 16,
    fontWeight: 700,
    color: "var(--text)",
  },
  listMeta: {
    fontSize: 12,
    color: "var(--text-secondary)",
    marginTop: 2,
  },
  listSummary: {
    margin: "0 0 12px",
    fontSize: 13.5,
    lineHeight: 1.55,
    color: "var(--text-secondary)",
  },
  listBottom: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    flexWrap: "wrap",
  },
  smallActionBtn: {
    height: 34,
    padding: "0 14px",
    borderRadius: 10,
    border: "none",
    background: "var(--primary)",
    color: "var(--on-primary)",
    fontSize: 12.5,
    fontWeight: 700,
    display: "inline-flex",
    alignItems: "center",
    gap: 5,
    cursor: "pointer",
  },
  smallActionDone: {
    background: "var(--primary-soft)",
    color: "var(--text)",
    border: "1px solid #4F7C82",
  },
  chatShell: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  chatTabs: {
    display: "flex",
    gap: 8,
    overflowX: "auto",
    paddingBottom: 4,
  },
  chatThreadTab: {
    flexShrink: 0,
    padding: "7px 14px",
    borderRadius: 10,
    border: "1px solid var(--border)",
    background: "var(--surface-raised)",
    color: "var(--text-secondary)",
    fontSize: 12.5,
    fontWeight: 600,
    cursor: "pointer",
  },
  chatThreadTabActive: {
    background: "var(--primary)",
    borderColor: "var(--primary)",
    color: "var(--on-primary)",
  },
  chatBox: {
    background: "var(--surface-raised)",
    border: "1px solid var(--border)",
    borderRadius: 16,
    padding: 16,
    display: "flex",
    flexDirection: "column",
    minHeight: 360,
  },
  chatHeader: {
    paddingBottom: 12,
    borderBottom: "1px solid #E4F0F2",
    marginBottom: 14,
  },
  messagesList: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 10,
    marginBottom: 14,
  },
  theirMsgWrap: {
    alignSelf: "flex-start",
    maxWidth: "82%",
  },
  theirMsg: {
    background: "var(--surface-muted)",
    border: "1px solid var(--border)",
    color: "var(--text)",
    padding: "10px 12px",
    borderRadius: "12px 12px 12px 4px",
    fontSize: 13.5,
    lineHeight: 1.45,
  },
  myMsgWrap: {
    alignSelf: "flex-end",
    maxWidth: "82%",
    textAlign: "right",
  },
  myMsg: {
    background: "var(--primary)",
    color: "var(--on-primary)",
    padding: "10px 12px",
    borderRadius: "12px 12px 4px 12px",
    fontSize: 13.5,
    lineHeight: 1.45,
  },
  msgTime: {
    fontSize: 10.5,
    color: "var(--text-secondary)",
    marginTop: 4,
  },
  chatForm: {
    display: "flex",
    gap: 8,
    marginTop: "auto",
  },
  chatInput: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    border: "1px solid var(--border)",
    background: "var(--surface-muted)",
    color: "var(--text)",
    padding: "0 14px",
    fontSize: 13.5,
    outline: "none",
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    border: "none",
    background: "var(--primary)",
    color: "var(--on-primary)",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    flexShrink: 0,
  },
};
