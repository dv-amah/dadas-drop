// Page produit à lien unique (/article/:slug)
import { useState } from "react";
import { useParams } from "react-router-dom";
import { ArrowLeft, MessageCircle, ShoppingBag } from "lucide-react";
import { fcfa, slugToProduct, toSlug } from "../lib/utils";
import { C } from "../config/theme";
import { DEFAULT_CFG } from "../config/defaults";
import { T } from "../config/i18n";
import { primaryBtn } from "../config/styles";
import { Carousel, LogoDD, StarRating } from "../components/common";

/* ════════════════════════════════════════════
   🔗 PAGE ARTICLE — URL directe /article/:slug
════════════════════════════════════════════ */
function ArticlePage({ products, cats, cfg, promos, dark, setDark }) {
  const { slug } = useParams();

  const product = slugToProduct(slug, products);

  // Si article trouvé → ouvrir ShopApp avec la fiche ouverte
  const [selected, setSelected] = useState(product||null);
  const [cart, setCart]         = useState([]);
  const [artVariant, setArtVariant] = useState(null);

  if (!product) {
    return (
      <div style={{ minHeight:"100vh", background:dark?C.dBg:C.cream,
        display:"flex", flexDirection:"column",
        alignItems:"center", justifyContent:"center",
        padding:32, textAlign:"center",
        fontFamily:"'Helvetica Neue',Arial,sans-serif" }}>
        <div style={{ fontFamily:"Georgia,serif", fontSize:60,
          color:C.gold, marginBottom:16 }}>404</div>
        <h1 style={{ fontFamily:"Georgia,serif", fontSize:22,
          color:dark?C.dText:C.ink, margin:"0 0 10px", fontWeight:400 }}>
          Article introuvable
        </h1>
        <p style={{ fontSize:14, color:dark?C.dMute:C.mute, margin:"0 0 24px" }}>
          Cet article n'existe pas ou a été retiré.
        </p>
        <a href="/" style={{ ...primaryBtn, textDecoration:"none", gap:7 }}>
          <ArrowLeft size={14}/> Voir la boutique
        </a>
      </div>
    );
  }

  const t = T["fr"];
  const artVariantImgs = (artVariant?.type === "color" && artVariant?.imgs)
    ? artVariant.imgs.filter(u => u && u.trim() !== "")
    : [];
  const artActiveImgs = artVariantImgs.length ? artVariantImgs : product.imgs;
  const addToCart = (p, qty=1, variant=null) => {
    setCart(c => {
      const key = `${p.id}-${variant?.label||""}`;
      const ex  = c.find(i=>`${i.id}-${i.variant?.label||""}`===key);
      if (ex) return c.map(i=>`${i.id}-${i.variant?.label||""}`===key?{...i,qty:i.qty+qty}:i);
      return [...c,{id:p.id,qty,variant}];
    });
  };

  return (
    <div style={{ minHeight:"100vh", background:dark?C.dBg:C.cream,
      fontFamily:"'Helvetica Neue',Arial,sans-serif" }}>
      <style>{`*{box-sizing:border-box}`}</style>
      {/* Header simple */}
      <header style={{ background:dark?"rgba(15,12,8,.95)":"rgba(250,246,238,.95)",
        backdropFilter:"blur(14px)",
        borderBottom:`1px solid ${dark?C.dBorder:C.border}`,
        padding:"0 16px", height:58,
        display:"flex", alignItems:"center", justifyContent:"space-between",
        position:"sticky", top:0, zIndex:50 }}>
        <a href="/" style={{ display:"flex", alignItems:"center", gap:8,
          textDecoration:"none", color:dark?C.dText:C.ink }}>
          <ArrowLeft size={18}/> <span style={{ fontSize:13 }}>Retour à la boutique</span>
        </a>
        <LogoDD size={36}/>
        <div style={{ width:80 }}/>
      </header>
      {/* Fiche article */}
      <div style={{ maxWidth:520, margin:"24px auto", padding:"0 16px 60px" }}>
        <Carousel key={artVariant?.label||"base"} p={product} imgs={artActiveImgs}/>
        {product.variants?.length > 0 && product.variants[0]?.type === "color" && (
          <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginTop:12 }}>
            {product.variants.map((v,i) => {
              const active = artVariant?.label === v.label;
              return (
                <button key={i} onClick={() => setArtVariant(active?null:v)} title={v.label}
                  style={{ display:"flex", alignItems:"center", gap:6, padding:"5px 10px",
                    borderRadius:999, cursor:"pointer",
                    border:`2px solid ${active?C.gold:(dark?C.dBorder:C.border)}`,
                    background:dark?C.dCard:"#fff", color:dark?C.dText:C.ink }}>
                  <span style={{ width:16, height:16, borderRadius:999, flexShrink:0,
                    background:v.hex, border:"1px solid rgba(0,0,0,.15)" }}/>
                  <span style={{ fontSize:12, fontWeight:600 }}>{v.label}</span>
                </button>
              );
            })}
          </div>
        )}
        <div style={{ marginTop:16 }}>
          <div style={{ fontSize:10, fontWeight:700, color:C.gold,
            letterSpacing:1, textTransform:"uppercase", marginBottom:4 }}>
            {product.brand}
          </div>
          <h1 style={{ fontFamily:"Georgia,serif", fontSize:24,
            color:dark?C.dText:C.ink, margin:"0 0 8px", fontWeight:400 }}>
            {product.name}
          </h1>
          <StarRating rating={product.rating||0} count={product.ratingCount||0} size={14}/>
          <div style={{ fontFamily:"Georgia,serif", fontWeight:700,
            fontSize:22, color:C.gold, margin:"10px 0" }}>
            {fcfa(product.discount>0
              ? Math.round(product.price*(1-product.discount/100))
              : product.price)}
            {product.discount>0 && (
              <span style={{ fontFamily:"sans-serif", fontSize:14,
                color:C.mute, textDecoration:"line-through", marginLeft:10 }}>
                {fcfa(product.price)}
              </span>
            )}
          </div>
          <p style={{ fontSize:14, color:dark?C.dMute:C.mute,
            lineHeight:1.7, margin:"0 0 20px" }}>
            {product.desc}
          </p>
          {product.stock===0 ? (
            <a href={`https://wa.me/${cfg?.whatsapp||DEFAULT_CFG.whatsapp}?text=${encodeURIComponent(
              `Bonjour ! Je suis intéressée par "${product.name}" mais il est épuisé. Pouvez-vous me prévenir quand il est disponible ?`
            )}`} target="_blank" rel="noreferrer"
              style={{ display:"flex", alignItems:"center", justifyContent:"center",
                gap:8, background:"#25D366", color:"#fff", textDecoration:"none",
                padding:"13px", borderRadius:11, fontWeight:700, fontSize:15 }}>
              <MessageCircle size={18}/> Me prévenir quand disponible
            </a>
          ) : (
            <a href={`/?article=${toSlug(product.name)}`}
              style={{ display:"flex", alignItems:"center", justifyContent:"center",
                gap:8, background:C.ink, color:C.gold, textDecoration:"none",
                border:`1px solid ${C.gold}44`,
                padding:"13px", borderRadius:11, fontWeight:700, fontSize:15 }}>
              <ShoppingBag size={18}/> Commander sur la boutique
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export { ArticlePage };
