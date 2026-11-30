// Menu latéral de la boutique
import { Globe, Heart, X } from "lucide-react";
import { C } from "../config/theme";

/* ════════════════════════════════════════════
   📜 MENU LATÉRAL
════════════════════════════════════════════ */
function SideMenu({ open, onClose, t, lang, setLang, dark, setPage, setCat, cats, favs=[] }) {
  const text = dark ? C.dText : C.ink;
  const bord = dark ? C.dBorder : C.border;
  return (<>
    <div onClick={onClose}
      style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.4)", zIndex:60,
        opacity:open?1:0, pointerEvents:open?"auto":"none", transition:"opacity .3s" }}/>
    <div style={{ position:"fixed", top:0, left:0, height:"100%",
      width:"min(320px,82vw)", background: dark?C.dCard:"#fff", zIndex:61,
      transform: open?"translateX(0)":"translateX(-105%)",
      transition:"transform .35s cubic-bezier(.2,.8,.2,1)",
      display:"flex", flexDirection:"column", overflowY:"auto" }}>
      <div style={{ padding:"18px 20px", borderBottom:`1px solid ${bord}`,
        display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <span style={{ fontFamily:"Georgia,serif", fontSize:13, fontWeight:700,
          color: dark?C.dMute:C.mute, letterSpacing:1 }}>MENU</span>
        <button onClick={onClose}
          style={{ border:"none", background:"none", cursor:"pointer", color:text }}>
          <X size={20}/>
        </button>
      </div>
      <div style={{ flex:1, padding:"20px 24px" }}>
        {[{ label:t.home, page:"home" },{ label:t.catalogue, page:"catalogue" }].map((item,i) => (
          <button key={i} onClick={() => { setPage(item.page); onClose(); }}
            style={{ display:"block", width:"100%", textAlign:"left",
              padding:"9px 0", border:"none", background:"none", cursor:"pointer",
              fontFamily:"Georgia,serif", fontSize:17, color:text }}>
            {item.label}
          </button>
        ))}
        {/* Nouveautés */}
        <button onClick={() => { setPage("new"); onClose(); }}
          style={{ display:"flex", alignItems:"center", gap:8, width:"100%",
            textAlign:"left", padding:"9px 0", border:"none",
            background:"none", cursor:"pointer",
            fontFamily:"Georgia,serif", fontSize:17, color:text }}>
          <span style={{ fontSize:16 }}>🆕</span> {t.newArrivals}
        </button>
        {/* Favoris */}
        <button onClick={() => { setPage("favs"); onClose(); }}
          style={{ display:"flex", alignItems:"center", gap:8, width:"100%",
            textAlign:"left", padding:"9px 0", border:"none",
            background:"none", cursor:"pointer",
            fontFamily:"Georgia,serif", fontSize:17, color:text }}>
          <Heart size={16} color={C.gold} fill={C.gold}/> {t.myFavorites}
          {favs && favs.length>0 && (
            <span style={{ background:C.gold, color:C.ink, fontSize:10,
              fontWeight:800, padding:"2px 7px", borderRadius:999 }}>
              {favs.length}
            </span>
          )}
        </button>
        {/* Séparateur */}
        <div style={{ height:1, background:dark?C.dBorder:C.border, margin:"8px 0 12px" }}/>
        <div style={{ marginTop:16, marginBottom:8 }}>
          <span style={{ fontSize:10, fontWeight:700, color: dark?C.dMute:C.mute,
            letterSpacing:2, textTransform:"uppercase" }}>{t.collections}</span>
        </div>
        {cats.map(c => {
          const label = lang==="fr" ? c.label : c.labelEn;
          return (
            <button key={c.id} onClick={() => { setPage("catalogue"); setCat(c.id); onClose(); }}
              style={{ display:"block", width:"100%", textAlign:"left",
                padding:"8px 0", border:"none", background:"none", cursor:"pointer",
                fontFamily:"Georgia,serif", fontSize:16, color:text }}>
              {label}
              {c.soon && <span style={{ fontSize:10, color: dark?C.dMute:C.mute,
                marginLeft:6 }}>· {t.soonLabel}</span>}
            </button>
          );
        })}
        <div style={{ marginTop:16 }}>
          <button onClick={() => { setPage("about"); onClose(); }}
            style={{ display:"block", width:"100%", textAlign:"left",
              padding:"9px 0", border:"none", background:"none", cursor:"pointer",
              fontFamily:"Georgia,serif", fontSize:17, color:text }}>
            {t.about}
          </button>
        </div>
      </div>
      <div style={{ padding:"16px 24px", borderTop:`1px solid ${bord}` }}>
        <button onClick={() => setLang(l=>l==="fr"?"en":"fr")}
          style={{ display:"flex", alignItems:"center", gap:8, background:"none",
            border:`1px solid ${bord}`, borderRadius:8, padding:"8px 12px",
            cursor:"pointer", color:text, fontSize:13, fontWeight:600 }}>
          <Globe size={14}/> {lang==="fr"?"Passer en anglais":"Switch to French"}
        </button>
      </div>
    </div>
  </>);
}

export { SideMenu };
