// Tiroir du panier
import { useEffect, useState } from "react";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 as Trash, X } from "lucide-react";
import { fcfa } from "../lib/utils";
import { C } from "../config/theme";
import { DEFAULT_CFG } from "../config/defaults";
import { primaryBtn, stepBtnSm } from "../config/styles";
import { Thumb } from "../components/common";

/* ════════════════════════════════════════════
   🛒 PANIER
════════════════════════════════════════════ */
function CartDrawer({ open, cart, products, onClose, onQty, onRemove, onClearCart, onCheckout, t, dark, cfg }) {
  const [selectMode, setSelectMode] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState([]);

  // Réinitialiser le mode sélection à la fermeture
  useEffect(() => {
    if (!open) { setSelectMode(false); setSelectedKeys([]); }
  }, [open]);

  const lines = cart.map(it => {
    const p = products.find(x => x.id === it.id);
    return p ? { ...p, qty:it.qty, variant:it.variant } : null;
  }).filter(Boolean);
  const total = lines.reduce((s,l) => {
    const price = l.discount>0 ? Math.round(l.price*(1-l.discount/100)) : l.price;
    return s + price * l.qty;
  }, 0);
  const freeFrom = cfg?.freeFrom ? parseInt(cfg.freeFrom) : DEFAULT_CFG.freeFrom;
  const bg   = dark ? C.dCard : "#fff";
  const bord = dark ? C.dBorder : C.border;
  const text = dark ? C.dText : C.ink;

  const lineKey = (l) => `${l.id}-${l.variant?.label||""}`;
  const toggleSelectKey = (key) =>
    setSelectedKeys(ks => ks.includes(key) ? ks.filter(k=>k!==key) : [...ks, key]);

  const deleteSelected = () => {
    selectedKeys.forEach(key => {
      const l = lines.find(x => lineKey(x) === key);
      if (l) onRemove(l.id, l.variant);
    });
    setSelectedKeys([]);
    setSelectMode(false);
  };

  const clearAll = () => {
    if (!window.confirm("Vider entièrement le panier ?")) return;
    onClearCart && onClearCart();
    setSelectMode(false);
    setSelectedKeys([]);
  };

  return (<>
    <div onClick={onClose}
      style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.45)", zIndex:60,
        opacity:open?1:0, pointerEvents:open?"auto":"none", transition:"opacity .3s" }}/>
    <aside style={{ position:"fixed", top:0, right:0, height:"100%",
      width:"min(380px,90vw)", background:bg, zIndex:61,
      transform:open?"translateX(0)":"translateX(105%)",
      transition:"transform .35s cubic-bezier(.2,.8,.2,1)",
      display:"flex", flexDirection:"column",
      boxShadow:"-8px 0 32px rgba(0,0,0,.15)" }}>
      <div style={{ padding:"16px 18px", borderBottom:`1px solid ${bord}`,
        display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <span style={{ fontFamily:"Georgia,serif", fontSize:17, color:text }}>{t.cart}</span>
        <button onClick={onClose}
          style={{ border:"none", background:"none", cursor:"pointer", color:text }}>
          <X size={20}/>
        </button>
      </div>
      {/* Barre d'actions : vider / sélectionner */}
      {lines.length > 0 && (
        <div style={{ display:"flex", gap:8, padding:"10px 16px",
          borderBottom:`1px solid ${bord}`, alignItems:"center" }}>
          {!selectMode ? (<>
            <button onClick={() => setSelectMode(true)}
              style={{ flex:1, padding:"7px", borderRadius:8, fontSize:12, fontWeight:600,
                border:`1px solid ${bord}`, background:"none", color:text, cursor:"pointer" }}>
              ✓ Sélectionner
            </button>
            <button onClick={clearAll}
              style={{ flex:1, padding:"7px", borderRadius:8, fontSize:12, fontWeight:600,
                border:`1px solid ${C.danger}44`, background:"none",
                color:C.danger, cursor:"pointer", display:"flex",
                alignItems:"center", justifyContent:"center", gap:5 }}>
              <Trash size={12}/> Vider le panier
            </button>
          </>) : (<>
            <span style={{ fontSize:12, color:text, fontWeight:600 }}>
              {selectedKeys.length} sélectionné{selectedKeys.length>1?"s":""}
            </span>
            <div style={{ flex:1 }}/>
            {selectedKeys.length > 0 && (
              <button onClick={deleteSelected}
                style={{ padding:"7px 12px", borderRadius:8, fontSize:12, fontWeight:700,
                  border:"none", background:C.danger, color:"#fff", cursor:"pointer",
                  display:"flex", alignItems:"center", gap:5 }}>
                <Trash size={12}/> Supprimer
              </button>
            )}
            <button onClick={() => { setSelectMode(false); setSelectedKeys([]); }}
              style={{ padding:"7px 10px", borderRadius:8, fontSize:12, fontWeight:600,
                border:`1px solid ${bord}`, background:"none", color:text, cursor:"pointer" }}>
              Annuler
            </button>
          </>)}
        </div>
      )}
      {!!(cfg?.freeDelivery) && cfg?.showFreeFrom !== false && total >= freeFrom && (
        <div style={{ background:C.ink, color:C.gold, padding:"7px 16px",
          fontSize:12, fontWeight:600, textAlign:"center" }}>
          ✦ Livraison offerte pour cette commande
        </div>
      )}
      <div style={{ flex:1, overflowY:"auto", padding:14 }}>
        {lines.length === 0 ? (
          <div style={{ textAlign:"center", color: dark?C.dMute:"#bbb", marginTop:50 }}>
            <ShoppingBag size={38} strokeWidth={1.2}/>
            <p style={{ marginTop:10, fontSize:13.5 }}>{t.empty}<br/>{t.emptyHint}</p>
          </div>
        ) : lines.map(l => {
          const lPrice = l.discount>0 ? Math.round(l.price*(1-l.discount/100)) : l.price;
          const key = lineKey(l);
          const isSel = selectedKeys.includes(key);
          return (
            <div key={key}
              style={{ display:"flex", gap:10, padding:"10px 0",
                borderBottom:`1px solid ${bord}`, alignItems:"center" }}>
              {selectMode && (
                <button onClick={() => toggleSelectKey(key)}
                  style={{ width:22, height:22, borderRadius:6, flexShrink:0,
                    border:`2px solid ${isSel?C.gold:bord}`,
                    background:isSel?C.gold:"transparent", cursor:"pointer",
                    display:"grid", placeItems:"center", color:C.ink, fontSize:12 }}>
                  {isSel ? "✓" : ""}
                </button>
              )}
              <div style={{ width:58, height:58, borderRadius:9,
                overflow:"hidden", flexShrink:0 }}><Thumb p={l}/></div>
              <div style={{ flex:1 }}>
                <div style={{ fontFamily:"Georgia,serif", fontSize:13,
                  color:text, marginBottom:2 }}>{l.name}</div>
                {l.variant && (
                  <div style={{ fontSize:11, color:C.gold, marginBottom:2,
                    display:"flex", alignItems:"center", gap:4 }}>
                    {l.variant.type==="color" && (
                      <div style={{ width:10, height:10, borderRadius:999,
                        background:l.variant.hex, border:`1px solid ${bord}` }}/>
                    )}
                    {l.variant.label}
                  </div>
                )}
                <div style={{ fontSize:12.5, color:C.gold, fontWeight:700 }}>
                  {fcfa(lPrice)}
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:7, marginTop:5 }}>
                  <div style={{ display:"flex", alignItems:"center",
                    border:`1px solid ${bord}`, borderRadius:7 }}>
                    <button onClick={() => onQty(l.id, l.qty-1, l.variant)}
                      style={stepBtnSm(dark)}><Minus size={11}/></button>
                    <span style={{ width:22, textAlign:"center",
                      fontSize:12, fontWeight:700, color:text }}>{l.qty}</span>
                    <button onClick={() => onQty(l.id, Math.min(l.stock,l.qty+1), l.variant)}
                      style={stepBtnSm(dark)}><Plus size={11}/></button>
                  </div>
                  <button onClick={() => onRemove(l.id, l.variant)}
                    style={{ border:"none", background:"none", cursor:"pointer", color:"#bbb" }}>
                    <Trash size={13}/>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {lines.length > 0 && (
        <div style={{ padding:16, borderTop:`1px solid ${bord}` }}>
          {!!(cfg?.freeDelivery) && cfg?.showFreeFrom !== false && total < freeFrom && (
            <p style={{ fontSize:11, color:C.mute, margin:"0 0 8px" }}>
              Livraison offerte dès {fcfa(freeFrom)}
            </p>
          )}
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:12 }}>
            <span style={{ color: dark?C.dMute:C.mute, fontSize:14 }}>{t.total}</span>
            <span style={{ fontFamily:"Georgia,serif", fontSize:18,
              fontWeight:700, color:text }}>{fcfa(total)}</span>
          </div>
          <button onClick={onCheckout}
            style={{ width:"100%", ...primaryBtn, justifyContent:"center" }}>
            {t.order} <ArrowRight size={15}/>
          </button>
        </div>
      )}
    </aside>
  </>);
}

export { CartDrawer };
