// Admin — onglet Commandes (statuts, livreurs)
import { useState } from "react";
import { ChevronDown, ChevronUp, Search, ShoppingCart, Trash2 as Trash } from "lucide-react";
import { sb } from "../lib/supabase";
import { CA } from "../config/theme";
import { PAYMENT_LABELS, STATUS_ADMIN_COLORS, STATUS_ADMIN_LABELS } from "../config/status";
import { ABadge } from "./widgets";

/* ──────────────────────────────────────────
   ONGLET COMMANDES
────────────────────────────────────────── */
function AdminOrdersTab({ orders, setOrders, trash, setTrash, users, auth, dark }) {
  const [search, setSearch]       = useState("");
  const [filterStatus, setFilter] = useState(0);
  const [showTrash, setShowTrash] = useState(false);
  const text = dark ? CA.dText : CA.ink;
  const bord = dark ? CA.dBorder : CA.border;
  const cardBg = dark ? CA.dCard : CA.card;

  const filtered = orders.filter(o => {
    if (filterStatus===9) {
      if (!(o.items||[]).some(i=>String(i).includes("🕓"))) return false;
    } else if (filterStatus>0 && o.status!==filterStatus) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const matchId    = o.id?.toLowerCase().includes(q);
      const matchName  = o.name?.toLowerCase().includes(q);
      const matchPhone = o.phone?.replace(/\s/g,"").includes(q.replace(/\s/g,""));
      if (!matchId && !matchName && !matchPhone) return false;
    }
    return true;
  });

  const updateStatus = async (id, status) => {
    setOrders(os => os.map(o => o.id===id?{...o,status}:o));
    try { await sb.patch("orders", id, {status}); } catch(e){console.warn(e.message);}
    // Notification WhatsApp automatique à la cliente
    const o = orders.find(x=>x.id===id);
    if (!o) return;
    const phone = o.phone || o.customer_phone || "";
    const name  = o.name  || o.customer_name  || "";
    if (!phone) return;
    const msgs = {
      2: `Bonjour ${name} 👋\n\nVotre commande *#${id}* vient d'être *expédiée* ! 🚚\nElle est en route vers vous.\n\nSuivez votre commande ici : dadas-drop.vercel.app\n\n✦ Dada's Drop`,
      3: `Bonjour ${name} 👋\n\nVotre commande *#${id}* a été *livrée* ! ✅🎉\nNous espérons que vous êtes satisfaite.\n\nLaissez-nous un avis ici : dadas-drop.vercel.app\n\n✦ Dada's Drop`,
      4: `Bonjour ${name} 👋\n\nVotre commande *#${id}* a été *annulée*. ❌\nSi c'est une erreur ou pour toute question, répondez-nous ici.\n\n✦ Dada's Drop`,
    };
    if (msgs[status]) {
      const waPhone = phone.startsWith("226") ? phone : `226${phone}`;
      const label = status===2 ? "Expédiée" : status===3 ? "Livrée" : "Annulée";
      const sendWa = window.confirm(
        `📱 Envoyer une notification WhatsApp à ${name} (${phone}) ?

` +
        `Message : commande ${label}.

` +
        `Cliquez OK pour envoyer, Annuler pour ignorer.`
      );
      if (sendWa) {
        window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(msgs[status])}`, "_blank");
      }
    }
  };

  const assignDelivery = async (id, userId) => {
    const val = userId ? parseInt(userId) : null;
    setOrders(os => os.map(o => o.id===id?{...o,assignedTo:val}:o));
    try { await sb.patch("orders", id, {assigned_to:val}); } catch(e){console.warn(e.message);}
  };

  const deleteOrder = async (id) => {
    if (!window.confirm("Mettre cette commande à la corbeille ?")) return;
    const order = orders.find(o => o.id === id);
    if (!order) return;
    // Déplacer vers la corbeille dans Supabase
    setOrders(os => os.filter(o => o.id !== id));
    setTrash(ts => [...ts, { ...order, deleted_at: new Date().toISOString() }]);
    try {
      await sb.patch("orders", id, { deleted: true, deleted_at: new Date().toISOString() });
    } catch(e) { console.warn(e.message); }
  };

  const restoreOrder = async (id) => {
    const order = trash.find(o => o.id === id);
    if (!order) return;
    setTrash(ts => ts.filter(o => o.id !== id));
    const { deleted_at, deleted, ...restored } = order;
    setOrders(os => [restored, ...os]);
    try {
      await sb.patch("orders", id, { deleted: false, deleted_at: null });
    } catch(e) { console.warn(e.message); }
  };

  const deleteForever = async (id) => {
    if (!window.confirm("⚠️ Supprimer définitivement ? Cette action est irréversible.")) return;
    setTrash(ts => ts.filter(o => o.id !== id));
    try { await sb.del("orders", id); } catch(e){ console.warn(e.message); }
  };

  const exportCSV = () => {
    const rows = [
      ["ID","Client","Téléphone","Ville","Quartier","Articles","Total FCFA","Paiement","Statut","Date"],
      ...orders.map(o => [
        o.id, o.name, o.phone, o.ville, o.quartier||"",
        (o.items||[]).join(" | "), o.total,
        PAYMENT_LABELS[o.payment]||o.payment,
        STATUS_ADMIN_LABELS[o.status]||"", o.date
      ])
    ];
    const csv = rows.map(r => r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(";")).join("\n");
    const blob = new Blob(["\uFEFF"+csv], {type:"text/csv;charset=utf-8;"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `commandes-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  };

  const sendReceipt = (o) => {
    const phone = String(o.phone||o.customer_phone||"").replace(/\D/g,"");
    if (!phone) { window.alert("Pas de numéro de téléphone sur cette commande."); return; }
    const waPhone = phone.startsWith("226") ? phone : `226${phone}`;
    const items = (o.items||[]).map(i=>`• ${i}`).join("\n");
    const msg = `✦ *DADA'S DROP* ✦\n*Bon de commande*\n\nN° : *#${o.id}*\nDate : ${o.date||new Date().toLocaleDateString("fr-FR")}\nClient : ${o.name||o.customer_name||""}\n\n${items}\n\n💰 Total : *${(o.total||0).toLocaleString("fr-FR")} FCFA*\n💳 Paiement : ${PAYMENT_LABELS[o.payment]||o.payment||"—"}\n\nMerci pour votre commande ✦\nDada's Drop · Ouagadougou, Burkina Faso`;
    window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const printBon = (o) => {
    const w = window.open("","_blank","width=620,height=900");
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"/>
    <title>Bon #${o.id}</title>
    <style>
      *{box-sizing:border-box;margin:0;padding:0}
      body{font-family:Georgia,serif;padding:40px;color:#1A1A1A;max-width:620px;margin:auto;font-size:16px}
      .header{text-align:center;margin-bottom:28px}
      h1{font-size:28px;letter-spacing:4px;margin:0 0 4px;font-weight:700}
      .sub{font-size:11px;color:#8A7A6A;letter-spacing:5px;margin:0 0 6px}
      .tagline{font-size:13px;color:#8A7A6A}
      hr{border:none;border-top:1.5px solid #E0D8CC;margin:20px 0}
      .section-title{font-size:11px;font-weight:700;color:#8A7A6A;letter-spacing:2px;text-transform:uppercase;margin-bottom:10px}
      .row{display:flex;justify-content:space-between;align-items:center;margin:8px 0;font-size:15px;gap:12px}
      .lbl{color:#8A7A6A;flex-shrink:0}
      .val{font-weight:600;text-align:right}
      .items{margin:12px 0}
      .item{display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #F0EBE0;font-size:15px}
      .total-block{background:#FAF6EE;border-radius:10px;padding:16px 20px;margin-top:16px;display:flex;justify-content:space-between;align-items:center}
      .total-lbl{font-size:14px;color:#8A7A6A}
      .total-val{font-size:26px;font-weight:700;color:#C9A84C}
      .footer{font-size:12px;color:#8A7A6A;text-align:center;margin-top:24px;line-height:1.6}
      .btns{display:flex;gap:10px;margin-top:20px;flex-wrap:wrap}
      @media print{
        .btns{display:none}
        body{padding:24px}
      }
    </style></head><body>
    <div class="header">
      <h1>DADA'S DROP</h1>
      <p class="sub">✦ BON DE COMMANDE ✦</p>
      <p class="tagline">Collection Premium · Ouagadougou, Burkina Faso</p>
    </div>
    <hr/>
    <p class="section-title">Référence</p>
    <div class="row"><span class="lbl">N° commande</span><span class="val" style="color:#C9A84C;font-size:18px">#${o.id}</span></div>
    <div class="row"><span class="lbl">Date</span><span class="val">${o.date||new Date().toLocaleDateString("fr-FR")}</span></div>
    <hr/>
    <p class="section-title">Client</p>
    <div class="row"><span class="lbl">Nom</span><span class="val">${o.name||o.customer_name}</span></div>
    <div class="row"><span class="lbl">Téléphone</span><span class="val">${o.phone||o.customer_phone}</span></div>
    <div class="row"><span class="lbl">Adresse</span><span class="val">${o.quartier?o.quartier+", ":""}${o.ville||""}</span></div>
    <div class="row"><span class="lbl">Paiement</span><span class="val">${PAYMENT_LABELS[o.payment]||o.payment||""}</span></div>
    <hr/>
    <p class="section-title">Articles commandés</p>
    <div class="items">
      ${(o.items||[]).map(i=>`<div class="item"><span>${i}</span></div>`).join("")}
    </div>
    <div class="total-block">
      <span class="total-lbl">Total à régler</span>
      <span class="total-val">${(o.total||0).toLocaleString("fr-FR")} FCFA</span>
    </div>
    <div class="footer">
      <p>Merci pour votre commande ✦</p>
      <p>Dada's Drop · Ouagadougou, Burkina Faso</p>
    </div>
    <div class="btns">
      <button onclick="window.print()" style="padding:12px 24px;background:#1A1A1A;color:#C9A84C;border:none;border-radius:8px;cursor:pointer;font-size:15px;font-weight:700">
        🖨️ Imprimer / PDF
      </button>
      <button onclick="window.close()" style="padding:12px 20px;background:#fff;color:#1A1A1A;border:1.5px solid #ddd;border-radius:8px;cursor:pointer;font-size:15px">
        ✕ Fermer
      </button>
    </div>
    <p style="text-align:center;font-size:11px;color:#8A7A6A;margin-top:12px">💡 Pour obtenir un PDF : clique « Imprimer / PDF » puis choisis « Enregistrer au format PDF » comme imprimante.</p>
    </body></html>`);
    w.document.close();
  };

  const deliverers = users.filter(u=>u.role==="delivery"&&u.active);

  return (
    <div>
      {/* Recherche + Export sur lignes séparées */}
      <div style={{ marginBottom:8 }}>
        <div style={{ position:"relative" }}>
          <Search size={14} color={dark?CA.dMute:CA.mute}
            style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)" }}/>
          <input value={search} onChange={e=>setSearch(e.target.value)}
            placeholder="Nom, numéro de commande ou téléphone…"
            style={{ width:"100%", padding:"10px 12px 10px 32px",
              borderRadius:10, border:`1.5px solid ${bord}`,
              background:dark?CA.dCard:"#fff",
              fontSize:"16px", color:text, fontFamily:"inherit" }}/>
        </div>
      </div>
      <div style={{ display:"flex", gap:8, marginBottom:10, flexWrap:"wrap", alignItems:"center" }}>
        {[0,1,2,3,4,9].map(s => (
          <button key={s} onClick={() => setFilter(s)}
            style={{ padding:"7px 12px", borderRadius:9, fontSize:12.5, fontWeight:600,
              border:`1.5px solid ${filterStatus===s?CA.gold:bord}`,
              background:filterStatus===s?CA.ink:cardBg,
              color:filterStatus===s?CA.gold:text, cursor:"pointer" }}>
            {s===0?"Toutes":s===9?"🕓 Précomm.":STATUS_ADMIN_LABELS[s]}
          </button>
        ))}
      </div>
      {/* Corbeille + Excel — même ligne, style compact */}
      <div style={{ display:"flex", gap:8, marginBottom:14 }}>
        <button onClick={() => setShowTrash(v=>!v)}
          style={{ flex:1, padding:"8px 12px", borderRadius:9,
            fontSize:12.5, fontWeight:700,
            border:`1.5px solid ${showTrash?CA.danger:bord}`,
            background:showTrash?`${CA.danger}15`:cardBg,
            color:showTrash?CA.danger:dark?CA.dMute:CA.mute,
            cursor:"pointer", display:"flex", alignItems:"center",
            justifyContent:"center", gap:6 }}>
          🗑 {showTrash?"← Retour":trash.length>0?`Corbeille (${trash.length})`:"Corbeille"}
        </button>
        {!showTrash && (
          <button onClick={exportCSV}
            style={{ flex:1, background:CA.success, color:"#fff",
              border:"none", borderRadius:9, padding:"8px 12px",
              cursor:"pointer", fontSize:12.5, fontWeight:700,
              display:"flex", alignItems:"center",
              justifyContent:"center", gap:6 }}>
            📊 Excel
          </button>
        )}
      </div>
      {/* VUE CORBEILLE */}
      {showTrash && (
        <div>
          {trash.length === 0 ? (
            <div style={{ textAlign:"center", padding:"40px 16px",
              color:dark?CA.dMute:"#bbb" }}>
              <span style={{ fontSize:40 }}>🗑</span>
              <p style={{ marginTop:10, fontSize:14 }}>La corbeille est vide.</p>
            </div>
          ) : trash.map(o => (
            <div key={o.id} style={{ background:cardBg,
              border:`1px solid ${CA.danger}44`,
              borderRadius:13, padding:"14px 16px", marginBottom:10,
              opacity:.8 }}>
              <div style={{ display:"flex", justifyContent:"space-between",
                alignItems:"center", marginBottom:6 }}>
                <span style={{ fontFamily:"Georgia,serif", fontWeight:700,
                  color:text }}>#{o.id}</span>
                <span style={{ fontSize:11, color:CA.danger }}>
                  Supprimée le {new Date(o.deletedAt).toLocaleDateString("fr-FR")}
                </span>
              </div>
              <div style={{ fontSize:14, fontWeight:600, color:text, marginBottom:4 }}>
                {o.name||o.customer_name||"Client"}
              </div>
              <div style={{ fontSize:12, color:dark?CA.dMute:CA.mute, marginBottom:8 }}>
                {(o.items||[]).join(", ")} · {(o.total||0).toLocaleString("fr-FR")} FCFA
              </div>
              <div style={{ display:"flex", gap:8 }}>
                <button onClick={() => restoreOrder(o.id)}
                  style={{ flex:1, background:CA.success, color:"#fff",
                    border:"none", borderRadius:8, padding:"8px",
                    cursor:"pointer", fontSize:13, fontWeight:700,
                    display:"flex", alignItems:"center",
                    justifyContent:"center", gap:5 }}>
                  ↩️ Restaurer
                </button>
                <button onClick={() => deleteForever(o.id)}
                  style={{ flex:1, background:"none", color:CA.danger,
                    border:`1px solid ${CA.danger}`, borderRadius:8,
                    padding:"8px", cursor:"pointer", fontSize:13, fontWeight:700,
                    display:"flex", alignItems:"center",
                    justifyContent:"center", gap:5 }}>
                  🗑 Supprimer définitivement
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* LISTE NORMALE */}
      {!showTrash && <div style={{ display:"grid", gap:10 }}>
        {filtered.map(o => (
          <div key={o.id} style={{ background:cardBg, border:`1px solid ${bord}`,
            borderRadius:13, padding:"14px 16px" }}>
            <div style={{ display:"flex", justifyContent:"space-between",
              alignItems:"flex-start", marginBottom:8 }}>
              <div>
                <span style={{ fontFamily:"Georgia,serif", fontWeight:700,
                  color:text, fontSize:14 }}>#{o.id}</span>
                <span style={{ marginLeft:8, fontSize:12,
                  color:dark?CA.dMute:CA.mute }}>{o.date}</span>
              </div>
              <ABadge color={STATUS_ADMIN_COLORS[o.status]}>
                {STATUS_ADMIN_LABELS[o.status]}
              </ABadge>
              {(o.items||[]).some(i=>String(i).includes("🕓")) && (
                <ABadge color={CA.warning}>🕓 Précommande</ABadge>
              )}
            </div>
            <div style={{ fontSize:14, color:text, fontWeight:600, marginBottom:2 }}>
              {o.name || o.customer_name || "Client"}
            </div>
            <div style={{ fontSize:12, color:dark?CA.dMute:CA.mute, marginBottom:2 }}>
              📞 {o.phone||o.customer_phone} · 📍 {o.quartier?`${o.quartier}, `:""}{o.ville}
            </div>
            <div style={{ fontSize:12, color:dark?CA.dMute:CA.mute, marginBottom:6 }}>
              💳 {PAYMENT_LABELS[o.payment]||o.payment}
            </div>
            {(o.items||[]).map((item,i) => (
              <div key={i} style={{ fontSize:12.5, color:text }}>• {item}</div>
            ))}
            <div style={{ marginTop:10, display:"flex",
              justifyContent:"space-between", alignItems:"center",
              flexWrap:"wrap", gap:8 }}>
              <span style={{ fontFamily:"Georgia,serif", fontWeight:700,
                color:CA.gold, fontSize:14 }}>
                {(o.total||0).toLocaleString("fr-FR")} FCFA
              </span>
              {/* Actions */}
              <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                <button onClick={() => printBon(o)}
                  style={{ background:"none", color:dark?CA.dMute:CA.mute,
                    border:`1px solid ${bord}`, borderRadius:8,
                    padding:"6px 10px", cursor:"pointer",
                    fontSize:12, display:"flex", alignItems:"center", gap:4 }}>
                  🖨️ Imprimer / PDF
                </button>
                <button onClick={() => sendReceipt(o)}
                  title="Envoyer le reçu à la cliente sur WhatsApp"
                  style={{ background:"none", color:"#25D366",
                    border:"1px solid #25D36655", borderRadius:8,
                    padding:"6px 10px", cursor:"pointer",
                    fontSize:12, fontWeight:600, display:"flex", alignItems:"center", gap:4 }}>
                  📱 Reçu
                </button>
                {/* Livreur peut changer statut de SES commandes, admin/manager peuvent tout faire */}
              {(auth.role!=="delivery" || o.assignedTo===auth.id) && (<>
                  {/* Bouton statut précédent — seulement admin/manager */}
                  {auth.role!=="delivery" && o.status > 1 && o.status !== 4 && (
                    <button onClick={() => updateStatus(o.id, o.status-1)}
                      title="Revenir au statut précédent"
                      style={{ background:"none", color:CA.mute,
                        border:`1px solid ${bord}`, borderRadius:8,
                        padding:"6px 10px", cursor:"pointer",
                        fontSize:12, fontWeight:600,
                        display:"flex", alignItems:"center", gap:4 }}>
                      <ChevronDown size={12}/> Précédent
                    </button>
                  )}
                  {/* Annuler la commande (statut dédié, distinct de la corbeille) */}
                  {auth.role!=="delivery" && o.status !== 4 && o.status < 3 && (
                    <button onClick={() => {
                        if (window.confirm(`Annuler la commande #${o.id} ?\nElle restera visible avec le statut "Annulée".`))
                          updateStatus(o.id, 4);
                      }}
                      title="Annuler cette commande"
                      style={{ background:"none", color:"#E05030",
                        border:"1px solid #E0503044", borderRadius:8,
                        padding:"6px 10px", cursor:"pointer",
                        fontSize:12, fontWeight:600,
                        display:"flex", alignItems:"center", gap:4 }}>
                      ✕ Annuler
                    </button>
                  )}
                  {/* Rétablir une commande annulée */}
                  {auth.role!=="delivery" && o.status === 4 && (
                    <button onClick={() => updateStatus(o.id, 1)}
                      title="Rétablir cette commande (repasse En préparation)"
                      style={{ background:"none", color:CA.success,
                        border:`1px solid ${CA.success}55`, borderRadius:8,
                        padding:"6px 10px", cursor:"pointer",
                        fontSize:12, fontWeight:600,
                        display:"flex", alignItems:"center", gap:4 }}>
                      ↩ Rétablir
                    </button>
                  )}
                  {/* Bouton avancer statut — tout le monde */}
                  {o.status < 3 && (
                    <button onClick={() => updateStatus(o.id, o.status+1)}
                      style={{ background:CA.ink, color:CA.gold,
                        border:`1px solid ${CA.gold}44`, borderRadius:8,
                        padding:"6px 11px", cursor:"pointer",
                        fontSize:12, fontWeight:600,
                        display:"flex", alignItems:"center", gap:4 }}>
                      <ChevronUp size={12}/>
                      {o.status===1?"Expédiée":"Livrée ✓"}
                    </button>
                  )}
                  {/* Supprimer — seulement admin/manager */}
                  {auth.role!=="delivery" && (
                    <button onClick={() => deleteOrder(o.id)}
                      title="Supprimer cette commande"
                      style={{ background:"none", color:CA.danger,
                        border:`1px solid ${bord}`, borderRadius:8,
                        padding:"6px 10px", cursor:"pointer",
                        display:"flex", alignItems:"center", gap:4,
                        fontSize:12 }}>
                      <Trash size={12}/> Supprimer
                    </button>
                  )}
                </>)}
              </div>
            </div>
            {/* Livreur — seulement si pas encore livré */}
            {auth.role!=="delivery" && deliverers.length>0 && o.status < 3 && (
              <div style={{ marginTop:8 }}>
                <select value={o.assignedTo||""} onChange={e=>assignDelivery(o.id,e.target.value)}
                  style={{ width:"100%", padding:"8px 10px", borderRadius:8,
                    border:`1px solid ${bord}`, background:dark?CA.dCard:"#fff",
                    fontSize:"16px", color:text, fontFamily:"inherit" }}>
                  <option value="">Assigner un livreur…</option>
                  {deliverers.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
                {o.assignedTo && (
                  <div style={{ marginTop:5 }}>
                    <ABadge color={CA.success}>
                      🚴 {users.find(u=>u.id===o.assignedTo)?.name||"Livreur assigné"}
                    </ABadge>
                  </div>
                )}
              </div>
            )}
            {/* Si livré et livreur assigné, juste afficher le nom */}
            {auth.role!=="delivery" && o.status===3 && o.assignedTo && (
              <div style={{ marginTop:8 }}>
                <ABadge color={CA.success}>
                  ✅ Livré par {users.find(u=>u.id===o.assignedTo)?.name||"livreur"}
                </ABadge>
              </div>
            )}
          </div>
        ))}
        {filtered.length===0 && (
          <div style={{ textAlign:"center", padding:"48px 20px",
            color:dark?CA.dMute:"#bbb" }}>
            <ShoppingCart size={36} strokeWidth={1.2}/>
            <p style={{ marginTop:10, fontSize:14 }}>Aucune commande trouvée.</p>
          </div>
        )}
      </div>}
    </div>
  );
}

export { AdminOrdersTab };
