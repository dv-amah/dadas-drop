// Fiche produit en fenêtre (photos, variantes, avis, ajout au panier)
import { useEffect, useState } from "react";
import { AlertCircle, MessageCircle, Minus, Package, Plus, ShieldCheck, ShoppingBag, TrendingUp, X } from "lucide-react";
import { sb } from "../lib/supabase";
import { fcfa, toSlug } from "../lib/utils";
import { C } from "../config/theme";
import { DEFAULT_CFG } from "../config/defaults";
import { closeBtnStyle, primaryBtn, sheetStyle, stepBtn } from "../config/styles";
import { Carousel, Overlay, StarRating, Thumb, VariantPicker } from "../components/common";

/* ════════════════════════════════════════════
   🔍 FICHE PRODUIT
════════════════════════════════════════════ */
function ProductModal({ p, t, lang="fr", onClose, onAdd, dark, products=[], onOpen, onOpenCart }) {
  const [qty, setQty]           = useState(1);
  const [variant, setVariant]   = useState(null);
  const [variantErr, setVariantErr] = useState(false);
  const [reviews, setReviews]   = useState([]);
  const [copied, setCopied]     = useState(false);

  useEffect(() => {
    setVariant(null); setQty(1); setVariantErr(false); setReviews([]);
    if (!p) return;
    // Incrémenter le compteur de vues (silencieux)
    sb.patch("products", p.id, { views: (p.views||0) + 1 }).catch(()=>{});
    // Charger les avis : matching souple sur le nom (exact OU contenu)
    const pn = (p.name||"").toLowerCase().trim();
    sb.get("reviews", `?order=date.desc&limit=200`)
      .then(rows => {
        const matched = (rows||[]).filter(r => {
          if (r.hidden === true) return false;
          const rn = (r.product||"").toLowerCase().trim();
          return rn && (rn === pn || rn.includes(pn) || pn.includes(rn));
        }).slice(0, 10);
        setReviews(matched);
      })
      .catch(() => {});
  }, [p]);

  if (!p) return null;
  const out  = p.stock === 0;
  const text = dark ? C.dText : C.ink;
  const bord = dark ? C.dBorder : C.border;
  const displayPrice = p.discount > 0
    ? Math.round(p.price * (1-p.discount/100)) : p.price;
  const hasVariants = p.variants && p.variants.length > 0;
  const variantImgs = (variant?.type === "color" && variant?.imgs)
    ? variant.imgs.filter(u => u && u.trim() !== "")
    : [];
  const activeImgs = variantImgs.length ? variantImgs : p.imgs;

  const handleAdd = () => {
    if (hasVariants && !variant) { setVariantErr(true); return; }
    onAdd(p, qty, variant);
    onClose();
  };

  const shareArticle = () => {
    const slug = toSlug(p.name);
    const url  = `https://dadas-drop.vercel.app/article/${slug}`;
    const priceStr = p.discount > 0
      ? `~${fcfa(p.price)}~ *${fcfa(displayPrice)}* (-${p.discount}%)`
      : `*${fcfa(displayPrice)}*`;
    const msg = `✦ *${p.name}* ✦\n${p.brand||""}\n\n💰 ${priceStr}\n${p.imgs?.[0]?`\n📸 ${p.imgs[0]}\n`:""}\n👉 Commander : ${url}\n\nvia Dada's Drop`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  return (
    <Overlay onClose={onClose}>
      <div style={{ maxWidth:480, width:"100%" }}
        onClick={e => e.stopPropagation()}>
        <div style={{ ...sheetStyle(dark), maxHeight:"90vh", overflowY:"auto" }}>
          <button onClick={onClose} style={closeBtnStyle(dark)}><X size={16}/></button>
          <Carousel key={variant?.label||"base"} p={p} imgs={activeImgs}/>
          <div style={{ marginTop:14 }}>
            {/* Marque */}
            <div style={{ fontSize:10, fontWeight:700, color:C.gold,
              letterSpacing:1, textTransform:"uppercase", marginBottom:4 }}>
              {p.brand}
            </div>
            {/* Nom */}
            <h3 style={{ fontFamily:"Georgia,serif", fontSize:22,
              color:text, margin:"0 0 6px" }}>{p.name}</h3>
            {/* Étoiles */}
            <div style={{ marginBottom:8 }}>
              <StarRating rating={p.rating||0} count={p.ratingCount||0} size={14}/>
              {(!p.rating||p.rating===0) && (
                <span style={{ fontSize:11, color:"#bbb" }}>{t.noReviewYet}</span>
              )}
            </div>
            {/* Prix */}
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:10 }}>
              <span style={{ fontFamily:"Georgia,serif", fontWeight:700,
                fontSize:20, color: p.discount>0?"#E05030":C.gold }}>
                {fcfa(displayPrice)}
              </span>
              {p.discount > 0 && <>
                <span style={{ fontFamily:"Georgia,serif", fontSize:15,
                  color: dark?C.dMute:C.mute, textDecoration:"line-through" }}>
                  {fcfa(p.price)}
                </span>
                <span style={{ background:"#E05030", color:"#fff",
                  fontSize:11, fontWeight:700, padding:"3px 8px", borderRadius:999 }}>
                  -{p.discount}%
                </span>
              </>}
            </div>
            {/* Économie réalisée (historique prix) */}
            {p.discount > 0 && (
              <div style={{ display:"inline-flex", alignItems:"center", gap:6,
                background:`${C.success}12`, border:`1px solid ${C.success}33`,
                borderRadius:8, padding:"5px 10px", marginBottom:10 }}>
                <TrendingUp size={13} color={C.success}/>
                <span style={{ fontSize:12, color:C.success, fontWeight:600 }}>
                  {t.usualPrice} {fcfa(p.price)} · {t.youSave} {fcfa(p.price - displayPrice)}
                </span>
              </div>
            )}
            {/* Description — version anglaise si dispo et site en anglais */}
            <p style={{ color: dark?C.dMute:C.mute, fontSize:13.5,
              lineHeight:1.6, margin:"0 0 12px" }}>{(lang==="en" && p.descEn) ? p.descEn : p.desc}</p>
            {/* Stock */}
            <div style={{ fontSize:12, fontWeight:600, marginBottom:14,
              color: out?"#999":C.success }}>
              {out ? t.outStock : `${t.inStock} · ${p.stock} disponible${p.stock>1?"s":""}`}
            </div>

            {!out && (<>
              {/* Variantes */}
              <VariantPicker p={p} selected={variant} onSelect={v => { setVariant(v); setVariantErr(false); }} t={t} dark={dark}/>
              {variantErr && (
                <div style={{ color:"#E05030", fontSize:12.5, marginBottom:10,
                  display:"flex", alignItems:"center", gap:5 }}>
                  <AlertCircle size={13}/> Veuillez choisir une option avant d'ajouter
                </div>
              )}
              {/* Quantité + ajouter */}
              <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:10 }}>
                <div style={{ display:"flex", alignItems:"center",
                  border:`1px solid ${bord}`, borderRadius:9, overflow:"hidden",
                  opacity: (p.stock===0 && !p.isPreorder) ? 0.4 : 1 }}>
                  <button onClick={() => setQty(q=>Math.max(1,q-1))} style={stepBtn(dark)}
                    disabled={p.stock===0 && !p.isPreorder}>
                    <Minus size={13}/>
                  </button>
                  <span style={{ width:32, textAlign:"center",
                    fontWeight:700, color:text, fontSize:14 }}>{qty}</span>
                  <button onClick={() => setQty(q=>Math.min(p.stock,q+1))} style={stepBtn(dark)}
                    disabled={p.stock===0 && !p.isPreorder}>
                    <Plus size={13}/>
                  </button>
                </div>
                {(p.stock===0 && !p.isPreorder) ? (
                  <button disabled
                    style={{ flex:1, justifyContent:"center", display:"flex",
                      alignItems:"center", gap:7, padding:"12px",
                      borderRadius:11, border:"none",
                      background:"#ddd", color:"#888",
                      fontSize:14, fontWeight:700, cursor:"not-allowed",
                      fontFamily:"inherit" }}>
                    {t.outOfStock}
                  </button>
                ) : (
                  <button onClick={handleAdd}
                    style={{ flex:1, ...primaryBtn, justifyContent:"center",
                      ...(p.isPreorder ? { background:"#1DC0D4", borderColor:"#1DC0D4" } : {}) }}>
                    {p.isPreorder
                      ? <><Package size={15}/> {t.preorderBtn}</>
                      : <><ShoppingBag size={15}/> {t.addCart}</>}
                  </button>
                )}
              </div>
              {p.isPreorder && (
                <div style={{ fontSize:12, color:"#1DC0D4", marginTop:8,
                  display:"flex", alignItems:"center", gap:6, fontWeight:600 }}>
                  🕒 {t.preorderNote}
                </div>
              )}
              {/* Partager */}
              <button onClick={shareArticle}
                style={{ width:"100%", padding:"10px",
                  border:`1px solid ${bord}`, borderRadius:10,
                  background:"none", color:"#25D366", cursor:"pointer",
                  fontSize:13.5, fontWeight:600,
                  display:"flex", alignItems:"center", justifyContent:"center", gap:7 }}>
                <MessageCircle size={16}/> Partager sur WhatsApp
              </button>

              {/* Politique de retour rassurante */}
              <div style={{ display:"flex", alignItems:"center", gap:8,
                marginTop:10, padding:"10px 12px",
                background:dark?C.dBorder:C.creamD, borderRadius:10 }}>
                <ShieldCheck size={16} color={C.gold} style={{ flexShrink:0 }}/>
                <span style={{ fontSize:12, color:dark?C.dMute:C.mute, lineHeight:1.5 }}>
                  {t.returnPolicy}
                </span>
              </div>
            </>)}

            {/* Rupture de stock */}
            {out && (
              <div style={{ background:`${C.danger}11`, border:`1px solid ${C.danger}33`,
                borderRadius:12, padding:"14px 16px", marginTop:8 }}>
                <p style={{ fontSize:13.5, color: dark?C.dText:C.ink,
                  margin:"0 0 10px", lineHeight:1.6 }}>
                  😔 <strong>{p.name}</strong> {t.outOfStockSearch}.<br/>
                  {t.outOfStockMsg}
                </p>
                <a href={`https://wa.me/${DEFAULT_CFG.whatsapp}?text=${encodeURIComponent(`Bonjour ! Je suis intéressée par "${p.name}" mais il est épuisé. Pouvez-vous me prévenir quand il est disponible ?`)}`}
                  target="_blank" rel="noreferrer"
                  style={{ display:"inline-flex", alignItems:"center", gap:7,
                    background:"#25D366", color:"#fff", textDecoration:"none",
                    padding:"10px 16px", borderRadius:10, fontWeight:700, fontSize:13.5 }}>
                  <MessageCircle size={16}/> Me prévenir sur WhatsApp
                </a>
              </div>
            )}
          </div>

          {/* AVIS CLIENTS */}
          {reviews.length > 0 && (
            <div style={{ marginTop:20, paddingTop:16, borderTop:`1px solid ${bord}` }}>
              <div style={{ fontSize:11, fontWeight:700, color:C.gold,
                letterSpacing:1, textTransform:"uppercase", marginBottom:12 }}>
                ⭐ Avis clients ({reviews.length})
              </div>
              {reviews.map((r,i) => (
                <div key={r.id||i} style={{ marginBottom:12, paddingBottom:12,
                  borderBottom: i<reviews.length-1?`1px solid ${bord}`:"none" }}>
                  <div style={{ display:"flex", gap:2, marginBottom:4 }}>
                    {[1,2,3,4,5].map(s => (
                      <span key={s} style={{ fontSize:13,
                        color:s<=(r.stars||0)?"#F5A623":"#DDD" }}>★</span>
                    ))}
                    <span style={{ fontSize:10.5, color:dark?C.dMute:C.mute, marginLeft:6 }}>
                      {r.date}
                    </span>
                  </div>
                  {r.text && (
                    <p style={{ fontSize:13, color:dark?C.dMute:C.mute,
                      margin:"0 0 6px", lineHeight:1.6, fontStyle:"italic" }}>
                      "{r.text}"
                    </p>
                  )}
                  {r.reply && (
                    <div style={{ background:dark?`${C.gold}0A`:`${C.gold}08`,
                      border:`1px solid ${C.gold}22`, borderRadius:8,
                      padding:"8px 10px", marginTop:6 }}>
                      <div style={{ fontSize:10, fontWeight:700, color:C.gold, marginBottom:3 }}>
                        💬 Réponse de la boutique
                      </div>
                      <p style={{ fontSize:12, color:dark?C.dText:C.ink, margin:0, lineHeight:1.5 }}>
                        {r.reply}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* VOUS AIMEREZ AUSSI */}
          {(() => {
            const similar = products.filter(x =>
              x.id !== p.id && !x.isHidden && x.stock > 0 &&
              (x.cat === p.cat || x.brand === p.brand)
            ).slice(0, 4);
            if (!similar.length) return null;
            return (
              <div style={{ marginTop:20, paddingTop:16,
                borderTop:`1px solid ${bord}` }}>
                <div style={{ fontSize:11, fontWeight:700, color:C.gold,
                  letterSpacing:1, textTransform:"uppercase", marginBottom:10 }}>
                  ✦ Vous aimerez aussi
                </div>
                <div style={{ display:"flex", gap:9, overflowX:"auto",
                  paddingBottom:4, WebkitOverflowScrolling:"touch" }}>
                  {similar.map(s => {
                    const sPrice = s.discount>0
                      ? Math.round(s.price*(1-s.discount/100)) : s.price;
                    return (
                      <div key={s.id}
                        onClick={() => { onClose(); setTimeout(() => onOpen && onOpen(s), 120); }}
                        style={{ flexShrink:0, width:110, cursor:"pointer" }}>
                        <div style={{ width:110, height:110, borderRadius:10,
                          overflow:"hidden", background:C.creamD, marginBottom:6 }}>
                          <Thumb p={s}/>
                        </div>
                        <div style={{ fontFamily:"Georgia,serif", fontSize:11.5,
                          color:text, lineHeight:1.3, marginBottom:2 }}>
                          {s.name.length>22 ? s.name.slice(0,22)+"…" : s.name}
                        </div>
                        <div style={{ fontWeight:700, fontSize:12,
                          color: s.discount>0 ? "#E05030" : C.gold }}>
                          {fcfa(sPrice)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </Overlay>
  );
}

export { ProductModal };
