import "./themeMotion.css";

// Deterministic spacing keeps the animation stable when navigation re-renders.
export default function ThemeMotion() {
  return <div aria-hidden="true" className="themeMotion">
    {Array.from({length:16},(_,i)=><i key={i} style={{
      left:(3+i*41%94)+"%",top:(4+i*29%91)+"%",
      animationDelay:-(i*1.73)+"s",
      animationDuration:"calc(var(--period) * "+(.8+(i%5)*.1)+")",
      "--size":(4+i%5*2)+"px",
      "--tilt":(i*71%150-75)+"deg"
    }}/>)}
  </div>;
}
