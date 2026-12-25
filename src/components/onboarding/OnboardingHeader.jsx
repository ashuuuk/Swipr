import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";

export default function OnboardingHeader({
  step,
  totalSteps = 3,
  title,
  subtitle,
  onBack,
}) {
  const progress = Math.min(100, Math.max(0, (step / totalSteps) * 100));
  const paddedStep = String(step).padStart(2, "0");
  const paddedTotal = String(totalSteps).padStart(2, "0");

  return (
    <header style={{ marginBottom: 28 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 22,
        }}
      >
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            border: "1px solid var(--border)",
            background: "var(--surface-muted)",
            color: "var(--text)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          <ArrowLeft size={18} />
        </button>

      </div>

      <div
        style={{
          height: 4,
          width: "100%",
          borderRadius: 999,
          background: "var(--surface-muted)",
          overflow: "hidden",
          marginBottom: 20,
        }}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          style={{
            height: "100%",
            borderRadius: 999,
            background: "var(--primary)",
          }}
        />
      </div>

      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: "2px",
          color: "var(--primary)",
          marginBottom: 12,
        }}
      >
        PROFILE SETUP / {paddedStep} OF {paddedTotal}
      </div>

      <h1
        style={{
          fontSize: "clamp(28px, 5.5vw, 36px)",
          fontWeight: 700,
          letterSpacing: "-0.03em",
          lineHeight: 1.15,
          color: "var(--text)",
          margin: "0 0 10px",
        }}
      >
        {title}
      </h1>

      {subtitle && (
        <p
          style={{
            fontSize: 14.5,
            lineHeight: 1.65,
            color: "var(--text-secondary)",
            margin: 0,
            maxWidth: 460,
          }}
        >
          {subtitle}
        </p>
      )}
    </header>
  );
}
