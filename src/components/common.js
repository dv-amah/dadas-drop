// Petits composants réutilisés partout : fenêtre, champ, logo, photos, étoiles, variantes
import { useState } from "react";
import { ChevronLeft, ChevronRight, ShoppingBag, X } from "lucide-react";
import { C } from "../config/theme";

/* ════════════════════════════════════════════
   🔧 COMPOSANTS UTILITAIRES
════════════════════════════════════════════ */
function Overlay({ children, onClose }) {
  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, zIndex:70,
      background:"rgba(0,0,0,.55)", display:"flex", alignItems:"center",
      justifyContent:"center", padding:14, animation:"ddFade .22s ease" }}>
      {children}
    </div>
  );
}

function Field({ label, children, dark, flex }) {
  return (
    <label style={{ display:"block", marginBottom:10, flex:flex?1:"none" }}>
      <span style={{ fontSize:12, fontWeight:600, color: dark ? C.dMute : C.mute,
        display:"block", marginBottom:4 }}>{label}</span>
      {children}
    </label>
  );
}

function LogoDD({ size=44 }) {
  return (
    <div style={{ width:size, height:size, borderRadius:size*0.22,
      background:C.cream, border:`1.5px solid ${C.gold}`,
      display:"flex", alignItems:"center", justifyContent:"center",
      flexShrink:0, boxShadow:`0 2px 8px rgba(201,168,76,.2)` }}>
      <span style={{ fontFamily:"Georgia,serif", fontSize:size*0.38,
        fontWeight:700, color:C.ink, lineHeight:1 }}>D</span>
      <span style={{ fontFamily:"Georgia,serif", fontSize:size*0.38,
        fontWeight:700, color:C.gold, lineHeight:1 }}>D</span>
    </div>
  );
}

function Thumb({ p, idx=0, imgs }) {
  const src = (imgs || p?.imgs)?.[idx];
  if (src) return (
    <img src={src} alt={p.name}
      style={{ width:"100%", height:"100%", objectFit:"cover" }}
      onError={e => e.target.style.display="none"} />
  );
  return (
    <div style={{ width:"100%", height:"100%",
      background:`linear-gradient(135deg,${p?.accent?.[0]||"#ccc"},${p?.accent?.[1]||"#999"})`,
      display:"flex", alignItems:"center", justifyContent:"center" }}>
      <ShoppingBag size={40} color="rgba(255,255,255,.7)" strokeWidth={1.2}/>
    </div>
  );
}

function Carousel({ p, imgs }) {
  const [idx, setIdx] = useState(0);
  const source = (imgs && imgs.length) ? imgs : (p.imgs||[]);
  const list = source.filter(u => u && u.trim() !== "");
  const total = Math.max(list.length, 1);
  const cur = Math.min(idx, total-1);
  return (
    <div style={{ position:"relative", aspectRatio:"4/3", borderRadius:12,
      overflow:"hidden", background:C.creamD }}>
      {list[cur]
        ? <img src={list[cur]} alt={p.name}
            style={{ width:"100%", height:"100%", objectFit:"cover" }}
            onError={e => e.target.style.display="none"} />
        : <Thumb p={p} idx={0}/>}
      {total > 1 && (<>
        <button onClick={() => setIdx(i => (i-1+total)%total)}
          style={{ position:"absolute", top:"50%", left:8,
            transform:"translateY(-50%)", width:28, height:28,
            borderRadius:999, border:"none", background:"rgba(255,255,255,.9)",
            cursor:"pointer", display:"grid", placeItems:"center" }}>
          <ChevronLeft size={16}/>
        </button>
        <button onClick={() => setIdx(i => (i+1)%total)}
          style={{ position:"absolute", top:"50%", right:8,
            transform:"translateY(-50%)", width:28, height:28,
            borderRadius:999, border:"none", background:"rgba(255,255,255,.9)",
            cursor:"pointer", display:"grid", placeItems:"center" }}>
          <ChevronRight size={16}/>
        </button>
        <div style={{ position:"absolute", bottom:8, left:"50%",
          transform:"translateX(-50%)", display:"flex", gap:4 }}>
          {Array.from({length:total}).map((_,i) => (
            <div key={i} onClick={() => setIdx(i)}
              style={{ width:i===cur?14:5, height:5, borderRadius:99,
                background:i===cur?C.gold:"rgba(255,255,255,.5)",
                cursor:"pointer", transition:"all .2s" }}/>
          ))}
        </div>
      </>)}
    </div>
  );
}


