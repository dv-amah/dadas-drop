// Admin — onglet Avis
import { useEffect, useState } from "react";
import { Check, Eye, EyeOff, Star, Trash2 as Trash } from "lucide-react";
import { sb } from "../lib/supabase";
import { CA } from "../config/theme";

/* ──────────────────────────────────────────
   ONGLET AVIS
────────────────────────────────────────── */
function AdminReviewsTab({ auth, dark }) {
  const text   = dark ? CA.dText : CA.ink;
  const bord   = dark ? CA.dBorder : CA.border;
  const cardBg = dark ? CA.dCard : CA.card;
  const [reviews, setReviews]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [replyId, setReplyId]   = useState(null);
  const [replyText, setReplyText] = useState("");
  const [filter, setFilter]     = useState("all"); // all | pending | hidden

  useEffect(() => {
    const load = () => {
      sb.get("reviews", "?order=id.desc&limit=200")
        .then(rows => { setReviews(rows||[]); })
        .catch(e => console.warn("reviews:", e.message))
        .finally(() => setLoading(false));
    };
    load();
    const interval = setInterval(load, 8000);
    return () => clearInterval(interval);
  }, []);

  const toggleHidden = async (r) => {
    const updated = { ...r, hidden: !r.hidden };
    setReviews(rs => rs.map(x => x.id===r.id ? updated : x));
    try { await sb.patch("reviews", r.id, { hidden: !r.hidden }); }
    catch(e) { console.warn(e.message); }
  };

  const deleteReview = async (r) => {
    if (!window.confirm(`Supprimer définitivement cet avis sur "${r.product||"?"}" ? Cette action est irréversible.`)) return;
    setReviews(rs => rs.filter(x => x.id!==r.id));
    try { await sb.del("reviews", r.id); }
    catch(e) { console.warn("deleteReview:", e.message); }
  };

  const sendReply = async (r) => {
    if (!replyText.trim()) return;
    const updated = { ...r, reply: replyText.trim(), reply_by: auth.name,
      reply_date: new Date().toISOString().split("T")[0] };
    setReviews(rs => rs.map(x => x.id===r.id ? updated : x));
    try {
      await sb.patch("reviews", r.id, {
        reply: replyText.trim(),
        reply_by: auth.name,
        reply_date: new Date().toISOString().split("T")[0],
      });
    } catch(e) { console.warn(e.message); }
    setReplyId(null); setReplyText("");
  };

  const filtered = reviews.filter(r => {
    if (filter==="hidden")  return r.hidden === true;
    if (filter==="pending") return !r.hidden && !r.reply;
    return r.hidden !== true; // null ou false → visible
  });

  const avgRating = reviews.filter(r=>!r.hidden&&r.stars>0).length
    ? (reviews.filter(r=>!r.hidden&&r.stars>0).reduce((s,r)=>s+(r.stars||0),0)
       / reviews.filter(r=>!r.hidden&&r.stars>0).length).toFixed(1)
    : "—";

  return (
    <div>
      {/* Stats rapides */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",
        gap:10, marginBottom:16 }}>
        {[
          { label:"Total avis",   value:reviews.filter(r=>!r.hidden).length, color:CA.gold },
          { label:"Note moyenne", value:avgRating+" ★",                       color:"#F5A623" },
          { label:"Sans réponse", value:reviews.filter(r=>!r.hidden&&!r.reply).length, color:CA.warning },
          { label:"Masqués",      value:reviews.filter(r=>r.hidden).length,   color:CA.mute },
        ].map(s => (
          <div key={s.label} style={{ background:cardBg, border:`1px solid ${bord}`,
            borderRadius:12, padding:"12px 14px" }}>
            <div style={{ fontFamily:"Georgia,serif", fontSize:20, fontWeight:700,
              color:s.color }}>{s.value}</div>
            <div style={{ fontSize:11, color:dark?CA.dMute:CA.mute, marginTop:2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filtres */}
      <div style={{ display:"flex", gap:7, marginBottom:14, flexWrap:"wrap" }}>
        {[["all","Tous"],["pending","Sans réponse"],["hidden","Masqués"]].map(([k,l]) => (
          <button key={k} onClick={() => setFilter(k)}
            style={{ padding:"7px 13px", borderRadius:9, fontSize:12.5, fontWeight:600,
              border:`1.5px solid ${filter===k?CA.gold:bord}`,
              background:filter===k?CA.ink:cardBg,
              color:filter===k?CA.gold:text, cursor:"pointer" }}>
            {l}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign:"center", padding:32, color:dark?CA.dMute:CA.mute }}>
          Chargement des avis…
        </div>
      ) : filtered.length===0 ? (
        <div style={{ textAlign:"center", padding:"40px 20px",
          color:dark?CA.dMute:"#bbb" }}>
          <Star size={32} strokeWidth={1.2}/>
          <p style={{ marginTop:10, fontSize:13 }}>Aucun avis dans cette catégorie.</p>
        </div>
      ) : filtered.map(r => (
        <div key={r.id} style={{ background:cardBg, border:`1px solid ${r.hidden?bord:CA.gold+"33"}`,
          borderRadius:12, padding:"14px 16px", marginBottom:10,
          opacity:r.hidden?.6:1 }}>
          <div style={{ display:"flex", justifyContent:"space-between",
            alignItems:"flex-start", gap:8, marginBottom:6 }}>
            <div>
              <div style={{ fontWeight:700, fontSize:13.5, color:text, marginBottom:2 }}>
                {r.product||"Article inconnu"}
              </div>
              <div style={{ display:"flex", gap:2, marginBottom:4 }}>
                {[1,2,3,4,5].map(i => (
                  <span key={i} style={{ fontSize:14,
                    color:i<=(r.stars||0)?"#F5A623":"#DDD" }}>★</span>
                ))}
                <span style={{ fontSize:11, color:dark?CA.dMute:CA.mute, marginLeft:5 }}>
                  — commande #{r.order_id}
                </span>
              </div>
              {r.text && (
                <p style={{ fontSize:13, color:dark?CA.dMute:CA.mute,
                  margin:"0 0 6px", lineHeight:1.6, fontStyle:"italic" }}>
                  "{r.text}"
                </p>
              )}
              <div style={{ fontSize:10.5, color:dark?CA.dMute:CA.mute }}>
                📅 {r.date}
              </div>
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:6, flexShrink:0 }}>
              <button onClick={() => toggleHidden(r)}
                title={r.hidden?"Rendre visible":"Masquer cet avis"}
                style={{ padding:"5px 10px", borderRadius:8, fontSize:11.5,
                  fontWeight:600, cursor:"pointer",
                  border:`1px solid ${r.hidden?CA.success:bord}`,
                  background:r.hidden?`${CA.success}15`:"none",
                  color:r.hidden?CA.success:(dark?CA.dMute:CA.mute) }}>
                {r.hidden ? <><Eye size={12}/> Afficher</> : <><EyeOff size={12}/> Masquer</>}
              </button>
              <button onClick={() => deleteReview(r)}
                title="Supprimer définitivement cet avis"
                style={{ padding:"5px 10px", borderRadius:8, fontSize:11.5,
                  fontWeight:600, cursor:"pointer",
                  border:"1px solid #E0503044", background:"none", color:"#E05030",
                  display:"flex", alignItems:"center", gap:4, justifyContent:"center" }}>
                <Trash size={12}/> Supprimer
              </button>
            </div>
          </div>

          {/* Réponse existante */}
          {r.reply && (
            <div style={{ background:dark?`${CA.gold}08`:`${CA.gold}06`,
              border:`1px solid ${CA.gold}33`, borderRadius:9,
              padding:"10px 13px", marginTop:8 }}>
              <div style={{ fontSize:10.5, fontWeight:700, color:CA.gold, marginBottom:4 }}>
                💬 Réponse de {r.reply_by||"l'équipe"} · {r.reply_date||""}
              </div>
              <p style={{ fontSize:13, color:text, margin:0, lineHeight:1.6 }}>{r.reply}</p>
              <button onClick={() => { setReplyId(r.id); setReplyText(r.reply); }}
                style={{ marginTop:6, fontSize:11, color:CA.mute, background:"none",
                  border:"none", cursor:"pointer", textDecoration:"underline" }}>
                Modifier
              </button>
            </div>
          )}

          {/* Formulaire réponse */}
          {replyId===r.id ? (
            <div style={{ marginTop:10 }}>
              <textarea value={replyText}
                onChange={e=>setReplyText(e.target.value)}
                rows={3} placeholder="Votre réponse à cet avis…"
                style={{ width:"100%", padding:"9px 11px", borderRadius:9,
                  border:`1.5px solid ${CA.gold}`,
                  background:dark?CA.dCard:"#fff",
                  fontSize:"16px", color:text, fontFamily:"inherit",
                  resize:"vertical", boxSizing:"border-box" }}/>
              <div style={{ display:"flex", gap:8, marginTop:8 }}>
                <button onClick={() => sendReply(r)}
                  style={{ background:CA.ink, color:CA.gold, border:`1px solid ${CA.gold}44`,
                    borderRadius:9, padding:"8px 14px", cursor:"pointer",
                    fontSize:13, fontWeight:700, display:"flex", alignItems:"center", gap:5 }}>
                  <Check size={13}/> Publier la réponse
                </button>
                <button onClick={() => { setReplyId(null); setReplyText(""); }}
                  style={{ background:"none", color:dark?CA.dMute:CA.mute,
                    border:`1px solid ${bord}`, borderRadius:9,
                    padding:"8px 12px", cursor:"pointer", fontSize:13 }}>
                  Annuler
                </button>
              </div>
            </div>
          ) : !r.reply && (
            <button onClick={() => { setReplyId(r.id); setReplyText(""); }}
              style={{ marginTop:8, display:"inline-flex", alignItems:"center", gap:5,
                background:dark?`${CA.gold}0A`:`${CA.gold}08`,
                border:`1px solid ${CA.gold}33`, borderRadius:8,
                padding:"6px 12px", cursor:"pointer",
                fontSize:12, fontWeight:600, color:CA.gold }}>
              💬 Répondre à cet avis
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export { AdminReviewsTab };
