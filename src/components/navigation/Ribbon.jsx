import { useId } from "react";
import styles from "./AppShell.module.css";

export default function Ribbon({className}) {
  const id = useId();
  const wave = id + "wave";
  const silk = id + "silk";
  return (
    <svg className={className} aria-hidden="true" viewBox="0 0 460 150" preserveAspectRatio="none">
      <defs>
        <linearGradient id={silk} x2="1" y2=".2">
          <stop stopColor="#ff6529"/><stop offset=".26" stopColor="#ffb645"/>
          <stop offset=".49" stopColor="#38e3df"/><stop offset=".78" stopColor="#2468ff"/>
          <stop offset="1" stopColor="#94bdff"/>
        </linearGradient>
        <path id={wave} className={styles.wave} d="M-30 135 C125 -96 241 222 495 28"/>
      </defs>
      <g stroke={"url(#"+silk+")"} fill="none">
        <use href={"#"+wave} strokeWidth="39" opacity=".48"/>
        <use href={"#"+wave} strokeWidth="14" transform="translate(0 -9)"/>
        <use href={"#"+wave} strokeWidth="4" transform="translate(0 15)"/>
        <use href={"#"+wave} strokeWidth="2" transform="translate(0 23)"/>
        <path className={styles.strand} d="M-30 149 C150 -30 225 196 490 18" strokeWidth="8" opacity=".76"/>
      </g>
      <use href={"#"+wave} transform="translate(0 -5)" fill="none" stroke="#fff" strokeWidth="2" opacity=".8"/>
    </svg>
  );
}