/* ════════════════════════════════════════════
   ⭐ COMPOSANT ÉTOILES
════════════════════════════════════════════ */
function StarRating({ rating=0, count=0, size=12, interactive=false, onRate }) {
  const [hovered, setHovered] = useState(0);
  const display = hovered || rating;
  return (
    <div style={{ display:"inline-flex", alignItems:"center", gap:3 }}>
      <div style={{ display:"flex", gap:1 }}>
        {[1,2,3,4,5].map(i => (
          <span key={i}
            onClick={() => interactive && onRate && onRate(i)}
            onMouseEnter={() => interactive && setHovered(i)}
            onMouseLeave={() => interactive && setHovered(0)}
            style={{ cursor:interactive?"pointer":"default",
              fontSize:size, lineHeight:1,
              color: i<=display ? "#F5A623" : "#DDD",
              transition:"color .15s" }}>
            ★
          </span>
        ))}
      </div>
      {count>0 && (
        <span style={{ fontSize:size-1, color:"#8A7A6A", marginLeft:2 }}>
          {rating.toFixed(1)} ({count})
        </span>
      )}
    </div>
  );
}
/* ════════════════════════════════════════════
   🎨 SÉLECTEUR DE VARIANTES
════════════════════════════════════════════ */
function VariantPicker({ p, selected, onSelect, t, dark }) {
  if (!p.variants || p.variants.length === 0) return null;
  const isColor = p.variants[0]?.type === "color";
  const isSize  = p.variants[0]?.type === "size";
  const text = dark ? C.dText : C.ink;
  const bord = dark ? C.dBorder : C.border;

  return (
    <div style={{ marginBottom:14 }}>
      <div style={{ fontSize:12.5, fontWeight:600, color: dark ? C.dMute : C.mute,
        marginBottom:8 }}>
        {isColor ? t.chooseColor : isSize ? t.chooseSize : t.chooseVariant}
        {selected && <span style={{ color:C.gold, marginLeft:6 }}>→ {selected.label}</span>}
      </div>
      <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
        {p.variants.map((v, i) => {
          const active = selected?.label === v.label;
          const oos    = v.stock === 0;
          if (isColor) return (
            <button key={i} onClick={() => !oos && onSelect(v)}
              title={v.label}
              style={{ width:32, height:32, borderRadius:999,
                background:v.hex, border:`3px solid ${active ? C.gold : "transparent"}`,
                outline: active ? `2px solid ${C.gold}` : "none",
                cursor: oos ? "not-allowed" : "pointer",
                opacity: oos ? .4 : 1,
                position:"relative", flexShrink:0 }}>
              {oos && <div style={{ position:"absolute", inset:0, borderRadius:999,
                background:"rgba(0,0,0,.4)", display:"grid", placeItems:"center" }}>
                <X size={12} color="#fff"/>
              </div>}
            </button>
          );
          return (
            <button key={i} onClick={() => !oos && onSelect(v)}
              style={{ padding:"6px 12px", borderRadius:8, fontSize:13, fontWeight:600,
                border:`1.5px solid ${active ? C.gold : bord}`,
                background: active ? C.ink : "none",
                color: active ? C.gold : text,
                cursor: oos ? "not-allowed" : "pointer",
                opacity: oos ? .4 : 1,
                textDecoration: oos ? "line-through" : "none" }}>
              {v.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export { Overlay, Field, LogoDD, Thumb, Carousel, StarRating, VariantPicker };
