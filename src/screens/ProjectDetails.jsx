import { Users } from "lucide-react";
import s from "./Explore.module.css";

export function TeamProgress({project,ownerView}) {
  const {capacity,filled} = project;
  if (!capacity) return null;
  const left = capacity - filled;
  return <div className={s.team}>
    <div><Users size={16} aria-hidden="true"/>{filled} of {capacity} {ownerView?"joined":"filled"}
      <strong>{left === 0 ? "Team full" : left + (left === 1 ? " spot left" : " spots left")}</strong>
    </div>
    <progress aria-label="Collaborator spots filled" value={filled} max={capacity}/>
  </div>;
}

export function ProjectDetails({project}) {
  return <>
    <TeamProgress project={project}/>
    {project.description && <details className={s.more}>
      <summary>Read more</summary>
      <p>{project.description}</p>
    </details>}
  </>;
}
