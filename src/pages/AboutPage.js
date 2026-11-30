// Page À propos
import { MessageCircle, Smartphone } from "lucide-react";
import { C } from "../config/theme";
import { DEFAULT_CFG } from "../config/defaults";
import { LogoDD } from "../components/common";

/* ════════════════════════════════════════════
   📄 PAGE À PROPOS
════════════════════════════════════════════ */
function AboutPage({ dark, cfg }) {
  const text = dark ? C.dText : C.ink;
  const bord = dark ? C.dBorder : C.border;
  const whatsapp = cfg?.whatsapp || DEFAULT_CFG.whatsapp;
  const aboutTitle = cfg?.aboutTitle || "Dada's Drop";
  const aboutSub   = cfg?.aboutSub   || "Collection Premium · Ouagadougou, Burkina Faso";
  const aboutStory = cfg?.aboutStory || "Dada's Drop est née d'une passion pour l'élégance accessible. Nous sélectionnons avec soin des sacs et accessoires de qualité premium, importés pour vous et livrés directement à Ouagadougou.";
  return (
    <div style={{ maxWidth:680, margin:"0 auto", padding:"40px 20px" }}>
      <div style={{ textAlign:"center", marginBottom:32 }}>
        <LogoDD size={64}/>
        <h1 style={{ fontFamily:"Georgia,serif", fontSize:28, color:text, margin:"16px 0 8px" }}>
          {aboutTitle}
        </h1>
        <p style={{ fontSize:14, color: dark?C.dMute:C.mute, lineHeight:1.7 }}>
          {aboutSub}
        </p>
      </div>
      <div style={{ background: dark?C.dCard:"#fff", border:`1px solid ${bord}`,
        borderRadius:16, padding:"24px 28px", marginBottom:16 }}>
        <h2 style={{ fontFamily:"Georgia,serif", fontSize:18, color:text, margin:"0 0 12px" }}>
          Notre histoire
        </h2>
        <p style={{ fontSize:14, color: dark?C.dMute:C.mute, lineHeight:1.8 }}>
          {aboutStory}
        </p>
      </div>
      <div style={{ background: dark?C.dCard:"#fff", border:`1px solid ${bord}`,
        borderRadius:16, padding:"24px 28px" }}>
        <h2 style={{ fontFamily:"Georgia,serif", fontSize:18, color:text, margin:"0 0 12px" }}>
          Nous contacter
        </h2>
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer"
            style={{ display:"flex", alignItems:"center", gap:10,
              color:"#25D366", textDecoration:"none", fontWeight:600, fontSize:14 }}>
            <MessageCircle size={18}/> WhatsApp — +{whatsapp}
          </a>
          {[
            ["Orange Money", cfg?.orangeMoney||DEFAULT_CFG.orangeMoney],
            ["Moov Money",   cfg?.moovMoney||DEFAULT_CFG.moovMoney],
            ["Wave",         cfg?.wave||DEFAULT_CFG.wave],
          ].map(([label,val]) => (
            <div key={label}
              style={{ display:"flex", alignItems:"center", gap:10,
                color: dark?C.dMute:C.mute, fontSize:14 }}>
              <Smartphone size={18}/> {label} — {val}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export { AboutPage };
