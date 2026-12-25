import { useLayoutEffect, useRef, useState } from "react";
import { NAV_TABS } from "./navConfig";
import s from "./PanelTour.module.css";

const tips={
  home:"Create a project, review requests in My Projects, or open a team you’ve joined under Collaborations.",
  explore:"Swipe right or tap the heart to request a spot. Tap the star to save a project for later.",
  likes:"Open a liked project to check your request. Once you’re accepted, you can jump into the group chat.",
  chats:"Search by project name, message your team, or start a voice call. Type @ to mention a teammate.",
  profile:"Edit your profile and interests. Use the gear below Edit to change themes or replay this tour."
};

export default function PanelTour({onFinish}) {
  const [step,setStep]=useState(0);
  const dialog=useRef(null);
  const ring=useRef(null);
  const card=useRef(null);
  const tab=NAV_TABS[step];
  useLayoutEffect(()=>{
    const root=dialog.current;
    root.showModal();
    return ()=>root.close();
  },[]);
  useLayoutEffect(()=>{
    const targets=[...document.querySelectorAll('[data-tour-tab="'+tab.id+'"]')];
    const box=card.current;
    function position(){
      const target=targets.find(node=>node.getClientRects().length);
      if (!target) return;
      const rect=target.getBoundingClientRect();
      const mobile=window.innerWidth<860;
      const pad=mobile?2:4;
      Object.assign(ring.current.style,{
        left:rect.left-pad+"px",top:rect.top-pad+"px",
        width:rect.width+2*pad+"px",height:rect.height+2*pad+"px"
      });
      const left=mobile?(window.innerWidth-box.offsetWidth)/2:rect.right+30;
      const top=mobile?rect.top-box.offsetHeight-26:rect.top+(rect.height-box.offsetHeight)/2;
      box.style.left=left+"px";
      const cardTop=Math.max(10,Math.min(top,window.innerHeight-box.offsetHeight-10));
      box.style.top=cardTop+"px";
      box.style.setProperty("--pointer",mobile?rect.left+rect.width/2-left+"px":rect.top+rect.height/2-cardTop+"px");
    }
    targets.find(node=>node.getClientRects().length)?.scrollIntoView({block:"nearest",behavior:"instant"});
    position();
    const observer=new ResizeObserver(position);
    for (const node of [...targets,box]) observer.observe(node);
    window.addEventListener("resize",position);
    window.addEventListener("scroll",position,true);
    return ()=>{
      observer.disconnect();
      window.removeEventListener("resize",position);
      window.removeEventListener("scroll",position,true);
    };
  },[tab]);
  return <dialog ref={dialog} className={s.tour} aria-labelledby="tour-title"
    onCancel={e=>{e.preventDefault();onFinish();}}>
    <div ref={ring} className={s.ring}/>
    <section ref={card} className={s.card}>
      <div className={s.row}>
        <small>Swipr tour · {step+1} of {NAV_TABS.length}</small>
        <button onClick={onFinish}>Skip tour</button>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <h2 id="tour-title"><tab.Icon active/>{tab.label}</h2>
        <p>{tips[tab.id]}</p>
      </div>
      <div className={s.row}>
        <button disabled={!step} onClick={()=>setStep(step-1)}>Back</button>
        <button className={s.next} autoFocus onClick={()=>step===NAV_TABS.length-1?onFinish():setStep(step+1)}>
          {step===NAV_TABS.length-1?"Done":"Next"}
        </button>
      </div>
    </section>
  </dialog>;
}
