// Admin — onglet Clients
import { useState } from "react";
import { Search, Users } from "lucide-react";
import { CA } from "../config/theme";
import { STATUS_ADMIN_COLORS, STATUS_ADMIN_LABELS } from "../config/status";
import { ABadge } from "./widgets";

/* ──────────────────────────────────────────
   ONGLET CLIENTES
────────────────────────────────────────── */
function AdminClientsTab({ orders, dark }) {
  const text   = dark ? CA.dText : CA.ink;
  const bord   = dark ? CA.dBorder : CA.border;
  const cardBg = dark ? CA.dCard : CA.card;
  const [search, setSearch] = useState("");

  // Agréger les commandes par téléphone
  const clientMap = {};
  orders.forEach(o => {
    const phone = o.customer_phone || o.phone || "—";
    const name  = o.customer_name  || o.name  || "Cliente";
    if (!clientMap[phone]) clientMap[phone] = { phone, name, orders:[], total:0 };
    clientMap[phone].orders.push(o);
    clientMap[phone].total += o.total || 0;
    // Garder le nom le plus récent
    if (o.customer_name || o.name) clientMap[phone].name = o.customer_name || o.name;
  });

  const clients = Object.values(clientMap)
    .sort((a,b) => b.total - a.total);

  const filtered = clients.filter(c => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return c.name.toLowerCase().includes(q) || c.phone.includes(q);
  });

  return (
    <div>
      <div style={{ position:"relative", marginBottom:14 }}>
        <Search size={14} color={dark?CA.dMute:CA.mute}
          style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)" }}/>
        <input value={search} onChange={e=>setSearch(e.target.value)}
          placeholder="Rechercher par nom ou téléphone…"
          style={{ width:"100%", padding:"10px 12px 10px 32px",
            borderRadius:10, border:`1.5px solid ${bord}`,
            background:dark?CA.dCard:"#fff",
            fontSize:"16px", color:text, fontFamily:"inherit" }}/>
      </div>
      <p style={{ fontSize:12, color:dark?CA.dMute:CA.mute, marginBottom:12 }}>
        {filtered.length} client{filtered.length>1?"s":""} · triée par montant total
      </p>
      <div style={{ display:"grid", gap:8 }}>
        {filtered.map((c,i) => (
          <div key={c.phone} style={{ background:cardBg, border:`1px solid ${bord}`,
            borderRadius:13, padding:"14px 16px" }}>
            <div style={{ display:"flex", justifyContent:"space-between",
              alignItems:"flex-start", marginBottom:8 }}>
              <div>
                <div style={{ fontWeight:700, fontSize:14, color:text }}>{c.name}</div>
                <div style={{ fontSize:12, color:dark?CA.dMute:CA.mute }}>📞 {c.phone}</div>
              </div>
              <div style={{ textAlign:"right" }}>
                <div style={{ fontFamily:"Georgia,serif", fontWeight:700,
                  color:CA.gold, fontSize:14 }}>{c.total.toLocaleString("fr-FR")} FCFA</div>
                <div style={{ fontSize:11, color:dark?CA.dMute:CA.mute }}>
                  {c.orders.length} commande{c.orders.length>1?"s":""}
                </div>
              </div>
            </div>
            {/* Dernières commandes */}
            {c.orders.slice(0,3).map((o,j) => (
              <div key={j} style={{ display:"flex", justifyContent:"space-between",
                fontSize:12, color:dark?CA.dMute:CA.mute,
                padding:"5px 0", borderTop:`1px solid ${bord}` }}>
                <span>#{o.id} · {o.date}</span>
                <ABadge color={STATUS_ADMIN_COLORS[o.status]}>
                  {STATUS_ADMIN_LABELS[o.status]}
                </ABadge>
              </div>
            ))}
            {c.orders.length > 3 && (
              <div style={{ fontSize:11, color:CA.gold, marginTop:4 }}>
                +{c.orders.length-3} autre{c.orders.length-3>1?"s":""}…
              </div>
            )}
          </div>
        ))}
        {filtered.length === 0 && (
          <div style={{ textAlign:"center", padding:"40px", color:dark?CA.dMute:"#bbb" }}>
            <Users size={36} strokeWidth={1.2}/>
            <p style={{ marginTop:10, fontSize:14 }}>Aucune cliente trouvée.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export { AdminClientsTab };
