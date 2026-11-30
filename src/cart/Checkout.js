// Passage de commande (infos client, livraison/retrait, fidélité, WhatsApp)
import { useEffect, useState } from "react";
import { Check, CheckCircle, Copy, MessageCircle, ShoppingBag, Smartphone, Truck, X } from "lucide-react";
import { sb } from "../lib/supabase";
import { fcfa } from "../lib/utils";
import { C } from "../config/theme";
import { DEFAULT_CFG } from "../config/defaults";
import { closeBtnStyle, inpStyle, primaryBtn, sheetStyle } from "../config/styles";
import { Field, Overlay } from "../components/common";

/* ════════════════════════════════════════════
   💳 CHECKOUT
════════════════════════════════════════════ */
function Checkout({ open, lines, total, onClose, onClearCart, t, dark, promos, cfg }) {
  const [form, setForm]         = useState({ nom:"", tel:"", ville: cfg?.city||DEFAULT_CFG.city, adresse:"", note:"" });
  const [pay, setPay]           = useState("orange");
  const [promoCode, setPromoCode] = useState("");
  const [promoApplied, setPromoApplied] = useState(null);
  const [promoErr, setPromoErr] = useState(false);
  const [sent, setSent]         = useState(false);
  const [saving, setSaving]     = useState(false);
  const [orderNum, setOrderNum] = useState(() => "DD-" + String(Math.floor(Math.random()*9000)+1000));
  const [copied, setCopied]     = useState(false);
  const [loyaltyPts, setLoyaltyPts] = useState(0);
  const [useLoyalty, setUseLoyalty] = useState(false);
  const set = k => e => setForm(f => ({ ...f, [k]:e.target.value }));

  // Points fidélité de la cliente, recalculés dès qu'un numéro valide est saisi
  useEffect(() => {
    const phone = form.tel.replace(/\s/g,"");
    if (!cfg?.loyalty?.active || !/^[0-9]{8}$/.test(phone)) { setLoyaltyPts(0); return; }
    let cancelled = false;
    sb.get("orders", `?customer_phone=eq.${phone}&status=eq.3&select=total`)
      .then(rows => {
        if (cancelled) return;
        const pps = cfg.loyalty.pointsPer1000 || 1;
        const pts = (rows||[]).reduce((s,o)=>s+Math.floor((o.total||0)/1000)*pps, 0);
        setLoyaltyPts(pts);
      }).catch(()=>{});
    return () => { cancelled = true; };
  }, [form.tel, cfg?.loyalty?.active, cfg?.loyalty?.pointsPer1000]);

  // Réinitialiser à chaque ouverture du checkout (nouvelle commande)
  useEffect(() => {
    if (open) {
      setSent(false);
      setSaving(false);
      setOrderNum("DD-" + String(Math.floor(Math.random()*9000)+1000));
      setPromoApplied(null);
      setPromoCode("");
      setPromoErr(false);
      setUseLoyalty(false);
    }
  }, [open]);

  // Sous-total après promo
  const subTotal = promoApplied
    ? Math.round(total * (1 - promoApplied.discount/100)) : total;
  const freeFrom = cfg?.freeFrom ? parseInt(cfg.freeFrom) : DEFAULT_CFG.freeFrom;
  const freeDeliveryActive = cfg?.freeDelivery !== false;
  const isFreeDelivery = freeDeliveryActive && subTotal >= freeFrom;
  const loyaltyMinRedeem = cfg?.loyalty?.minRedeem || 50;
  const loyaltyPointValue = cfg?.loyalty?.pointValue || 100;
  const loyaltyEligible = cfg?.loyalty?.active && loyaltyPts >= loyaltyMinRedeem;
  const loyaltyDiscount = (useLoyalty && loyaltyEligible)
    ? Math.min(loyaltyPts * loyaltyPointValue, subTotal) : 0;
  const finalTotal = subTotal - loyaltyDiscount;
  const valid = form.nom.trim() && /^[0-9]{8}$/.test(form.tel.replace(/\s/g,"")) && form.ville.trim();

  if (!open) return null;
  const text = dark ? C.dText : C.ink;
  const bord = dark ? C.dBorder : C.border;
  const payLabels = { orange:t.orange, moov:t.moov, wave:t.wave, livraison:t.delivery, retrait:t.pickup };
  const whatsapp  = cfg?.whatsapp || DEFAULT_CFG.whatsapp;

  const applyPromo = () => {
    const found = (promos||[]).find(p =>
      p.code === promoCode.toUpperCase().trim() &&
      p.active && p.uses < p.maxUses &&
      (!p.expiresAt || new Date(p.expiresAt) > new Date())
    );
    if (found) { setPromoApplied(found); setPromoErr(false); }
    else { setPromoErr(true); setPromoApplied(null); }
  };

  const send = async () => {
    const items = lines.map(l => {
      const lPrice = l.discount>0 ? Math.round(l.price*(1-l.discount/100)) : l.price;
      const varStr = l.variant ? ` (${l.variant.label})` : "";
      const preStr = l.isPreorder ? "🕓 *PRÉCOMMANDE* — " : "";
      return `• ${preStr}${l.qty}x ${l.name}${varStr} — ${fcfa(lPrice*l.qty)}`;
    }).join("\n");
    const promoStr = promoApplied ? `\n🎁 Code promo : ${promoApplied.code} (-${promoApplied.discount}%)` : "";
    const loyaltyStr = loyaltyDiscount > 0 ? `\n⭐ Fidélité : -${fcfa(loyaltyDiscount)} (${loyaltyPts} pts)` : "";
    // Numéro de paiement selon le mode choisi
    const payNumbers = {
      orange:   cfg?.orangeMoney || DEFAULT_CFG.orangeMoney,
      moov:     cfg?.moovMoney   || DEFAULT_CFG.moovMoney,
      wave:     cfg?.wave        || DEFAULT_CFG.wave,
      livraison: null,
      retrait:   null,
    };
    const payNumStr = payNumbers[pay]
      ? `\n📱 Numéro de transfert : *${payNumbers[pay]}*`
      : "";
    const captureStr = !["livraison","retrait"].includes(pay)
      ? `\n✅ Je joins la capture du paiement après transfert.`
      : "";
    const shippingStr = isFreeDelivery && pay!=="retrait" ? `\n🚚 Livraison : *Offerte ✦*` : "";
    const locStr = pay==="retrait"
      ? `\n🏪 *RETRAIT EN BOUTIQUE* — Je passerai récupérer ma commande.${cfg?.storeAddress ? `\n📍 Adresse boutique : ${cfg.storeAddress}` : ""}`
      : `\n📍 J'envoie ma localisation WhatsApp pour la livraison.`;
    const msg = `Bonjour Dada's Drop 👋\nCommande #${orderNum}\n\n${items}${promoStr}${loyaltyStr}${shippingStr}\n\n💰 Total articles : *${fcfa(finalTotal)}*\n💳 Règlement : ${payLabels[pay]}${payNumStr}\n\nNom : ${form.nom}\nTél : ${form.tel}\nVille : ${form.ville}\nAdresse : ${form.adresse||"—"}\nNote : ${form.note||"—"}\n${locStr}${captureStr}`;
    window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(msg)}`, "_blank");
    setSaving(true);
    // Décrémenter le stock de chaque article commandé
    for (const l of lines) {
      const newStock = Math.max(0, (l.stock||0) - l.qty);
      try { await sb.patch("products", l.id, { stock: newStock }); } catch(e){ console.warn(e.message); }
    }
    try {
      await sb.post("orders", {
        id:orderNum,
        customer_name:form.nom,
        customer_phone:form.tel,
        ville:form.ville,
        quartier:form.adresse,
        note:form.note + (loyaltyDiscount>0 ? `\n⭐ Fidélité utilisée : -${fcfa(loyaltyDiscount)} (${loyaltyPts} pts)` : ""),
        items:lines.map(l=>(l.isPreorder?"🕓 ":"")+l.name+(l.variant?` (${l.variant.label})`:"")+" x"+l.qty),
        total:finalTotal,
        payment:pay,
        promo:promoApplied?.code || null,
        status:1,
        assigned_to:null,
      });
    } catch(e) { console.warn("Supabase order:", e.message); }
    setSaving(false);
    setSent(true);
    if (typeof onClearCart === "function") onClearCart();
    if (onClearCart) onClearCart();
  };

  const copy = () => {
    navigator.clipboard?.writeText(orderNum).catch(()=>{});
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Overlay onClose={onClose}>
      <div style={{ maxWidth:440, width:"100%" }} onClick={e=>e.stopPropagation()}>
        <div style={{ ...sheetStyle(dark), maxHeight:"90vh", overflowY:"auto" }}>
          <button onClick={onClose} style={closeBtnStyle(dark)}><X size={16}/></button>
          {sent ? (
            <div style={{ textAlign:"center" }}>
              <div style={{ width:52, height:52, borderRadius:999,
                background:"#E8F8EF", display:"grid", placeItems:"center",
                margin:"0 auto 12px" }}>
                <Check size={24} color={C.success}/>
              </div>
              <h3 style={{ fontFamily:"Georgia,serif", fontSize:20,
                color:text, margin:"0 0 6px" }}>{t.sent}</h3>
              <p style={{ color: dark?C.dMute:C.mute, fontSize:13,
                lineHeight:1.5, margin:"0 0 14px" }}>
                {t.sentMsg}{!["livraison","retrait"].includes(pay)&&` ${t.capture}`}
              </p>
              <div style={{ background: dark?"#1A1510":C.creamD,
                border:`1px solid ${C.gold}33`, borderRadius:10,
                padding:"11px 14px", marginBottom:13 }}>
                <div style={{ fontSize:10, color: dark?C.dMute:C.mute, marginBottom:3 }}>
                  Numéro de commande
                </div>
                <div style={{ display:"flex", alignItems:"center",
                  justifyContent:"center", gap:8 }}>
                  <span style={{ fontFamily:"Georgia,serif", fontSize:18, color:C.gold }}>
                    {orderNum}
                  </span>
                  <button onClick={copy}
                    style={{ border:"none", background:"none", cursor:"pointer", color:C.gold }}>
                    {copied ? <CheckCircle size={16}/> : <Copy size={16}/>}
                  </button>
                </div>
              </div>

              {/* Récap des articles commandés */}
              <div style={{ background: dark?"#1A1510":"#fff",
                border:`1px solid ${bord}`, borderRadius:10,
                padding:"12px 14px", marginBottom:13, textAlign:"left" }}>
                <div style={{ fontSize:11, fontWeight:700, color:dark?C.dMute:C.mute,
                  marginBottom:8, textTransform:"uppercase", letterSpacing:.5 }}>
                  Récapitulatif
                </div>
                {lines.map((l,i) => {
                  const lp = l.discount>0 ? Math.round(l.price*(1-l.discount/100)) : l.price;
                  return (
                    <div key={i} style={{ display:"flex", justifyContent:"space-between",
                      gap:8, fontSize:12.5, color:text, marginBottom:5 }}>
                      <span style={{ flex:1 }}>
                        {l.name}{l.variant?` (${l.variant.label})`:""} × {l.qty}
                      </span>
                      <span style={{ fontWeight:600, whiteSpace:"nowrap" }}>{fcfa(lp*l.qty)}</span>
                    </div>
                  );
                })}
                <div style={{ borderTop:`1px solid ${bord}`, marginTop:8, paddingTop:8,
                  display:"flex", justifyContent:"space-between",
                  fontSize:14, fontWeight:700, color:C.gold }}>
                  <span>Total</span>
                  <span>{fcfa(finalTotal)}</span>
                </div>
                <div style={{ fontSize:11, color:dark?C.dMute:C.mute, marginTop:6 }}>
                  🚚 {isFreeDelivery ? "Livraison offerte ✦" : "Livraison à définir avec le livreur"}
                </div>
              </div>

              <button onClick={onClose} style={{ ...primaryBtn, width:"100%", justifyContent:"center" }}>
                {t.close}
              </button>
            </div>
          ) : (<>
            <h3 style={{ fontFamily:"Georgia,serif", fontSize:19,
              color:text, margin:"0 0 4px" }}>{t.finalize}</h3>
            {promoApplied && (
              <div style={{ marginBottom:8 }}>
                <span style={{ fontSize:12, background:`${C.success}15`,
                  color:C.success, padding:"3px 8px", borderRadius:999,
                  fontWeight:600 }}>
                  -{promoApplied.discount}% appliqué ✓
                </span>
              </div>
            )}

            {/* Récap montants */}
            <div style={{ background: dark?"#1A1510":C.creamD,
              border:`1px solid ${bord}`, borderRadius:10,
              padding:"11px 13px", marginBottom:14 }}>
              <div style={{ display:"flex", justifyContent:"space-between",
                fontSize:13, color:dark?C.dMute:C.mute, marginBottom:5 }}>
                <span>Sous-total</span>
                <span>{fcfa(subTotal)}</span>
              </div>
              <div style={{ display:"flex", justifyContent:"space-between",
                fontSize:13, color:dark?C.dMute:C.mute, marginBottom:5 }}>
                <span>Livraison</span>
                <span style={{ color:isFreeDelivery?C.success:dark?C.dMute:C.mute,
                  fontWeight:isFreeDelivery?700:400 }}>
                  {isFreeDelivery ? "Offerte ✦" : "À définir avec le livreur"}
                </span>
              </div>
              {freeDeliveryActive && !isFreeDelivery && (
                <div style={{ fontSize:11, color:C.gold, marginBottom:5 }}>
                  Livraison offerte dès {fcfa(freeFrom)}
                </div>
              )}
              <div style={{ display:"flex", justifyContent:"space-between",
                fontSize:15, color:text, fontWeight:700,
                borderTop:`1px solid ${bord}`, paddingTop:7, marginTop:2 }}>
                <span>Total</span>
                <span style={{ color:C.gold }}>{fcfa(finalTotal)}</span>
              </div>
            </div>

            <Field label={t.name} dark={dark}>
              <input style={inpStyle(dark)} value={form.nom}
                onChange={set("nom")} placeholder="Ex : Awa Traoré"/>
            </Field>
            <Field label={t.phone} dark={dark}>
              <input
                style={{ ...inpStyle(dark), borderColor: form.tel &&
                  !/^[0-9]{8}$/.test(form.tel.replace(/\s/g,"")) ? "#E05030" : undefined }}
                value={form.tel}
                onChange={e => {
                  const v = e.target.value.replace(/[^0-9\s]/g,"");
                  if (v.replace(/\s/g,"").length <= 8) set("tel")({target:{value:v}});
                }}
                placeholder="Ex : 70 00 00 00" inputMode="numeric" maxLength={10}
              />
              {form.tel && !/^[0-9]{8}$/.test(form.tel.replace(/\s/g,"")) && (
                <span style={{ fontSize:11.5, color:"#E05030", marginTop:4, display:"block" }}>
                  ⚠️ Numéro valide à 8 chiffres requis
                </span>
              )}
            </Field>
            <div style={{ display:"flex", gap:8 }}>
              <Field label={t.city} dark={dark} flex>
                <input style={inpStyle(dark)} value={form.ville} onChange={set("ville")}/>
              </Field>
              <Field label={t.district} dark={dark} flex>
                <input style={inpStyle(dark)} value={form.adresse}
                  onChange={set("adresse")} placeholder="Ex : Karpala"/>
              </Field>
            </div>
            <div style={{ fontSize:11.5, color:C.gold, fontWeight:600, marginBottom:12 }}>
              {t.locMsg}
            </div>

            {/* Code promo */}
            <div style={{ marginBottom:14 }}>
              <div style={{ fontSize:12, fontWeight:600, color: dark?C.dMute:C.mute,
                marginBottom:6 }}>{t.promoCode}</div>
              <div style={{ display:"flex", gap:7 }}>
                <input value={promoCode}
                  onChange={e => { setPromoCode(e.target.value.toUpperCase()); setPromoErr(false); }}
                  placeholder="Ex : DADA10"
                  style={{ ...inpStyle(dark), flex:1, marginBottom:0,
                    borderColor: promoErr?"#E05030": promoApplied?C.success:undefined }}/>
                <button onClick={applyPromo}
                  style={{ background: promoApplied?C.success:C.ink,
                    color: promoApplied?"#fff":C.gold,
                    border:`1px solid ${promoApplied?C.success:C.gold}44`,
                    borderRadius:10, padding:"0 14px", cursor:"pointer",
                    fontSize:13, fontWeight:700, display:"flex",
                    alignItems:"center", gap:5, whiteSpace:"nowrap" }}>
                  {promoApplied ? <><CheckCircle size={13}/> OK</> : t.promoApply}
                </button>
              </div>
              {promoErr && <p style={{ color:"#E05030", fontSize:12, margin:"4px 0 0" }}>{t.promoInvalid}</p>}
              {promoApplied && <p style={{ color:C.success, fontSize:12, margin:"4px 0 0" }}>{t.promoApplied} -{promoApplied.discount}%</p>}
            </div>

            {/* Fidélité — visible dès qu'un numéro valide est saisi et que le programme est actif */}
            {cfg?.loyalty?.active && loyaltyPts > 0 && (
              <div style={{ marginBottom:14, padding:"10px 12px", borderRadius:10,
                background:`${C.gold}12`, border:`1px solid ${C.gold}44` }}>
                <div style={{ fontSize:12.5, fontWeight:700, color:text, marginBottom:2 }}>
                  ⭐ {loyaltyPts} {t.loyaltyPts}
                </div>
                {loyaltyEligible ? (
                  <label style={{ display:"flex", alignItems:"center", gap:8,
                    cursor:"pointer", fontSize:12.5, color:text, marginTop:6 }}>
                    <input type="checkbox" checked={useLoyalty}
                      onChange={e=>setUseLoyalty(e.target.checked)}/>
                    Utiliser mes points ({fcfa(Math.min(loyaltyPts*loyaltyPointValue, subTotal))} {t.loyaltyValue})
                  </label>
                ) : (
                  <p style={{ fontSize:11.5, color:dark?C.dMute:C.mute, margin:0 }}>
                    Encore {loyaltyMinRedeem - loyaltyPts} points avant de pouvoir les utiliser.
                  </p>
                )}
              </div>
            )}

            {/* Mode paiement */}
            <div style={{ fontSize:12.5, fontWeight:700, color:text, margin:"6px 0 7px" }}>
              {t.payment}
            </div>
            {[
              { key:"orange", icon:<Smartphone size={15} color="#FF6A00"/>, title:t.orange, sub:cfg?.orangeMoney||DEFAULT_CFG.orangeMoney },
              { key:"moov",   icon:<Smartphone size={15} color="#0066B3"/>, title:t.moov,   sub:cfg?.moovMoney||DEFAULT_CFG.moovMoney },
              { key:"wave",   icon:<Smartphone size={15} color="#1DC0D4"/>, title:t.wave,   sub:cfg?.wave||DEFAULT_CFG.wave },
              { key:"livraison", icon:<Truck size={15} color={C.gold}/>, title:t.delivery, sub:t.deliverySub },
              { key:"retrait", icon:<ShoppingBag size={15} color={C.gold}/>, title:t.pickup, sub:t.pickupSub },
            ].map(({ key, icon, title, sub }) => (
              <button key={key} onClick={() => setPay(key)}
                style={{ width:"100%", display:"flex", alignItems:"center",
                  gap:10, padding:"9px 11px", marginBottom:6, borderRadius:10,
                  cursor:"pointer", textAlign:"left",
                  border:`1.5px solid ${pay===key?C.gold:bord}`,
                  background: pay===key ? (dark?"#1A1510":C.creamD) : (dark?C.dCard:"#fff") }}>
                <span style={{ width:30, height:30, borderRadius:7,
                  background: dark?C.dBorder:C.creamD,
                  display:"grid", placeItems:"center" }}>{icon}</span>
                <span style={{ flex:1 }}>
                  <span style={{ display:"block", fontWeight:700, fontSize:13, color:text }}>{title}</span>
                  <span style={{ display:"block", fontSize:11, color: dark?C.dMute:C.mute }}>{sub}</span>
                </span>
                <span style={{ width:16, height:16, borderRadius:999,
                  border:`2px solid ${pay===key?C.gold:bord}`,
                  display:"grid", placeItems:"center" }}>
                  {pay===key && <span style={{ width:8, height:8,
                    borderRadius:999, background:C.gold }}/>}
                </span>
              </button>
            ))}

            <button onClick={send} disabled={!valid||saving}
              style={{ width:"100%", marginTop:12, justifyContent:"center",
                background:"#25D366", color:"#fff", border:"none", borderRadius:10,
                padding:"12px", fontWeight:700, fontSize:14,
                cursor: valid&&!saving?"pointer":"not-allowed",
                display:"flex", alignItems:"center", gap:7,
                opacity: valid&&!saving?1:.5 }}>
              <MessageCircle size={16}/> {saving?"Enregistrement…":t.send}
            </button>
          </>)}
        </div>
      </div>
    </Overlay>
  );
}

export { Checkout };
