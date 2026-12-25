import AccountSecurity from "./AccountSecurity";
import { PolicyLinks } from "./Policies";
import { useNavigate } from "react-router-dom";
import { saveAppearance, remembersAppearance } from "../services/appearance";
import { useRef, useState } from "react";
import { LogOut, Settings, X, Check } from "lucide-react";
import RelaySettings from "./profile/RelaySettings";

const palettes={
  app:["light","dark","ember","pearl","blue-hour","matcha","merlot","sienna","graphite","wisteria","evergreen","riviera"],
  chat:["inherit","fuji","koi-pond","orbit","tea-garden","tokyo-rain","amalfi","frequency","daydream","aurora","sailing"]
};
const root=document.documentElement;
function Picker({kind}) {
  const app=kind==="app";
  const [selected,setSelected]=useState(()=>app ? root.dataset.swiprApp || root.dataset.theme || "light" : root.dataset.chatChoice || "inherit");
  function choose(id,tile) {
    const mode=["light","dark"].includes(id) ? id : getComputedStyle(tile).getPropertyValue("--sw-mode").trim();
    if (app) {
      root.setAttribute("data-theme",mode);
      if (id===mode) root.removeAttribute("data-swipr-app");
      else root.setAttribute("data-swipr-app",id);
    } else root.setAttribute("data-chat-choice",id);
    setSelected(id);
    saveAppearance();
  }
  return <div className="paletteGrid">
    {palettes[kind].map(id=>{
      const name=id==="inherit"?"Match app":id.replaceAll("-"," ").replace(/\b\w/g,c=>c.toUpperCase());
      const custom=!["inherit","light","dark"].includes(id);
      return <button key={id} type="button" aria-pressed={selected===id}
        onClick={e=>choose(id,e.currentTarget)}
        data-swipr-app={custom && app?id:undefined} data-swipr-chat={custom && !app?id:undefined}
        data-original={custom?undefined:id}>
        <span className="tileArt">{custom && <span className="sw-wallpaper"/>}</span>
        <span>{name}</span>
        {selected===id && <Check size={19} aria-hidden="true"/>}
      </button>;
    })}
  </div>;
}

export default function ProfileSettings({onLogout,loggingOut}) {
  const navigate=useNavigate();
  const dialog=useRef(null);
  const [kind,setKind]=useState("app");
  return <>
    <button className="settingsGear" aria-label="Settings" title="Settings" onClick={()=>dialog.current.showModal()}><Settings size={20}/></button>
    <dialog ref={dialog} className="settingsSheet" aria-label="Settings">
      <header><h2>Settings</h2><button aria-label="Close settings" onClick={()=>dialog.current.close()}><X size={20}/></button></header>
      <h3>Theme</h3>
      <label className="agreement"><input type="checkbox" defaultChecked={remembersAppearance()}
        onChange={e=>saveAppearance(e.target.checked)}/>Remember my themes on this device</label>
      <div className="paletteTabs">
        <button aria-pressed={kind==="app"} onClick={()=>setKind("app")}>App theme</button>
        <button aria-pressed={kind==="chat"} onClick={()=>setKind("chat")}>Chat theme</button>
      </div>
      <Picker key={kind} kind={kind}/>
      <button type="button" className="settingsTour" onClick={()=>{
        dialog.current.close();
        navigate("/home",{state:{tour:true}});
      }}>Replay navigation tour</button>
      <AccountSecurity/><RelaySettings/>
      <PolicyLinks/>
      <button type="button" className="settingsLogout" disabled={loggingOut} onClick={onLogout}>
        <LogOut size={17}/>{loggingOut?"Logging out…":"Log out"}
      </button>
    </dialog>
  </>;
}
