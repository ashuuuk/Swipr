import { useId } from "react";
import artwork from "../../assets/images/logoText.png";

// Coordinates follow the original artwork scaled to 500 units wide.
export default function Wordmark({ className, start = 55, end = 452, decorative = false }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={className} viewBox={`${start} 84 ${end - start} 112`}
      style={{ display: "block", color: "var(--text)" }}
      role={decorative ? undefined : "img"} aria-hidden={decorative}
      aria-label={decorative ? undefined : "Swipr"}>
      <defs>
        <filter id={id + "alpha"} colorInterpolationFilters="sRGB">
          <feColorMatrix values="0 0 0 0 1
                                 0 0 0 0 1
                                 0 0 0 0 1
                                 0 1.35 0 0 -0.09"/>
        </filter>
        <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="500" height="258">
          <image href={artwork} width="500" height="258" filter={`url(#${id}alpha)`}/>
        </mask>
      </defs>
      <g mask={`url(#${id})`}>
        <path fill="currentColor" d="M104 84H452V196H90V155H104Z"/>
        <path fill="#00bfa5" d="M54 84H104V155H90V196H54Z"/>
      </g>
    </svg>
  );
}
