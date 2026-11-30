// Page introuvable
import { ArrowLeft } from "lucide-react";
import { C } from "../config/theme";
import { primaryBtn } from "../config/styles";

/* ════════════════════════════════════════════
   🔒 PAGE 404
════════════════════════════════════════════ */
function Page404({ dark, setPage }) {
  const text = dark ? C.dText : C.ink;
  return (
    <div style={{ minHeight:"60vh", display:"flex", flexDirection:"column",
      alignItems:"center", justifyContent:"center", padding:32, textAlign:"center" }}>
      <div style={{ fontFamily:"Georgia,serif", fontSize:80, color:C.gold,
        lineHeight:1, marginBottom:16 }}>404</div>
      <h1 style={{ fontFamily:"Georgia,serif", fontSize:24, color:text,
        margin:"0 0 10px", fontWeight:400 }}>Page introuvable</h1>
      <p style={{ fontSize:15, color: dark?C.dMute:C.mute,
        margin:"0 0 28px", maxWidth:340 }}>
        Cette page n'existe pas ou a été déplacée.
      </p>
      <button onClick={() => setPage("home")} style={{ ...primaryBtn, gap:7 }}>
        <ArrowLeft size={15}/> Retour à l'accueil
      </button>
    </div>
  );
}

export { Page404 };
