// Suivi de commande côté client
import { useState } from "react";
import { Check, CheckCircle, Copy, MapPin, MessageCircle, Package, Search, Star, Truck, X } from "lucide-react";
import { sb } from "../lib/supabase";
import { fcfa } from "../lib/utils";
import { C, GRAD } from "../config/theme";
import { DEFAULT_CFG } from "../config/defaults";
import { STATUS_COLORS, STATUS_LABELS } from "../config/status";
import { closeBtnStyle, inpStyle, primaryBtn, sheetStyle } from "../config/styles";
import { DEMO_ORDERS_TRACK } from "../data/demo";
import { Overlay, StarRating } from "../components/common";

/* ════════════════════════════════════════════
   📦 SUIVI COMMANDE
════════════════════════════════════════════ */
function TrackModal({ open, onClose, t, dark, products, cfg }) {
  const [num, setNum]         = useState("");
  const [tel, setTel]         = useState("");
  const [searchMode, setMode] = useState("id"); // "id" ou "phone"
  const [result, setResult]   = useState(null);
  const [results, setResults] = useState([]); // recherche par téléphone
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [itemReviews, setItemReviews] = useState({}); // { "Nom article": {stars, text, sent} }
  const [reviewsSubmitting, setReviewsSubmitting] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  if (!open) return null;
  const text = dark ? C.dText : C.ink;
  const bord = dark ? C.dBorder : C.border;
  const steps = [t.statusPrep, t.statusShip, t.statusDeliv];
  const icons = [<Package size={13}/>, <Truck size={13}/>, <MapPin size={13}/>];

  // Extraire le nom propre d'un article depuis une ligne de commande
  // "Mini Boston Rose (Rose poudré) x2" → "Mini Boston Rose"
  const cleanItemName = (raw) => {
    if (!raw) return "";
    return String(raw)
      .replace(/\s*x\s*\d+\s*$/i, "")   // retirer " x2" à la fin
      .replace(/\s*\([^)]*\)\s*/g, " ") // retirer "(Rose poudré)"
      .replace(/\s+/g, " ")
      .trim();
  };

  // Trouver le produit correspondant à un nom d'article (matching souple)
  const findProduct = (itemName) => {
    const clean = cleanItemName(itemName).toLowerCase();
    if (!clean || !products) return null;
    // 1. correspondance exacte
    let prod = products.find(p => (p.name||"").toLowerCase() === clean);
    if (prod) return prod;
    // 2. le nom produit est contenu dans l'article ou inversement
    prod = products.find(p => {
      const pn = (p.name||"").toLowerCase();
      return pn && (clean.includes(pn) || pn.includes(clean));
    });
    return prod || null;
  };

  // Liste dédupliquée des articles de la commande livrée
  const orderItems = result?.status === 3
    ? [...new Set((result.items||[]).map(cleanItemName).filter(Boolean))]
    : [];

  const setItemReview = (name, patch) =>
    setItemReviews(r => ({ ...r, [name]: { ...(r[name]||{}), ...patch } }));

  const submitItemReview = async (itemName) => {
    const rv = itemReviews[itemName];
    if (!rv?.stars) return;
    setReviewsSubmitting(true);
    try {
      const orderId = result?.id || num.toUpperCase().trim().replace(/^#/, "");
      const prod = findProduct(itemName);
      const productName = prod?.name || itemName;
      // Anti-doublon : un avis par article par commande
      const existing = await sb.get("reviews",
        `?order_id=eq.${orderId}&product=eq.${encodeURIComponent(productName)}&select=id`);
      if (existing?.length > 0) {
        setItemReview(itemName, { sent:true });
        setReviewsSubmitting(false);
        return;
      }
      const reviewData = {
        order_id: orderId,
        product: productName,
        stars: rv.stars,
        text: rv.text || "",
        date: new Date().toISOString().split("T")[0],
        hidden: false,
      };
      const posted = await sb.post("reviews", reviewData);
      console.log("Avis posté:", posted);
      // NB : la note affichée est désormais calculée automatiquement
      // à partir des vrais avis (plus de mélange avec la note manuelle).
      setItemReview(itemName, { sent:true });
    } catch(e) {
      console.error("Erreur soumission avis:", e.message);
      // Ne pas marquer comme envoyé si erreur réelle
      window.alert("Erreur lors de l'envoi de l'avis. Réessayez.");
    }
    setReviewsSubmitting(false);
  };

  const trackById = async () => {
    setLoading(true); setResult(null); setResults([]); setNotFound(false);
    // Accepter avec ou sans # devant
    const upper = num.toUpperCase().trim().replace(/^#/, "");
    try {
      // Chercher avec et sans # au cas où
      const upperClean = upper.replace(/^#/,"");
      const rows = await sb.get("orders", `?id=eq.${upperClean}&select=*`);
      if (rows?.length > 0) {
        const o = rows[0];
        setResult({
          ...o,
          name:  o.customer_name  || o.name  || "",
          phone: o.customer_phone || o.phone || "",
          date:  o.created_at ? o.created_at.split("T")[0] : o.date || "",
        });
        setLoading(false); return;
      }
    } catch(e) { console.warn(e.message); }
    const demo = DEMO_ORDERS_TRACK[upper];
    if (demo) setResult(demo); else setNotFound(true);
    setLoading(false);
  };

  const trackByPhone = async () => {
    setLoading(true); setResult(null); setResults([]); setNotFound(false);
    const cleaned = tel.replace(/\s/g,"");
    try {
      // Chercher par customer_phone d'abord
      let rows = await sb.get("orders",
        `?customer_phone=eq.${cleaned}&select=*&order=created_at.desc`
      );
      // Si rien trouvé, essayer avec phone
      if (!rows?.length) {
        rows = await sb.get("orders",
          `?phone=eq.${cleaned}&select=*&order=created_at.desc`
        );
      }
      if (rows?.length > 0) {
        const normalized = rows.map(o => ({
          ...o,
          name:  o.customer_name  || o.name  || "",
          phone: o.customer_phone || o.phone || "",
          date:  o.created_at ? o.created_at.split("T")[0] : o.date || "",
        }));
        setResults(normalized); setLoading(false); return;
      }
    } catch(e) { console.warn(e.message); }
    const demos = Object.entries(DEMO_ORDERS_TRACK)
      .filter(([,o]) => o.phone === cleaned)
      .map(([id,o]) => ({...o, id}));
    if (demos.length > 0) setResults(demos); else setNotFound(true);
    setLoading(false);
  };

  const renderTimeline = (o) => (
    <div style={{ display:"flex", justifyContent:"space-between",
      position:"relative", marginBottom:14 }}>
      <div style={{ position:"absolute", top:14, left:"10%", right:"10%",
        height:2, background: dark?C.dBorder:C.border, zIndex:0 }}>
        <div style={{ height:"100%", width:`${((o.status-1)/2)*100}%`,
          background:GRAD, borderRadius:99, transition:"width .6s" }}/>
      </div>
      {steps.map((s,i) => {
        const done = i < o.status, active = i === o.status-1;
        return (
          <div key={i} style={{ display:"flex", flexDirection:"column",
            alignItems:"center", gap:5, zIndex:1, flex:1 }}>
            <div style={{ width:28, height:28, borderRadius:999,
              background: done?C.ink:(dark?C.dBorder:C.border),
              display:"grid", placeItems:"center",
              border: done?`2px solid ${C.gold}`:"none",
              boxShadow: active?`0 0 0 4px ${C.gold}33`:"none" }}>
              <span style={{ color: done?C.gold:"#bbb" }}>{icons[i]}</span>
            </div>
            <span style={{ fontSize:10, fontWeight:active?700:400,
              color: done?text:"#bbb", textAlign:"center" }}>{s}</span>
          </div>
        );
      })}
    </div>
  );

  return (
    <Overlay onClose={onClose}>
      <div style={{ maxWidth:420, width:"100%" }} onClick={e=>e.stopPropagation()}>
        <div style={{ ...sheetStyle(dark), maxHeight:"88vh", overflowY:"auto" }}>
          <button onClick={onClose} style={closeBtnStyle(dark)}><X size={16}/></button>
          <h3 style={{ fontFamily:"Georgia,serif", fontSize:19,
            color:text, margin:"0 0 14px" }}>{t.trackTitle}</h3>

          {/* Toggle mode */}
          <div style={{ display:"flex", gap:6, marginBottom:12 }}>
            {[["id","N° commande"],["phone","Téléphone"]].map(([m,l]) => (
              <button key={m} onClick={() => { setMode(m); setResult(null); setResults([]); setNotFound(false); }}
                style={{ flex:1, padding:"8px", borderRadius:9,
                  border:`1.5px solid ${searchMode===m?C.gold:bord}`,
                  background: searchMode===m?C.ink:"none",
                  color: searchMode===m?C.gold:text,
                  cursor:"pointer", fontSize:13, fontWeight:600 }}>
                {l}
              </button>
            ))}
          </div>

          {searchMode === "id" ? (
            <div style={{ display:"flex", gap:7 }}>
              <input value={num} onChange={e=>setNum(e.target.value)}
                placeholder="Ex : DD-1234 ou #DD-1234" style={{ ...inpStyle(dark), flex:1 }}
                onKeyDown={e=>e.key==="Enter"&&trackById()}/>
              <button onClick={trackById}
                style={{ ...primaryBtn, padding:"9px 14px" }}>
                {loading?"…":t.trackBtn}
              </button>
            </div>
          ) : (
            <div style={{ display:"flex", gap:7 }}>
              <input value={tel}
                onChange={e => {
                  const v = e.target.value.replace(/[^0-9]/g,"");
                  if (v.length <= 8) setTel(v);
                }}
                placeholder="Ex : 70000000" inputMode="numeric"
                maxLength={8}
                style={{ ...inpStyle(dark), flex:1 }}
                onKeyDown={e=>e.key==="Enter"&&trackByPhone()}/>
              <button onClick={trackByPhone}
                style={{ ...primaryBtn, padding:"9px 14px" }}>
                {loading?"…":t.trackBtn}
              </button>
            </div>
          )}

          {notFound && (
            <p style={{ color:C.danger, fontSize:12.5, marginTop:8 }}>
              {t.trackNotFound}
            </p>
          )}

          {/* Résultat par ID */}
          {result && (
            <div style={{ marginTop:16 }}>
              <div style={{ background: dark?"#1A1510":C.creamD,
                border:`1px solid ${C.gold}33`, borderRadius:11,
                padding:"11px 13px", marginBottom:14 }}>
                <div style={{ fontFamily:"Georgia,serif", fontWeight:700,
                  color:text, marginBottom:3 }}>
                  #{result.id || num.toUpperCase()}
                </div>
                {(result.items||[]).map((item,i) => (
                  <div key={i} style={{ fontSize:12.5, color: dark?C.dMute:C.mute }}>
                    • {item}
                  </div>
                ))}
                <div style={{ fontSize:13, color:C.gold, fontWeight:700, marginTop:5 }}>
                  {fcfa(result.total)}
                </div>
              </div>
              {renderTimeline(result)}

              {/* Bouton annuler — seulement si encore en préparation */}
              {result.status === 1 && (
                <div style={{ background:`${C.danger}0F`,
                  border:`1px solid ${C.danger}33`,
                  borderRadius:11, padding:"13px 15px", marginBottom:14 }}>
                  <p style={{ fontSize:13, color:dark?C.dText:C.ink,
                    margin:"0 0 10px", lineHeight:1.6 }}>
                    Vous souhaitez annuler votre commande ?<br/>
                    <span style={{ fontSize:12, color:dark?C.dMute:C.mute }}>
                      L'annulation n'est possible qu'avant l'expédition.
                    </span>
                  </p>
                  <a href={`https://wa.me/${cfg?.whatsapp||DEFAULT_CFG.whatsapp}?text=${encodeURIComponent(
                    `Bonjour Dada's Drop 👋
Je souhaite annuler ma commande *#${result.id || num.toUpperCase().trim().replace(/^#/,"")}*.
Merci de confirmer l'annulation.`
                  )}`}
                    target="_blank" rel="noreferrer"
                    style={{ display:"inline-flex", alignItems:"center", gap:7,
                      background:"#25D366", color:"#fff", textDecoration:"none",
                      padding:"9px 14px", borderRadius:9,
                      fontWeight:700, fontSize:13 }}>
                    <MessageCircle size={14}/> Annuler via WhatsApp
                  </a>
                </div>
              )}

              {result.status === 3 && orderItems.length > 0 && (
                <div>
                  <div style={{ fontSize:12.5, fontWeight:700, color:text, marginBottom:4 }}>
                    {t.comment}
                  </div>
                  <p style={{ fontSize:11.5, color:dark?C.dMute:C.mute, margin:"0 0 12px" }}>
                    Notez chaque article de votre commande :
                  </p>
                  {orderItems.map((itemName, idx) => {
                    const rv = itemReviews[itemName] || {};
                    const prod = findProduct(itemName);
                    return (
                      <div key={idx} style={{ background:dark?"#1A1510":C.creamD,
                        border:`1px solid ${bord}`, borderRadius:11,
                        padding:"12px 13px", marginBottom:10 }}>
                        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
                          {prod?.imgs?.[0] && (
                            <div style={{ width:34, height:34, borderRadius:7,
                              overflow:"hidden", flexShrink:0 }}>
                              <img src={prod.imgs[0]} alt={itemName}
                                style={{ width:"100%", height:"100%", objectFit:"cover" }}/>
                            </div>
                          )}
                          <span style={{ fontFamily:"Georgia,serif", fontSize:13.5,
                            color:text, fontWeight:600 }}>{itemName}</span>
                        </div>
                        {rv.sent ? (
                          <div style={{ display:"flex", alignItems:"center", gap:6,
                            color:C.success, fontSize:12.5, fontWeight:600 }}>
                            <CheckCircle size={14}/> Merci pour votre avis ✦
                          </div>
                        ) : (<>
                          <StarRating rating={rv.stars||0} size={24} interactive
                            onRate={v=>setItemReview(itemName, {stars:v})}/>
                          <textarea
                            value={rv.text||""}
                            onChange={e=>setItemReview(itemName, {text:e.target.value})}
                            rows={2} placeholder="Votre avis (facultatif)…"
                            style={{ ...inpStyle(dark), resize:"vertical", marginTop:8, marginBottom:8 }}/>
                          <button onClick={() => submitItemReview(itemName)}
                            disabled={!rv.stars || reviewsSubmitting}
                            style={{ ...primaryBtn, width:"100%", justifyContent:"center",
                              opacity:(rv.stars && !reviewsSubmitting)?1:.5,
                              padding:"9px" }}>
                            <Star size={13}/> {reviewsSubmitting?"Envoi…":t.commentSend}
                          </button>
                        </>)}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Résultats par téléphone */}
          {results.length > 0 && (
            <div style={{ marginTop:16 }}>
              {/* Points fidélité cumulés */}
              {cfg?.loyalty?.active && (() => {
                const pps = cfg.loyalty.pointsPer1000 || 1;
                const delivered = results.filter(o => o.status===3);
                const pts = delivered.reduce((sum,o) => sum + Math.floor((o.total||0)/1000)*pps, 0);
                const ptVal = cfg.loyalty.pointValue || 100;
                if (pts <= 0) return null;
                return (
                  <div style={{ background:`linear-gradient(135deg,${C.gold}22,${C.gold}08)`,
                    border:`1px solid ${C.gold}55`, borderRadius:13,
                    padding:"14px 16px", marginBottom:14 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
                      <span style={{ fontSize:20 }}>⭐</span>
                      <span style={{ fontFamily:"Georgia,serif", fontSize:16,
                        fontWeight:700, color:C.gold }}>
                        {pts} point{pts>1?"s":""} fidélité
                      </span>
                    </div>
                    <p style={{ fontSize:12, color:dark?C.dMute:C.mute, margin:0 }}>
                      Soit {fcfa(pts*ptVal)} de réduction · Mentionnez votre numéro à la commande pour en profiter
                    </p>
                  </div>
                );
              })()}
              <p style={{ fontSize:12.5, color: dark?C.dMute:C.mute, marginBottom:10 }}>
                {results.length} commande{results.length>1?"s":""} trouvée{results.length>1?"s":""}
              </p>
              {results.map((o,i) => (
                <div key={i} style={{ background: dark?"#1A1510":C.creamD,
                  border:`1px solid ${bord}`, borderRadius:11,
                  padding:"12px", marginBottom:10 }}>
                  <div style={{ display:"flex", justifyContent:"space-between",
                    alignItems:"center", marginBottom:8, gap:8 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                      <span style={{ fontFamily:"Georgia,serif", fontWeight:700,
                        color:text }}>#{o.id}</span>
                      <button type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(o.id).then(()=>{
                            setCopiedId(o.id);
                            setTimeout(()=>setCopiedId(null), 1500);
                          }).catch(()=>{});
                        }}
                        title="Copier le numéro"
                        style={{ border:"none", background:"none", cursor:"pointer",
                          color: copiedId===o.id ? C.success : (dark?C.dMute:C.mute),
                          display:"flex", alignItems:"center", gap:3, fontSize:11,
                          padding:"2px 4px" }}>
                        {copiedId===o.id ? <><Check size={12}/> Copié</> : <><Copy size={12}/> Copier</>}
                      </button>
                    </div>
                    <span style={{ fontSize:11, color:STATUS_COLORS[o.status],
                      fontWeight:600 }}>{STATUS_LABELS[o.status]}</span>
                  </div>
                  {renderTimeline(o)}
                  <div style={{ fontSize:13, color:C.gold, fontWeight:700, marginBottom:8 }}>
                    {fcfa(o.total)} · {o.date}
                  </div>
                  <button type="button"
                    onClick={() => { setNum(o.id); setMode("id"); }}
                    style={{ width:"100%", padding:"7px",
                      border:`1px solid ${C.gold}55`, borderRadius:8,
                      background:`${C.gold}11`, color:C.gold, cursor:"pointer",
                      fontSize:12, fontWeight:600, display:"flex",
                      alignItems:"center", justifyContent:"center", gap:5 }}>
                    <Search size={12}/> Suivre cette commande / donner mon avis
                  </button>
                </div>
              ))}
            </div>
          )}


        </div>
      </div>
    </Overlay>
  );
}

export { TrackModal };
