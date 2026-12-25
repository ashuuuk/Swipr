import {PROJECT_TYPES} from "../data/projectTypes";
import { useEffect, useState } from "react";
import { ArrowLeft, Plus, X } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { auth } from "../firebase/config";
import { createProject } from "../services/projectService";

const EMPTY_FORM = {
  title: "",
  summary: "",
  capacity: "",
  description: "",
  stage: "Idea",
  projectType: "",
  tags: [],
  rolesNeeded: [],
};

export default function CreateProject() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [tagInput, setTagInput] = useState("");
  const [roleInput, setRoleInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [authChecked, setAuthChecked] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(Boolean(auth.currentUser));

  useEffect(() => auth.onAuthStateChanged((user) => {
    setIsSignedIn(Boolean(user));
    setAuthChecked(true);
  }), []);

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setError("");
  };

  const addListItem = (field, value, clear) => {
    const item = value.trim();
    if (!item) return;
    setForm((current) => current[field].includes(item)
      ? current
      : { ...current, [field]: [...current[field], item] });
    clear("");
  };

  const removeListItem = (field, item) => {
    setForm((current) => ({
      ...current,
      [field]: current[field].filter((entry) => entry !== item),
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (form.description.trim().length < 100) {
      setError("Add at least 100 characters of project details.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await createProject({
        title: form.title.trim(),
        summary: form.summary.trim(),
        capacity: Number(form.capacity),
        description: form.description.trim(),
        stage: form.stage,
        projectType: form.projectType,
        tags: form.tags,
        rolesNeeded: form.rolesNeeded,
        status: "open",
      });
      toast.success("Project posted.");
      navigate("/home");
    } catch (saveError) {
      console.error("Could not post project:", saveError);
      const message = saveError?.code === "permission-denied"
        ? "Project posting is blocked by the database permissions. Please contact support."
        : saveError?.code === "unavailable"
          ? "Project posting is temporarily unavailable. Check your connection and try again."
          : "We couldn’t post your project. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <button type="button" onClick={() => navigate("/home")} style={styles.backButton}>
          <ArrowLeft size={17} aria-hidden="true" />
          <span>Back to Home</span>
        </button>

        <header style={styles.header}>
          <p style={styles.eyebrow}>PROJECTS</p>
          <h1 style={styles.title}>Create a project</h1>
          <p style={styles.description}>Share what you’re working on and who you’d like to build it with.</p>
        </header>

        {!authChecked ? (
          <p role="status" style={styles.notice}>Checking your sign-in status…</p>
        ) : !isSignedIn ? (
          <div style={styles.notice}>
            <p style={{ margin: "0 0 14px" }}>Sign in to publish a project.</p>
            <button type="button" onClick={() => navigate("/login", { state: { from: "/projects/new" } })} style={styles.submit}>
              Sign in
            </button>
          </div>
        ) : <form onSubmit={handleSubmit} style={styles.form}>
          <label style={styles.label} htmlFor="project-title">Project name</label>
          <input
            id="project-title"
            name="title"
            value={form.title}
            onChange={updateField}
            maxLength={80}
            required
            placeholder="Give your project a clear name"
            style={styles.input}
          />

          <label style={styles.label} htmlFor="project-summary">What are you building?</label>
          <textarea
            id="project-summary"
            name="summary"
            value={form.summary}
            onChange={updateField}
            maxLength={800}
            minLength={20}
            required
            rows={5}
            placeholder="Describe the problem, your idea, and what progress you’ve made."
            style={styles.textarea}
          />
          <p style={styles.counter}>{form.summary.length}/800</p>

          <label style={styles.label} htmlFor="capacity">How many collaborators do you need?</label>
          <input id="capacity" name="capacity" type="number" inputMode="numeric" min="1" step="1" required
            value={form.capacity} onChange={updateField} placeholder="Exclude yourself" style={styles.input}/>
          <label style={styles.label} htmlFor="description">Detailed project description</label>
          <textarea id="description" name="description" value={form.description} onChange={updateField}
            required minLength={100} maxLength={6000} rows={8} style={{...styles.input,height:"auto",resize:"vertical"}}
            placeholder="What problem are you solving? Describe your progress, what each collaborator will do, the time commitment and your next milestone."/>
          <p style={styles.counter}>Shown under Read more · 100 minimum · {form.description.length}/6000</p>

          <label style={styles.label} htmlFor="project-type">What type of project are you working on?</label>
          <select
            id="project-type"
            name="projectType"
            value={form.projectType}
            onChange={updateField}
            required
            style={styles.input}
          >
            <option value="" disabled>Select a project type</option>
            {PROJECT_TYPES.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>

          <label style={styles.label} htmlFor="project-stage">Current stage</label>
          <select id="project-stage" name="stage" value={form.stage} onChange={updateField} style={styles.input}>
            { ["Idea", "Planning", "Prototype", "Building", "Launched"].map((stage) => (
              <option key={stage} value={stage}>{stage}</option>
            ))}
          </select>

          <FieldList
            id="project-tags"
            label="Skills or topics"
            hint="Add a tag and press Enter"
            value={tagInput}
            onChange={setTagInput}
            items={form.tags}
            onAdd={() => addListItem("tags", tagInput, setTagInput)}
            onRemove={(item) => removeListItem("tags", item)}
          />
          <FieldList
            id="project-roles"
            label="People you’re looking for"
            hint="For example, designer or frontend developer"
            value={roleInput}
            onChange={setRoleInput}
            items={form.rolesNeeded}
            onAdd={() => addListItem("rolesNeeded", roleInput, setRoleInput)}
            onRemove={(item) => removeListItem("rolesNeeded", item)}
          />

          <p>Signed-in users can see your name and project details. Leave out private or confidential information.</p>
          {error && <p role="alert" style={styles.error}>{error}</p>}
          <button type="submit" disabled={saving} style={{ ...styles.submit, opacity: saving ? 0.7 : 1 }}>
            {saving ? "Posting…" : "Post project"}
          </button>
        </form>}
      </div>
    </main>
  );
}

function FieldList({ id, label, hint, value, onChange, items, onAdd, onRemove }) {
  const handleKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      onAdd();
    }
  };

  return (
    <div>
      <label style={styles.label} htmlFor={id}>{label}</label>
      <div style={styles.addRow}>
        <input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={48}
          placeholder={hint}
          style={styles.input}
        />
        <button type="button" onClick={onAdd} aria-label={`Add ${label.toLowerCase()}`} style={styles.addButton}>
          <Plus size={18} aria-hidden="true" />
        </button>
      </div>
      {!!items.length && (
        <ul style={styles.chipList}>
          {items.map((item) => (
            <li key={item} style={styles.chip}>
              <span>{item}</span>
              <button type="button" onClick={() => onRemove(item)} aria-label={`Remove ${item}`} style={styles.removeButton}>
                <X size={13} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const styles = {
  page: { minHeight: "100dvh", background: "var(--background)", color: "var(--text)", padding: "28px 18px 56px", boxSizing: "border-box" },
  container: { width: "100%", maxWidth: 680, margin: "0 auto" },
  backButton: { display: "inline-flex", gap: 8, alignItems: "center", background: "transparent", border: 0, color: "var(--text-secondary)", fontSize: 14, padding: "8px 0", cursor: "pointer" },
  header: { margin: "32px 0 24px" },
  eyebrow: { margin: "0 0 8px", color: "var(--primary)", fontSize: 11, fontWeight: 700, letterSpacing: "0.12em" },
  title: { margin: 0, fontSize: "clamp(28px, 5vw, 38px)", letterSpacing: "-0.03em", color: "var(--text)" },
  description: { margin: "10px 0 0", maxWidth: 520, color: "var(--text-secondary)", lineHeight: 1.6 },
  form: { display: "grid", gap: 10, padding: "24px clamp(16px, 4vw, 30px)", border: "1px solid var(--border)", borderRadius: 14, background: "var(--surface-raised)" },
  notice: { padding: 22, border: "1px solid var(--border)", borderRadius: 12, background: "var(--surface-raised)", color: "var(--text-secondary)" },
  label: { marginTop: 10, color: "var(--text)", fontSize: 13, fontWeight: 700 },
  input: { width: "100%", minHeight: 46, boxSizing: "border-box", padding: "11px 13px", border: "1px solid var(--border)", borderRadius: 8, background: "var(--background)", color: "var(--text)", font: "inherit", outlineColor: "var(--primary)" },
  textarea: { width: "100%", boxSizing: "border-box", padding: "12px 13px", resize: "vertical", border: "1px solid var(--border)", borderRadius: 8, background: "var(--background)", color: "var(--text)", font: "inherit", lineHeight: 1.55, outlineColor: "var(--primary)" },
  counter: { justifySelf: "end", marginTop: -8, color: "var(--text-secondary)", fontSize: 12 },
  addRow: { display: "flex", gap: 8 },
  addButton: { width: 46, flex: "0 0 46px", border: "1px solid var(--border)", borderRadius: 8, background: "var(--surface-muted)", color: "var(--primary-hover)", cursor: "pointer" },
  chipList: { display: "flex", flexWrap: "wrap", gap: 8, margin: "10px 0 0", padding: 0, listStyle: "none" },
  chip: { display: "inline-flex", alignItems: "center", gap: 7, padding: "6px 8px 6px 11px", border: "1px solid var(--border)", borderRadius: 7, background: "var(--primary-soft)", color: "var(--text)", fontSize: 13 },
  removeButton: { display: "inline-flex", border: 0, padding: 2, background: "transparent", color: "var(--text-secondary)", cursor: "pointer" },
  error: { margin: "8px 0 0", color: "var(--danger)", fontSize: 13, lineHeight: 1.5 },
  submit: { minHeight: 48, marginTop: 14, border: 0, borderRadius: 8, background: "var(--primary)", color: "var(--on-primary)", fontSize: 15, fontWeight: 700, cursor: "pointer" },
};