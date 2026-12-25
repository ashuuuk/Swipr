import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { sessionRoute } from "../services/session";
import AnimatedLogo from "../components/logo/AnimatedLogo";

export default function Splash() {
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const destination = sessionRoute();
    const timer = setTimeout(async () => {
      const route = await destination;
      if (active) navigate(route, { replace: true });
    }, 4200);
    return () => { active = false; clearTimeout(timer); };
  }, [navigate]);

  return (
    <div
      style={{
        width: "100%",
        minHeight: "100dvh",
        height: "auto",
        background: "#faf6ef",
        "--text": "#161310",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <AnimatedLogo />
    </div>
  );
}