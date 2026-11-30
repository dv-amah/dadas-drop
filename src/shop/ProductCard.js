// Carte d'un produit dans la grille
import { Heart, MessageCircle, Plus } from "lucide-react";
import { fcfa, toSlug } from "../lib/utils";
import { C } from "../config/theme";
import { StarRating, Thumb } from "../components/common";

/* ════════════════════════════════════════════
   🛍 CARTE PRODUIT
════════════════════════════════════════════ */
function ProductCard({ p, t, cats, onOpen, onAdd, dark, idx, mounted, isFav, onToggleFav }) {
  const out  = p.stock === 0;
  const low  = p.stock > 0 && p.stock <= 5;
  const bg   = dark ? C.dCard : C.card;
  const bord = dark ? C.dBorder : C.border;
  const text = dark ? C.dText : C.ink;
  const displayPrice = p.discount > 0
    ? Math.round(p.price * (1 - p.discount/100)) : p.price;

  const shareArticle = e => {
    e.stopPropagation();
    const slug = toSlug(p.name);
    const url  = `https://dadas-drop.vercel.app/article/${slug}`;
    const msg  = t.shareMsg
      .replace("{name}", p.name)
      .replace("{price}", fcfa(displayPrice))
      .replace("dadas-drop.vercel.app", url);
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  return (
    <div onClick={() => onOpen(p)} className="dd-card"
      style={{ background:bg, borderRadius:16, overflow:"hidden",
        border:`1px solid ${bord}`, cursor:"pointer",
        opacity:mounted?1:0, transform:mounted?"translateY(0)":"translateY(12px)",
        transition:`opacity .5s ${idx*40}ms, transform .5s ${idx*40}ms, box-shadow .2s` }}>
      {/* Image */}
      <div style={{ position:"relative", aspectRatio:"1/1",
        background: dark ? "#1A1510" : C.creamD }}>
        <Thumb p={p}/>
        {/* Badges */}
        <div style={{ position:"absolute", top:8, left:8,
          display:"flex", flexDirection:"column", gap:3 }}>
          {p.isNew && <span style={{ background:C.ink, color:C.gold, fontSize:9,
            fontWeight:700, padding:"2px 7px", borderRadius:999,
            letterSpacing:.8, border:`1px solid ${C.gold}44` }}>
            {t.newBadge.toUpperCase()}
          </span>}
          {p.isBest && <span style={{ background:C.gold, color:C.ink,
            fontSize:9, fontWeight:700, padding:"2px 7px", borderRadius:999 }}>
            ✦ TOP
          </span>}
          {p.discount > 0 && <span style={{ background:"#E05030", color:"#fff",
            fontSize:9, fontWeight:700, padding:"2px 7px", borderRadius:999 }}>
            -{p.discount}%
          </span>}
          {p.isPreorder && <span style={{ background:"#1DC0D4", color:"#fff",
            fontSize:9, fontWeight:700, padding:"2px 7px", borderRadius:999 }}>
            🕒 PRÉCO
          </span>}
        </div>
        {out && <span style={{ position:"absolute", top:8, right:8,
          background:"rgba(26,26,26,.85)", color:"#fff",
          fontSize:9, fontWeight:700, padding:"2px 8px", borderRadius:999 }}>
          {t.outStock.toUpperCase()}
        </span>}
        {low && !out && <span style={{ position:"absolute", top:8, right:8,
          background:C.gold, color:C.ink,
          fontSize:9, fontWeight:700, padding:"2px 8px", borderRadius:999 }}>
          {t.lowStock} {p.stock}!
        </span>}
        {/* Favoris */}
        <button onClick={e => { e.stopPropagation(); onToggleFav(p.id); }}
          style={{ position:"absolute", bottom:8, right:8, width:28, height:28,
            borderRadius:999, border:"none", background:"rgba(255,255,255,.92)",
            display:"grid", placeItems:"center", cursor:"pointer" }}>
          <Heart size={13} color={isFav?C.gold:"#bbb"} fill={isFav?C.gold:"none"}/>
        </button>
        {/* Variantes couleurs sur la carte */}
        {p.variants?.length > 0 && p.variants[0]?.type === "color" && (
          <div style={{ position:"absolute", bottom:8, left:8,
            display:"flex", gap:3 }}>
            {p.variants.slice(0,4).map((v,i) => (
              <div key={i} style={{ width:12, height:12, borderRadius:999,
                background:v.hex, border:"1.5px solid rgba(255,255,255,.8)" }}/>
            ))}
            {p.variants.length > 4 && <span style={{ fontSize:9, color:"#fff",
              background:"rgba(0,0,0,.5)", padding:"1px 4px", borderRadius:999 }}>
              +{p.variants.length-4}
            </span>}
          </div>
        )}
      </div>
      {/* Infos */}
      <div style={{ padding:"11px 13px 14px" }}>
        <div style={{ fontSize:9.5, fontWeight:700, color:C.gold,
          letterSpacing:1, textTransform:"uppercase", marginBottom:2 }}>
          {p.brand}
        </div>
        <div style={{ fontFamily:"Georgia,serif", color:text,
          fontSize:13.5, lineHeight:1.3, marginBottom:4 }}>
          {p.name}
        </div>
        {/* Étoiles */}
        <div style={{ marginBottom:6 }}>
          <StarRating rating={p.rating||0} count={p.ratingCount||0} size={11}/>
          {(!p.rating||p.rating===0) && (
            <span style={{ fontSize:10, color:"#bbb" }}>{t.noReviewYet}</span>
          )}
        </div>
        {/* Prix */}
        <div style={{ display:"flex", alignItems:"center",
          justifyContent:"space-between" }}>
          <div>
            {p.discount > 0 && (
              <span style={{ fontSize:11, color: dark?C.dMute:C.mute,
                textDecoration:"line-through", display:"block" }}>
                {fcfa(p.price)}
              </span>
            )}
            <span style={{ fontFamily:"Georgia,serif", fontWeight:700,
              fontSize:14, color: p.discount>0 ? "#E05030" : text }}>
              {fcfa(displayPrice)}
            </span>
          </div>
          <button disabled={out} onClick={e => { e.stopPropagation(); onAdd(p); }}
            style={{ width:32, height:32, borderRadius:9, border:"none",
              background: out?"#ddd":C.ink, color: out?"#999":C.gold,
              cursor: out?"not-allowed":"pointer", display:"grid", placeItems:"center" }}>
            <Plus size={16}/>
          </button>
        </div>
        {/* Partager */}
        <button onClick={shareArticle}
          style={{ width:"100%", marginTop:7, padding:"6px",
            border:`1px solid ${bord}`, borderRadius:8,
            background:"none", color: dark?C.dMute:C.mute,
            cursor:"pointer", fontSize:11.5,
            display:"flex", alignItems:"center", justifyContent:"center", gap:5 }}>
          <MessageCircle size={12}/> Partager
        </button>
      </div>
    </div>
  );
}

export { ProductCard };
