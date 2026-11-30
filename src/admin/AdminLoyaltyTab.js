// Admin — onglet Fidélité
import { useState } from "react";
import { CheckCircle, Save } from "lucide-react";
import { sb } from "../lib/supabase";
import { CA } from "../config/theme";
import { ABadge } from "./widgets";

/* ──────────────────────────────────────────
   ONGLET FIDÉLITÉ
────────────────────────────────────────── */
function AdminLoyaltyTab({ cfg, setCfg, orders, dark }) {
  const text   = dark ? CA.dText : CA.ink;
  const bord   = dark ? CA.dBorder : CA.border;
  const cardBg = dark ? CA.dCard : CA.card;
  const [saved, setSaved] = useState(false);
  const inp = { width:"100%", padding:"9px 11px", borderRadius:9,
    border:`1.5px solid ${bord}`, background:dark?CA.dCard:"#fff",
    fontSize:"16px", color:text, fontFamily:"inherit" };

  // Config fidélité depuis cfg
  const loyalty = cfg.loyalty || { active:false, pointsPer1000:1, pointValue:100, minRedeem:50 };
  const setL = (k,v) => setCfg(c=>({...c, loyalty:{ ...(c.loyalty||loyalty), [k]:v }}));

  // Calculer points par cliente depuis les commandes livrées
  const clientMap2 = {};
  orders.filter(o=>o.status===3).forEach(o=>{
    const phone = o.customer_phone || o.phone || "—";
    const name  = o.customer_name  || o.name  || "";
    const pts = Math.floor((o.total||0) / 1000) * (loyalty.pointsPer1000||1);
    if (!clientMap2[phone]) clientMap2[phone] = { phone, name, pts:0 };
    clientMap2[phone].pts += pts;
    if (name) clientMap2[phone].name = name;
  });
  const topClients = Object.values(clientMap2)
    .sort((a,b)=>b.pts-a.pts).slice(0,10);

  return (
    <div>
      {/* Config */}
      <div style={{ background:cardBg, border:`1px solid ${CA.gold}44`,
        borderRadius:14, padding:"18px", marginBottom:16 }}>
        <div style={{ display:"flex", justifyContent:"space-between",
          alignItems:"center", marginBottom:14 }}>
          <h3 style={{ fontFamily:"Georgia,serif", fontSize:16, color:text, margin:0 }}>
            ⭐ Programme de fidélité
          </h3>
          <label style={{ display:"flex", alignItems:"center", gap:6,
            cursor:"pointer", fontSize:13, color:text }}>
            <input type="checkbox" checked={!!loyalty.active}
              onChange={e=>setL("active",e.target.checked)}/>
            {loyalty.active ? "Actif" : "Inactif"}
          </label>
        </div>
        {loyalty.active && (
          <div style={{ display:"grid", gap:10 }}>
            <label style={{ display:"block" }}>
              <span style={{ fontSize:11.5, fontWeight:600, color:dark?CA.dMute:CA.mute,
                display:"block", marginBottom:3 }}>
                Points gagnés par 1 000 FCFA dépensés
              </span>
              <input style={inp} type="number" min="1"
                value={loyalty.pointsPer1000 ?? ""}
                onChange={e=>setL("pointsPer1000", e.target.value===""?"":parseInt(e.target.value)||1)}/>
            </label>
            <label style={{ display:"block" }}>
              <span style={{ fontSize:11.5, fontWeight:600, color:dark?CA.dMute:CA.mute,
                display:"block", marginBottom:3 }}>
                Valeur d'1 point (en FCFA de réduction)
              </span>
              <input style={inp} type="number" min="1"
                value={loyalty.pointValue ?? ""}
                onChange={e=>setL("pointValue", e.target.value===""?"":parseInt(e.target.value)||100)}/>
            </label>
            <label style={{ display:"block" }}>
              <span style={{ fontSize:11.5, fontWeight:600, color:dark?CA.dMute:CA.mute,
                display:"block", marginBottom:3 }}>
                Points minimum pour utiliser ses points
              </span>
              <input style={inp} type="number" min="1"
                value={loyalty.minRedeem ?? ""}
                onChange={e=>setL("minRedeem", e.target.value===""?"":parseInt(e.target.value)||50)}/>
            </label>
            <div style={{ background:dark?`${CA.gold}0A`:`${CA.gold}08`,
              border:`1px solid ${CA.gold}33`, borderRadius:10,
              padding:"10px 13px", fontSize:12.5, color:text }}>
              💡 Exemple : une cliente dépense 25 000 FCFA → gagne{" "}
              <strong style={{color:CA.gold}}>{Math.floor(25000/1000)*(loyalty.pointsPer1000||1)} points</strong>{" "}
              → valeur : <strong style={{color:CA.gold}}>
                {(Math.floor(25000/1000)*(loyalty.pointsPer1000||1)*(loyalty.pointValue||100)).toLocaleString("fr-FR")} FCFA
              </strong>
            </div>
          </div>
        )}
        <button onClick={async () => {
            try {
              await sb.upsert("announcements", { id:"config",
                data:{ ...cfg, loyalty } });
              setSaved(true);
              setTimeout(() => setSaved(false), 2500);
            } catch(e){console.warn(e.message);}
          }}
          style={{ marginTop:14, background:saved?CA.success:CA.ink,
            color:saved?"#fff":CA.gold,
            border:`1px solid ${saved?CA.success:CA.gold}44`, borderRadius:10,
            padding:"9px 16px", cursor:"pointer", fontSize:13,
            fontWeight:700, display:"flex", alignItems:"center", gap:6,
            transition:"background .3s" }}>
          {saved ? <><CheckCircle size={13}/> Enregistré !</> : <><Save size={13}/> Enregistrer</>}
        </button>
      </div>

      {/* Top client(e)s par points */}
      {loyalty.active && topClients.length > 0 && (
        <div style={{ background:cardBg, border:`1px solid ${bord}`,
          borderRadius:14, padding:"16px" }}>
          <h3 style={{ fontFamily:"Georgia,serif", fontSize:15, color:text, margin:"0 0 12px" }}>
            🏆 Top client(e)s — Points cumulés
          </h3>
          {topClients.map((c,i) => (
            <div key={c.phone} style={{ display:"flex", justifyContent:"space-between",
              alignItems:"center", padding:"9px 0",
              borderBottom:i<topClients.length-1?`1px solid ${bord}`:"none" }}>
              <div>
                <div style={{ fontSize:13, color:text, fontWeight:600 }}>
                  #{i+1} · {c.name || "Client"}
                </div>
                <div style={{ fontSize:11.5, color:dark?CA.dMute:CA.mute }}>
                  📞 {c.phone}
                </div>
              </div>
              <ABadge color={CA.gold}>{c.pts} pts</ABadge>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export { AdminLoyaltyTab };
