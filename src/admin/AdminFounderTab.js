// Admin — onglet Fondateur (protégé par PIN)
import { useEffect, useState } from "react";
import { sb } from "../lib/supabase";
import { CA } from "../config/theme";

/* ──────────────────────────────────────────
   ONGLET FONDATEUR (réservé aux fondateurs, protégé par PIN)
────────────────────────────────────────── */
function AdminFounderTab({ cfg, setCfg, dark, auth }) {
  const text   = dark ? CA.dText : CA.ink;
  const bord   = dark ? CA.dBorder : CA.border;
  const cardBg = dark ? CA.dCard : CA.card;
  const inp = { width:"100%", padding:"9px 11px", borderRadius:9,
    border:`1.5px solid ${bord}`, background:dark?CA.dCard:"#fff",
    fontSize:"16px", color:text, fontFamily:"inherit" };

  // Sauvegarde auto dans Supabase quand cfg change (debounce léger) — effet instantané
  const firstRun = useState({ v:true })[0];
  useEffect(() => {
    if (firstRun.v) { firstRun.v = false; return; }
    const id = setTimeout(() => {
      sb.upsert("announcements", { id:"config", data:cfg }).catch(()=>{});
    }, 500);
    return () => clearTimeout(id);
  }, [cfg.maintenance, cfg.maintenanceMsg, cfg.theme, cfg.colorGold,
      cfg.colorCream, cfg.colorInk, cfg.colorAccent, cfg.founderPin]);

  const hasPin = !!(cfg.founderPin && cfg.founderPin.length >= 4);
  const [unlocked, setUnlocked] = useState(!hasPin); // si pas de PIN, déverrouillé d'office
  const [pinInput, setPinInput] = useState("");
  const [pinErr, setPinErr] = useState(false);
  const [newPin, setNewPin] = useState("");
  const [saved, setSaved] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotPwd, setForgotPwd] = useState("");
  const [forgotNewPin, setForgotNewPin] = useState("");
  const [forgotErr, setForgotErr] = useState("");

  const flashSaved = () => { setSaved(true); setTimeout(()=>setSaved(false), 2000); };
  const tryUnlock = () => {
    if (pinInput === cfg.founderPin) { setUnlocked(true); setPinErr(false); }
    else { setPinErr(true); }
  };
  const resetPinViaPassword = async () => {
    setForgotErr("");
    let ok = false;
    try { ok = await sb.rpc("team_check_password", { p_token:auth?.token, p_pwd:forgotPwd }); }
    catch(e) { console.warn(e.message); }
    if (!ok) { setForgotErr("Mot de passe de connexion incorrect."); return; }
    if (!/^[0-9]{4,6}$/.test(forgotNewPin)) { setForgotErr("Le PIN doit contenir 4 à 6 chiffres."); return; }
    setCfg(c => ({ ...c, founderPin: forgotNewPin }));
    setUnlocked(true);
    setForgotOpen(false); setForgotPwd(""); setForgotNewPin("");
  };

  // ── Écran verrouillé : demande le PIN ──
  if (hasPin && !unlocked) {
    return (
      <div style={{ background:cardBg, border:`1px solid ${bord}`, borderRadius:14,
        padding:"28px 20px", maxWidth:360, margin:"0 auto", textAlign:"center" }}>
        <div style={{ fontSize:40, marginBottom:12 }}>🔐</div>
        <h3 style={{ fontFamily:"Georgia,serif", fontSize:18, color:text, margin:"0 0 6px" }}>
          Espace Fondateur
        </h3>
        <p style={{ fontSize:12.5, color:dark?CA.dMute:CA.mute, margin:"0 0 18px" }}>
          Entre ton code PIN secret pour accéder aux réglages sensibles.
        </p>
        <input type="password" inputMode="numeric" value={pinInput}
          onChange={e=>{ setPinInput(e.target.value); setPinErr(false); }}
          onKeyDown={e=>e.key==="Enter"&&tryUnlock()}
          placeholder="••••"
          style={{ ...inp, textAlign:"center", letterSpacing:8, fontSize:22,
            marginBottom:10, borderColor:pinErr?CA.danger:bord }}/>
        {pinErr && <p style={{ fontSize:12, color:CA.danger, margin:"0 0 10px" }}>Code incorrect.</p>}
        <button onClick={tryUnlock}
          style={{ width:"100%", padding:"11px", borderRadius:11, border:"none",
            background:CA.ink, color:CA.gold, fontSize:14, fontWeight:700, cursor:"pointer" }}>
          Déverrouiller
        </button>

        {!forgotOpen ? (
          <button onClick={()=>setForgotOpen(true)}
            style={{ marginTop:14, background:"none", border:"none", cursor:"pointer",
              fontSize:12, color:dark?CA.dMute:CA.mute, textDecoration:"underline" }}>
            PIN oublié ?
          </button>
        ) : (
          <div style={{ marginTop:16, paddingTop:16, borderTop:`1px solid ${bord}`, textAlign:"left" }}>
            <p style={{ fontSize:11.5, color:dark?CA.dMute:CA.mute, marginBottom:10 }}>
              Confirme ton <b>mot de passe de connexion</b> (celui utilisé pour te connecter à l'admin) pour définir un nouveau PIN.
            </p>
            <input type="password" placeholder="Mot de passe de connexion" value={forgotPwd}
              onChange={e=>{setForgotPwd(e.target.value); setForgotErr("");}}
              style={{ ...inp, marginBottom:8 }}/>
            <input type="text" inputMode="numeric" placeholder="Nouveau PIN (4 à 6 chiffres)" value={forgotNewPin}
              onChange={e=>{setForgotNewPin(e.target.value.replace(/\D/g,"")); setForgotErr("");}}
              style={{ ...inp, marginBottom:8, textAlign:"center", letterSpacing:4 }}/>
            {forgotErr && <p style={{ fontSize:11.5, color:CA.danger, margin:"0 0 8px" }}>{forgotErr}</p>}
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={resetPinViaPassword}
                style={{ flex:1, padding:"9px", borderRadius:9, border:"none",
                  background:CA.ink, color:CA.gold, fontSize:12.5, fontWeight:700, cursor:"pointer" }}>
                Définir ce PIN
              </button>
              <button onClick={()=>{setForgotOpen(false);setForgotErr("");setForgotPwd("");setForgotNewPin("");}}
                style={{ padding:"9px 12px", borderRadius:9, border:`1px solid ${bord}`,
                  background:"none", color:dark?CA.dMute:CA.mute, fontSize:12.5, cursor:"pointer" }}>
                Annuler
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── Contenu déverrouillé ──
  return (
    <div style={{ display:"grid", gap:16 }}>
      <div style={{ background:`linear-gradient(135deg,${CA.gold}18,${CA.gold}05)`,
        border:`1px solid ${CA.gold}44`, borderRadius:14, padding:"16px 18px" }}>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <span style={{ fontSize:22 }}>👑</span>
          <div>
            <h3 style={{ fontFamily:"Georgia,serif", fontSize:17, color:CA.gold, margin:0 }}>
              Espace Fondateur
            </h3>
            <p style={{ fontSize:11.5, color:dark?CA.dMute:CA.mute, margin:"2px 0 0" }}>
              Réglages réservés à David — toi seul y as accès.
            </p>
          </div>
        </div>
      </div>

      {/* MODE MAINTENANCE */}
      <div style={{ background:cardBg, border:`1px solid ${bord}`, borderRadius:14, padding:"18px" }}>
        <h3 style={{ fontFamily:"Georgia,serif", fontSize:15, color:text, margin:"0 0 6px" }}>
          🚧 Mode maintenance
        </h3>
        <p style={{ fontSize:12, color:dark?CA.dMute:CA.mute, margin:"0 0 12px", lineHeight:1.5 }}>
          Ferme temporairement la boutique. Les clients verront un message d'attente au lieu du catalogue.
        </p>
        <label style={{ display:"flex", alignItems:"center", gap:10, cursor:"pointer",
          padding:"10px 12px", borderRadius:10, marginBottom:12,
          background: cfg.maintenance?`${CA.danger}11`:(dark?CA.dBorder:CA.creamD),
          border:`1px solid ${cfg.maintenance?CA.danger+"44":bord}` }}>
          <input type="checkbox" checked={!!cfg.maintenance}
            onChange={e=>{ setCfg(c=>({...c, maintenance:e.target.checked})); flashSaved(); }}/>
          <span style={{ fontSize:13.5, fontWeight:600, color: cfg.maintenance?CA.danger:text }}>
            {cfg.maintenance ? "🔴 Boutique FERMÉE" : "🟢 Boutique ouverte"}
          </span>
        </label>
        <label style={{ display:"block" }}>
          <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute, display:"block", marginBottom:4 }}>
            Message affiché aux clients
          </span>
          <textarea style={{ ...inp, resize:"vertical" }} rows={2}
            value={cfg.maintenanceMsg||""}
            onChange={e=>setCfg(c=>({...c, maintenanceMsg:e.target.value}))}/>
        </label>
      </div>

      {/* COULEURS PROFONDES */}
      <div style={{ background:cardBg, border:`1px solid ${bord}`, borderRadius:14, padding:"18px" }}>
        <h3 style={{ fontFamily:"Georgia,serif", fontSize:15, color:text, margin:"0 0 6px" }}>
          🎨 Couleurs profondes du site
        </h3>
        <p style={{ fontSize:12, color:dark?CA.dMute:CA.mute, margin:"0 0 14px", lineHeight:1.5 }}>
          Personnalise les couleurs de base. Attention : ces réglages touchent tout le site. Utilise "Réinitialiser" pour revenir aux couleurs d'origine.
        </p>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
          {[
            { k:"colorGold",   label:"Doré (accents)",   def:"#C9A84C" },
            { k:"colorCream",  label:"Fond crème",        def:"#FAF6EE" },
            { k:"colorInk",    label:"Texte / foncé",     def:"#1A1A1A" },
            { k:"colorAccent", label:"Accent secondaire", def:"#1DC0D4" },
          ].map(col => (
            <label key={col.k} style={{ display:"block" }}>
              <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
                display:"block", marginBottom:5 }}>{col.label}</span>
              <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                <input type="color" value={cfg[col.k]||col.def}
                  onChange={e=>setCfg(c=>({...c,[col.k]:e.target.value, theme:"classic"}))}
                  style={{ width:40, height:34, borderRadius:8, border:`1px solid ${bord}`,
                    cursor:"pointer", padding:2, flexShrink:0 }}/>
                <span style={{ fontSize:11, color:dark?CA.dMute:CA.mute,
                  fontFamily:"monospace" }}>{cfg[col.k]||col.def}</span>
              </div>
            </label>
          ))}
        </div>
        <button onClick={()=>{
            setCfg(c=>({...c, colorGold:"#C9A84C", colorCream:"#FAF6EE",
              colorInk:"#1A1A1A", colorAccent:"#1DC0D4", theme:"classic" }));
            flashSaved();
          }}
          style={{ marginTop:14, width:"100%", padding:"10px", borderRadius:10,
            border:`1px solid ${bord}`, background:"none", color:text,
            fontSize:13, fontWeight:600, cursor:"pointer",
            display:"flex", alignItems:"center", justifyContent:"center", gap:7 }}>
          ↺ Réinitialiser les couleurs d'origine
        </button>
        <p style={{ fontSize:10.5, color:dark?CA.dMute:CA.mute, marginTop:8, textAlign:"center" }}>
          ⚠️ Modifier une couleur désactive le thème saisonnier en cours.
        </p>
      </div>

      {/* CODE PIN FONDATEUR */}
      <div style={{ background:cardBg, border:`1px solid ${bord}`, borderRadius:14, padding:"18px" }}>
        <h3 style={{ fontFamily:"Georgia,serif", fontSize:15, color:text, margin:"0 0 6px" }}>
          🔐 Code PIN Fondateur
        </h3>
        <p style={{ fontSize:12, color:dark?CA.dMute:CA.mute, margin:"0 0 12px", lineHeight:1.5 }}>
          {hasPin
            ? "Un PIN protège déjà cet espace. Tu peux le changer ci-dessous."
            : "Définis un code PIN (min. 4 chiffres) pour protéger cet espace Fondateur."}
        </p>
        <div style={{ display:"flex", gap:8 }}>
          <input type="text" inputMode="numeric" value={newPin}
            onChange={e=>setNewPin(e.target.value.replace(/\D/g,""))}
            placeholder={hasPin?"Nouveau PIN":"Choisir un PIN"}
            style={{ ...inp, flex:1, letterSpacing:4 }}/>
          <button onClick={()=>{
              if (newPin.length < 4) { window.alert("Le PIN doit faire au moins 4 chiffres."); return; }
              setCfg(c=>({...c, founderPin:newPin}));
              setNewPin(""); flashSaved();
            }}
            style={{ padding:"0 16px", borderRadius:10, border:"none",
              background:CA.ink, color:CA.gold, fontSize:13, fontWeight:700, cursor:"pointer" }}>
            {hasPin?"Changer":"Définir"}
          </button>
        </div>
        {hasPin && (
          <button onClick={()=>{
              if (window.confirm("Retirer le code PIN ? L'espace Fondateur ne sera plus protégé.")) {
                setCfg(c=>({...c, founderPin:""})); flashSaved();
              }
            }}
            style={{ marginTop:10, fontSize:11.5, color:CA.danger, background:"none",
              border:"none", cursor:"pointer", textDecoration:"underline", padding:0 }}>
            Retirer le PIN
          </button>
        )}
      </div>

      {saved && (
        <div style={{ position:"fixed", bottom:24, left:"50%", transform:"translateX(-50%)",
          background:CA.success, color:"#fff", padding:"10px 20px", borderRadius:99,
          fontSize:13, fontWeight:700, zIndex:5000, boxShadow:"0 8px 24px rgba(0,0,0,.2)" }}>
          ✅ Enregistré !
        </div>
      )}
    </div>
  );
}

export { AdminFounderTab };
