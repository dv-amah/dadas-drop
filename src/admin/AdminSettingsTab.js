// Admin — onglet Paramètres (réglages du site, mentions légales, mot de passe)
import { useEffect, useState } from "react";
import { Check, CheckCircle, PlusCircle, Save, Trash2 as Trash, X } from "lucide-react";
import { sb, SB_URL, sbHeaders } from "../lib/supabase";
import { CA, THEMES } from "../config/theme";
import { LEGAL } from "../pages/LegalPage";
import { ABadge } from "./widgets";

/* ──────────────────────────────────────────
   ÉDITEUR PAGES LÉGALES (composant séparé pour éviter useState dans JSX)
────────────────────────────────────────── */
function LegalEditor({ cfg, setCfg, dark, cardBg, bord, text, inp }) {
  // Mapping clé cfg → type LEGAL fallback
  const LEGAL_PAGES = [
    { k:"legalMentions", type:"legal", title:"Mentions légales" },
    { k:"legalCgv",      type:"cgv",   title:"CGV" },
    { k:"legalRgpd",     type:"rgpd",  title:"Confidentialité" },
    { k:"legalSav",      type:"sav",   title:"SAV" },
  ];
  const [legalTab, setLegalTab] = useState(LEGAL_PAGES[0].k);
  const current = LEGAL_PAGES.find(pg => pg.k === legalTab);

  // Sections actuelles : custom si défini, sinon copie du fallback
  const getSections = () => {
    const custom = cfg[legalTab];
    if (Array.isArray(custom) && custom.length > 0) return custom;
    return (LEGAL[current.type]?.content || []).map(s => ({ ...s }));
  };
  const sections = getSections();

  const updateSections = (newSections) => {
    setCfg(c => ({ ...c, [legalTab]: newSections }));
  };
  const setSectionField = (idx, field, value) => {
    const copy = sections.map((s,i) => i===idx ? { ...s, [field]:value } : s);
    updateSections(copy);
  };
  const addSection = () => updateSections([...sections, { h:"", p:"" }]);
  const removeSection = (idx) => updateSections(sections.filter((_,i)=>i!==idx));
  const resetToDefault = () => {
    if (!window.confirm("Réinitialiser cette page au texte par défaut ?")) return;
    setCfg(c => { const n = { ...c }; delete n[legalTab]; return n; });
  };

  return (
    <div style={{ background:cardBg, border:`1px solid ${bord}`, borderRadius:14, padding:"18px" }}>
      <h3 style={{ fontFamily:"Georgia,serif", fontSize:16, color:text, margin:"0 0 14px" }}>⚖️ Pages légales</h3>
      {/* Onglets pages */}
      <div style={{ display:"flex", gap:6, marginBottom:14, overflowX:"auto",
        paddingBottom:4, WebkitOverflowScrolling:"touch" }}>
        {LEGAL_PAGES.map(pg => (
          <button key={pg.k} onClick={() => setLegalTab(pg.k)}
            style={{ padding:"6px 11px", borderRadius:8, fontSize:12, fontWeight:600,
              border:`1.5px solid ${legalTab===pg.k?CA.gold:bord}`,
              background:legalTab===pg.k?CA.ink:cardBg,
              color:legalTab===pg.k?CA.gold:text,
              cursor:"pointer", whiteSpace:"nowrap", flexShrink:0 }}>
            {pg.title}
          </button>
        ))}
      </div>

      {/* Sections éditables */}
      {sections.map((s,idx) => (
        <div key={idx} style={{ border:`1px solid ${bord}`, borderRadius:11,
          padding:"12px", marginBottom:10, background:dark?"#1A1510":"#FAFAF7" }}>
          <div style={{ display:"flex", justifyContent:"space-between",
            alignItems:"center", marginBottom:7 }}>
            <span style={{ fontSize:10.5, fontWeight:700, color:CA.gold }}>
              SECTION {idx+1}
            </span>
            <button onClick={() => removeSection(idx)}
              style={{ width:24, height:24, borderRadius:6, border:`1px solid ${bord}`,
                background:"none", cursor:"pointer", display:"grid",
                placeItems:"center", color:CA.danger }}>
              <Trash size={11}/>
            </button>
          </div>
          <input style={{ ...inp, marginBottom:7, fontWeight:600 }}
            value={s.h||""} placeholder="Titre de la section (ex : Éditeur)"
            onChange={e => setSectionField(idx, "h", e.target.value)}/>
          <textarea style={{ ...inp, resize:"vertical", lineHeight:1.6 }} rows={4}
            value={s.p||""} placeholder="Texte de la section…"
            onChange={e => setSectionField(idx, "p", e.target.value)}/>
        </div>
      ))}

      {/* Boutons ajouter / réinitialiser */}
      <div style={{ display:"flex", gap:8, marginTop:4, flexWrap:"wrap" }}>
        <button onClick={addSection}
          style={{ background:CA.ink, color:CA.gold, border:`1px solid ${CA.gold}44`,
            borderRadius:9, padding:"8px 12px", cursor:"pointer",
            fontSize:12.5, fontWeight:700, display:"flex", alignItems:"center", gap:5 }}>
          <PlusCircle size={13}/> Ajouter une section
        </button>
        <button onClick={resetToDefault}
          style={{ background:"none", color:dark?CA.dMute:CA.mute,
            border:`1px solid ${bord}`, borderRadius:9, padding:"8px 12px",
            cursor:"pointer", fontSize:12.5, fontWeight:600 }}>
          ↺ Réinitialiser
        </button>
      </div>
      <p style={{ fontSize:11, color:dark?CA.dMute:CA.mute, marginTop:10 }}>
        💡 Chaque section = un titre en gras + un texte, comme affiché sur le site.
        N'oubliez pas d'<strong>Enregistrer</strong> en bas de page.
      </p>
    </div>
  );
}

/* ──────────────────────────────────────────
   ONGLET PARAMÈTRES
────────────────────────────────────────── */
function AdminSettingsTab({ cfg, setCfg, promos, setPromos, dark, auth, setAuth, setUsers }) {
  const text   = dark ? CA.dText : CA.ink;
  const bord   = dark ? CA.dBorder : CA.border;
  const cardBg = dark ? CA.dCard : CA.card;
  const [tab, setTab]   = useState("contacts");
  const [saved, setSaved] = useState(false);
  const [pwd, setPwd] = useState({ old:"", new1:"", new2:"", err:"", ok:false });
  const [newPromo, setNewPromo] = useState({ code:"", discount:"", maxUses:"", expiresAt:"" });
  const setC = k => e => setCfg(c=>({...c,[k]:e.target.type==="checkbox"?e.target.checked:e.target.value}));

  // Contacts & Paiement : brouillon local — n'affecte cfg (et donc le site)
  // qu'au clic sur Enregistrer, jamais en tapant.
  const [contactDraft, setContactDraft] = useState({
    whatsapp:    cfg.whatsapp    || "",
    orangeMoney: cfg.orangeMoney || "",
    moovMoney:   cfg.moovMoney   || "",
    wave:        cfg.wave        || "",
  });
  const [contactDirty, setContactDirty] = useState(false);
  // Le numéro WhatsApp doit rester strictement digits (utilisé dans un lien wa.me)
  const setContactWa = e => {
    setContactDraft(d => ({ ...d, whatsapp: e.target.value.replace(/[^\d]/g, "") }));
    setContactDirty(true);
  };
  // Orange/Moov/Wave : chiffres uniquement, espacés par groupes de 2 pour la lisibilité
  const setContactMoney = k => e => {
    const digits = e.target.value.replace(/[^\d]/g, "").slice(0, 12);
    const spaced = digits.replace(/(\d{2})(?=\d)/g, "$1 ");
    setContactDraft(d => ({ ...d, [k]: spaced }));
    setContactDirty(true);
  };
  const inp = { width:"100%", padding:"9px 11px", borderRadius:9,
    border:`1.5px solid ${bord}`, background:dark?CA.dCard:"#fff",
    fontSize:"16px", color:text, fontFamily:"inherit" };

  const save = async () => {
    const finalCfg = contactDirty ? { ...cfg, ...contactDraft } : cfg;
    if (contactDirty) { setCfg(finalCfg); setContactDirty(false); }
    try { await sb.upsert("announcements", {id:"config", data:finalCfg}); } catch(e){console.warn(e.message);}
    setSaved(true); setTimeout(()=>setSaved(false),2500);
  };

  // Auto-save quand le thème saisonnier change (effet instantané côté client)
  const themeFirst = useState({ v:true })[0];
  useEffect(() => {
    if (themeFirst.v) { themeFirst.v = false; return; }
    const id = setTimeout(() => {
      sb.upsert("announcements", { id:"config", data:cfg }).catch(()=>{});
    }, 400);
    return () => clearTimeout(id);
  }, [cfg.theme]);

  const addPromo = async () => {
    if (!newPromo.code||!newPromo.discount) return;
    const code = newPromo.code.toUpperCase().trim();
    if (promos.some(p => p.code === code)) {
      window.alert(`⚠️ Le code "${code}" existe déjà.`);
      return;
    }
    const p = { code, discount:parseInt(newPromo.discount)||0,
      maxUses:parseInt(newPromo.maxUses)||999, uses:0, active:true,
      expiresAt: newPromo.expiresAt || null };
    setPromos(ps=>[...ps,p]);
    setNewPromo({ code:"", discount:"", maxUses:"", expiresAt:"" });
    // Persister dans Supabase avec fallback progressif si colonnes manquantes
    const full = {
      code: p.code, discount: p.discount, type: "percent", value: p.discount,
      max_uses: p.maxUses, uses: 0, active: true, expires_at: p.expiresAt,
    };
    try {
      await sb.post("promos", full);
    } catch(e) {
      console.warn("addPromo full échec:", e.message);
      // Réessayer sans expires_at puis payload minimal
      try {
        const { expires_at, ...noExp } = full;
        await sb.post("promos", noExp);
      } catch(e2) {
        try {
          await sb.post("promos", { code:p.code, discount:p.discount, type:"percent", value:p.discount, uses:0, active:true });
        } catch(e3) {
          window.alert("⚠️ Le code a été créé localement mais n'a pas pu être enregistré. Vérifiez la table promos dans Supabase.");
        }
      }
    }
  };

  const togglePromo = async (code) => {
    const p = promos.find(x=>x.code===code);
    if (!p) return;
    setPromos(ps=>ps.map(x=>x.code===code?{...x,active:!x.active}:x));
    try {
      await fetch(`${SB_URL}/rest/v1/promos?code=eq.${encodeURIComponent(code)}`, {
        method:"PATCH", headers:sbHeaders,
        body: JSON.stringify({ active: !p.active })
      });
    } catch(e){ console.warn("togglePromo:", e.message); }
  };

  const deletePromo = async (code) => {
    if (!window.confirm(`Supprimer le code promo "${code}" ?`)) return;
    setPromos(ps=>ps.filter(x=>x.code!==code));
    try {
      await fetch(`${SB_URL}/rest/v1/promos?code=eq.${encodeURIComponent(code)}`, {
        method:"DELETE", headers:sbHeaders
      });
    } catch(e){ console.warn("deletePromo:", e.message); }
  };

  const changePwd = async () => {
    if (pwd.new1.length < 6)  { setPwd(p=>({...p,err:"Nouveau mot de passe trop court (min 6 caractères)."})); return; }
    if (pwd.new1 !== pwd.new2){ setPwd(p=>({...p,err:"Les mots de passe ne correspondent pas."})); return; }
    // Le serveur vérifie l'ancien mot de passe puis enregistre le nouveau (haché)
    let ok = false;
    try { ok = await sb.rpc("team_change_password", { p_token:auth.token, p_old:pwd.old, p_new:pwd.new1 }); }
    catch(e) { console.warn(e.message); setPwd(p=>({...p,err:"Erreur serveur, réessaie."})); return; }
    if (!ok) { setPwd(p=>({...p,err:"Ancien mot de passe incorrect."})); return; }
    setPwd({ old:"", new1:"", new2:"", err:"", ok:true });
    setTimeout(() => setPwd(p=>({...p,ok:false})), 3000);
  };

  const settingsTabs = [
    { k:"contacts",  label:"📞 Contacts" },
    { k:"livraison", label:"🚚 Livraison" },
    { k:"banniere",  label:"📢 Bannière" },
    { k:"promos",    label:"🎁 Promos" },
    { k:"apparence", label:"🎨 Apparence" },
    { k:"apropos",   label:"📄 À propos" },
    { k:"legal",     label:"⚖️ Pages légales" },
    { k:"securite",  label:"🔐 Sécurité" },
  ];

  return (
    <div>
      {/* Sous-onglets paramètres — scroll horizontal */}
      <div style={{ display:"flex", gap:6, marginBottom:16, overflowX:"auto",
        paddingBottom:4, WebkitOverflowScrolling:"touch" }}>
        {settingsTabs.map(st => (
          <button key={st.k} onClick={() => setTab(st.k)}
            style={{ padding:"7px 12px", borderRadius:9, fontSize:12.5, fontWeight:600,
              border:`1.5px solid ${tab===st.k?CA.gold:bord}`,
              background:tab===st.k?CA.ink:cardBg,
              color:tab===st.k?CA.gold:text,
              cursor:"pointer", whiteSpace:"nowrap", flexShrink:0 }}>
            {st.label}
          </button>
        ))}
      </div>

      {/* CONTACTS */}
      {tab==="contacts" && (
        <div style={{ background:cardBg, border:`1px solid ${bord}`, borderRadius:14, padding:"18px" }}>
          <h3 style={{ fontFamily:"Georgia,serif", fontSize:16, color:text, margin:"0 0 4px" }}>📞 Contacts & Paiement</h3>
          {contactDirty && (
            <p style={{ fontSize:11.5, color:CA.warning, margin:"0 0 12px", fontWeight:600 }}>
              ⚠️ Modifications non enregistrées — clique sur "Enregistrer" en bas pour les appliquer.
            </p>
          )}
          {!contactDirty && <div style={{ marginBottom:14 }}/>}
          <div style={{ display:"grid", gap:10 }}>
            <label style={{ display:"block" }}>
              <span style={{ fontSize:11.5, fontWeight:600, color:dark?CA.dMute:CA.mute,
                display:"block", marginBottom:3 }}>Numéro WhatsApp</span>
              <input style={inp} value={contactDraft.whatsapp} onChange={setContactWa}
                inputMode="numeric" placeholder="Ex : indicatif + numéro, sans espace ni + (22670000000)"/>
              <span style={{ fontSize:10, color:dark?CA.dMute:CA.mute, display:"block", marginTop:3 }}>
                Chiffres uniquement, sans "+" ni espace (indicatif Burkina : 226).
              </span>
            </label>
            {[["orangeMoney","Orange Money"],["moovMoney","Moov Money"],["wave","Wave"]].map(([k,label]) => (
              <label key={k} style={{ display:"block" }}>
                <span style={{ fontSize:11.5, fontWeight:600, color:dark?CA.dMute:CA.mute,
                  display:"block", marginBottom:3 }}>{label}</span>
                <input style={inp} value={contactDraft[k]} onChange={setContactMoney(k)}
                  inputMode="numeric" placeholder="Ex : 70 00 00 00"/>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* LIVRAISON */}
      {tab==="livraison" && (
        <div style={{ background:cardBg, border:`1px solid ${bord}`, borderRadius:14, padding:"18px" }}>
          <h3 style={{ fontFamily:"Georgia,serif", fontSize:16, color:text, margin:"0 0 14px" }}>🚚 Livraison gratuite</h3>

          {/* Toggle livraison gratuite */}
          <label style={{ display:"flex", alignItems:"center", gap:8,
            cursor:"pointer", marginBottom:14, fontSize:13.5, color:text }}>
            <input type="checkbox" checked={cfg.freeDelivery !== false}
              onChange={e => setCfg(c=>({...c, freeDelivery: e.target.checked}))}/>
            Activer la livraison gratuite à partir d'un montant
          </label>

          {/* Seuil + affichage */}
          {cfg.freeDelivery !== false ? (<>
            <label style={{ display:"block", marginBottom:12 }}>
              <span style={{ fontSize:11.5, fontWeight:600, color:dark?CA.dMute:CA.mute, display:"block", marginBottom:3 }}>
                Livraison gratuite à partir de (FCFA)
              </span>
              <input style={inp} type="number" value={cfg.freeFrom||""} onChange={setC("freeFrom")}
                placeholder="Ex : 20000"/>
            </label>
            <label style={{ display:"flex", alignItems:"center", gap:8,
              cursor:"pointer", fontSize:13, color:text }}>
              <input type="checkbox" checked={cfg.showFreeFrom !== false}
                onChange={e => setCfg(c=>({...c, showFreeFrom: e.target.checked}))}/>
              Afficher "Livraison offerte dès X FCFA" dans le panier
            </label>
          </>) : (
            <p style={{ fontSize:12, color:dark?CA.dMute:CA.mute }}>
              La bannière de livraison gratuite ne s'affichera pas.
            </p>
          )}

          {/* Retrait en boutique */}
          <div style={{ borderTop:`1px solid ${bord}`, marginTop:16, paddingTop:16 }}>
            <h3 style={{ fontFamily:"Georgia,serif", fontSize:15, color:text, margin:"0 0 8px" }}>🏪 Retrait en boutique</h3>
            <label style={{ display:"block", marginBottom:6 }}>
              <span style={{ fontSize:11.5, fontWeight:600, color:dark?CA.dMute:CA.mute, display:"block", marginBottom:3 }}>
                Adresse de la boutique
              </span>
              <input style={inp} value={cfg.storeAddress||""} onChange={setC("storeAddress")}
                placeholder="Ex : Ouaga 2000, rue 15.32, en face de…"/>
            </label>
            <p style={{ fontSize:11, color:dark?CA.dMute:CA.mute, lineHeight:1.5, margin:0 }}>
              Quand une cliente choisit « Retrait en boutique » à la commande, cette adresse est ajoutée automatiquement à son message WhatsApp. Laisse vide si tu préfères donner l'adresse toi-même dans la discussion.
            </p>
          </div>
        </div>
      )}

      {/* BANNIÈRE */}
      {tab==="banniere" && (
        <div style={{ background:cardBg, border:`1px solid ${bord}`, borderRadius:14, padding:"18px" }}>
          {/* Photo de fond du header (hero) */}
          <div style={{ marginBottom:18, paddingBottom:16, borderBottom:`1px solid ${bord}` }}>
            <h3 style={{ fontFamily:"Georgia,serif", fontSize:15, color:text, margin:"0 0 8px" }}>🖼 Photo de fond du header</h3>
            <label style={{ display:"block", marginBottom:6 }}>
              <span style={{ fontSize:11.5, fontWeight:600, color:dark?CA.dMute:CA.mute, display:"block", marginBottom:3 }}>
                Lien de l'image (ibb.co, se termine par .jpg ou .png)
              </span>
              <input style={inp} value={cfg.heroBgImg||""} onChange={setC("heroBgImg")}
                placeholder="https://i.ibb.co/…/photo.jpg — vide = fond doré classique"/>
            </label>
            {cfg.heroBgImg && (
              <div style={{ borderRadius:10, overflow:"hidden", height:90, marginBottom:6,
                background:`linear-gradient(135deg, rgba(20,15,8,.72), rgba(20,15,8,.55)), url(${cfg.heroBgImg}) center/cover no-repeat`,
                display:"grid", placeItems:"center" }}>
                <span style={{ color:"#fff", fontFamily:"Georgia,serif", fontSize:13 }}>Aperçu du header ✦</span>
              </div>
            )}
            <p style={{ fontSize:11, color:dark?CA.dMute:CA.mute, lineHeight:1.5, margin:0 }}>
              La photo s'affiche derrière le grand titre de la page d'accueil, avec un voile sombre pour que le texte reste lisible. Change-la quand tu veux, ou vide le champ pour revenir au fond classique.
            </p>
          </div>

          <h3 style={{ fontFamily:"Georgia,serif", fontSize:16, color:text, margin:"0 0 14px" }}>📢 Bannière d'annonce</h3>
          {cfg.bannerActive && cfg.bannerText && (
            <div style={{ background:cfg.bannerColor||CA.gold,
              color:cfg.bannerColor===CA.ink?"#fff":CA.ink,
              padding:"10px 16px", borderRadius:9, fontSize:13,
              fontWeight:600, textAlign:"center", marginBottom:14 }}>
              {cfg.bannerText}
            </div>
          )}
          <label style={{ display:"flex", alignItems:"center", gap:8,
            cursor:"pointer", marginBottom:14, fontSize:14, color:text }}>
            <input type="checkbox" checked={!!cfg.bannerActive} onChange={setC("bannerActive")}/>
            Activer la bannière sur le site
          </label>
          <label style={{ display:"block", marginBottom:12 }}>
            <span style={{ fontSize:11.5, fontWeight:600, color:dark?CA.dMute:CA.mute, display:"block", marginBottom:3 }}>Texte</span>
            <input style={inp} value={cfg.bannerText||""} onChange={setC("bannerText")}
              placeholder="🔥 Promo spéciale…"/>
          </label>
          <label style={{ display:"block" }}>
            <span style={{ fontSize:11.5, fontWeight:600, color:dark?CA.dMute:CA.mute, display:"block", marginBottom:6 }}>Couleur</span>
            <div style={{ display:"flex", gap:10, alignItems:"center", flexWrap:"wrap" }}>
              <input type="color" value={cfg.bannerColor||"#C9A84C"} onChange={setC("bannerColor")}
                style={{ width:42, height:36, borderRadius:8,
                  border:`1px solid ${bord}`, cursor:"pointer", padding:2 }}/>
              {[CA.gold,"#E05030","#1A9E5E","#1DC0D4",CA.ink].map(c => (
                <button key={c} onClick={() => setCfg(cfg=>({...cfg,bannerColor:c}))}
                  style={{ width:26,height:26,borderRadius:999,background:c,
                    border:`3px solid ${cfg.bannerColor===c?"#fff":"transparent"}`,
                    outline:cfg.bannerColor===c?`2px solid ${CA.gold}`:"none",
                    cursor:"pointer" }}/>
              ))}
            </div>
          </label>
        </div>
      )}

      {/* CODES PROMO */}
      {tab==="promos" && (
        <div style={{ background:cardBg, border:`1px solid ${bord}`, borderRadius:14, padding:"18px" }}>
          <h3 style={{ fontFamily:"Georgia,serif", fontSize:16, color:text, margin:"0 0 14px" }}>🎁 Codes promo</h3>
          {/* Créer */}
          <div style={{ background:dark?`${CA.gold}0A`:`${CA.gold}08`,
            border:`1px solid ${CA.gold}33`, borderRadius:10,
            padding:"14px", marginBottom:16 }}>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:8 }}>
              <label style={{ display:"block" }}>
                <span style={{ fontSize:10, fontWeight:600, color:dark?CA.dMute:CA.mute, display:"block", marginBottom:3 }}>Code *</span>
                <input style={inp} value={newPromo.code}
                  onChange={e=>setNewPromo(p=>({...p,code:e.target.value.toUpperCase()}))}
                  placeholder="DADA20"/>
              </label>
              <label style={{ display:"block" }}>
                <span style={{ fontSize:10, fontWeight:600, color:dark?CA.dMute:CA.mute, display:"block", marginBottom:3 }}>% réduction</span>
                <input style={inp} type="number" min="1" max="90"
                  value={newPromo.discount}
                  onChange={e=>setNewPromo(p=>({...p,discount:e.target.value}))}
                  placeholder="20"/>
              </label>
              <label style={{ display:"block" }}>
                <span style={{ fontSize:10, fontWeight:600, color:dark?CA.dMute:CA.mute, display:"block", marginBottom:3 }}>Utilisations max</span>
                <input style={inp} type="number"
                  value={newPromo.maxUses}
                  onChange={e=>setNewPromo(p=>({...p,maxUses:e.target.value}))}
                  placeholder="100"/>
              </label>
              <div style={{ display:"block", minWidth:0 }}>
                <span style={{ fontSize:10, fontWeight:600, color:dark?CA.dMute:CA.mute, display:"block", marginBottom:3 }}>Expire le (optionnel)</span>
                <div style={{ display:"flex", gap:5, alignItems:"center", minWidth:0 }}>
                  <input style={{ ...inp, boxSizing:"border-box", maxWidth:"100%",
                    minWidth:0, flex:1, WebkitAppearance:"none", appearance:"none" }}
                    type="date"
                    value={newPromo.expiresAt||""}
                    onChange={e=>setNewPromo(p=>({...p,expiresAt:e.target.value}))}/>
                  {newPromo.expiresAt && (
                    <button type="button"
                      onClick={(e)=>{ e.preventDefault(); e.stopPropagation(); setNewPromo(p=>({...p,expiresAt:""})); }}
                      title="Retirer la date"
                      style={{ flexShrink:0, width:30, height:34, borderRadius:8,
                        border:`1px solid ${bord}`, background:"none",
                        cursor:"pointer", color:CA.danger, display:"grid",
                        placeItems:"center" }}>
                      <X size={13}/>
                    </button>
                  )}
                </div>
              </div>
            </div>
            <button onClick={addPromo}
              style={{ background:CA.ink, color:CA.gold, border:`1px solid ${CA.gold}44`,
                borderRadius:9, padding:"8px 14px", cursor:"pointer",
                fontSize:13, fontWeight:700, display:"flex", alignItems:"center", gap:5 }}>
              <PlusCircle size={13}/> Créer le code
            </button>
          </div>
          {/* Liste */}
          <div style={{ display:"grid", gap:8 }}>
            {promos.map((p,i) => {
              // Compte à rebours
              let countdown = null;
              if (p.expiresAt) {
                const diff = new Date(p.expiresAt) - new Date();
                if (diff <= 0) {
                  countdown = <span style={{ fontSize:10, color:CA.danger, fontWeight:700 }}>Expiré</span>;
                } else {
                  const days = Math.floor(diff/86400000);
                  const hrs  = Math.floor((diff%86400000)/3600000);
                  countdown = (
                    <span style={{ fontSize:10, color:CA.warning, fontWeight:700 }}>
                      ⏱ {days>0?`${days}j `:""}{hrs}h
                    </span>
                  );
                }
              }
              return (
                <div key={i} style={{ padding:"10px 12px", borderRadius:10,
                  border:`1px solid ${p.active?CA.gold+"44":bord}`,
                  background:p.active?`${CA.gold}08`:"none",
                  opacity:p.active?1:.6 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                    <div style={{ fontFamily:"Georgia,serif", fontWeight:700,
                      color:p.active?CA.gold:text, fontSize:14, flex:1 }}>
                      {p.code}
                    </div>
                    <ABadge color={p.active?CA.success:CA.mute}>
                      {p.active?"Actif":"Inactif"}
                    </ABadge>
                    <span style={{ fontSize:12, color:dark?CA.dMute:CA.mute }}>-{p.discount}%</span>
                    <span style={{ fontSize:11, color:dark?CA.dMute:CA.mute }}>
                      {p.uses}/{p.maxUses} utilisations
                    </span>
                    {countdown}
                    <button onClick={() => togglePromo(p.code)}
                      style={{ width:28,height:28,borderRadius:7,border:`1px solid ${bord}`,
                        background:"none",cursor:"pointer",display:"grid",placeItems:"center",
                        color:p.active?CA.success:CA.mute }}>
                      {p.active?<CheckCircle size={12}/>:<X size={12}/>}
                    </button>
                    <button onClick={() => deletePromo(p.code)}
                      style={{ width:28,height:28,borderRadius:7,border:`1px solid ${bord}`,
                        background:"none",cursor:"pointer",display:"grid",
                        placeItems:"center",color:CA.danger }}>
                      <Trash size={12}/>
                    </button>
                  </div>
                  {p.expiresAt && (
                    <div style={{ fontSize:10.5, color:dark?CA.dMute:CA.mute, marginTop:4 }}>
                      📅 Expire le {new Date(p.expiresAt).toLocaleDateString("fr-FR")}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* APPARENCE */}
      {tab==="apparence" && (
        <div style={{ background:cardBg, border:`1px solid ${bord}`, borderRadius:14, padding:"18px" }}>
          <h3 style={{ fontFamily:"Georgia,serif", fontSize:16, color:text, margin:"0 0 14px" }}>🎨 Apparence du site</h3>

          {/* THÈMES SAISONNIERS */}
          <div style={{ marginBottom:18 }}>
            <div style={{ fontSize:13, fontWeight:700, color:text, marginBottom:4 }}>
              🎭 Thème saisonnier
            </div>
            <p style={{ fontSize:11.5, color:dark?CA.dMute:CA.mute, marginBottom:10, lineHeight:1.5 }}>
              Change l'ambiance du site pour une fête. Le thème "Classique" remet les couleurs d'origine.
            </p>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
              {Object.entries(THEMES).map(([key, th]) => {
                const active = (cfg.theme||"classic") === key;
                return (
                  <button key={key}
                    onClick={()=>setCfg(c=>({...c, theme:key}))}
                    style={{ textAlign:"left", padding:"10px 12px", borderRadius:11,
                      border:`2px solid ${active?th.colorGold:bord}`,
                      background:active?`${th.colorGold}14`:(dark?CA.dCard:"#fff"),
                      cursor:"pointer", transition:"all .15s" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:3 }}>
                      <span style={{ fontSize:15 }}>{th.label.split(" ")[0]}</span>
                      <span style={{ fontSize:12.5, fontWeight:700, color:text }}>
                        {th.label.split(" ").slice(1).join(" ")}
                      </span>
                      {active && <Check size={13} color={th.colorGold} style={{marginLeft:"auto"}}/>}
                    </div>
                    <div style={{ fontSize:10, color:dark?CA.dMute:CA.mute }}>{th.desc}</div>
                    {/* Aperçu couleurs */}
                    <div style={{ display:"flex", gap:4, marginTop:6 }}>
                      <span style={{ width:14, height:14, borderRadius:4, background:th.colorGold }}/>
                      <span style={{ width:14, height:14, borderRadius:4, background:th.colorCream, border:`1px solid ${bord}` }}/>
                      <span style={{ width:14, height:14, borderRadius:4, background:th.colorAccent }}/>
                    </div>
                  </button>
                );
              })}
            </div>
            <p style={{ fontSize:11, color:dark?CA.dMute:CA.mute, marginTop:8 }}>
              ✦ Le thème s'applique côté client en quelques secondes après enregistrement.
            </p>
          </div>

          <div style={{ borderTop:`1px solid ${bord}`, paddingTop:14 }}/>

          <label style={{ display:"block", marginBottom:12 }}>
            <span style={{ fontSize:11.5, fontWeight:600, color:dark?CA.dMute:CA.mute, display:"block", marginBottom:3 }}>Titre hero</span>
            <input style={inp} value={cfg.heroTitle||""} onChange={setC("heroTitle")}/>
          </label>
          <label style={{ display:"block", marginBottom:12 }}>
            <span style={{ fontSize:11.5, fontWeight:600, color:dark?CA.dMute:CA.mute, display:"block", marginBottom:3 }}>Sous-titre hero</span>
            <input style={inp} value={cfg.heroSub||""} onChange={setC("heroSub")}/>
          </label>
          <label style={{ display:"block", marginBottom:12 }}>
            <span style={{ fontSize:11.5, fontWeight:600, color:dark?CA.dMute:CA.mute, display:"block", marginBottom:3 }}>Message WhatsApp flottant</span>
            <textarea style={{ ...inp, resize:"vertical" }} rows={2}
              value={cfg.waMessage||""} onChange={setC("waMessage")}/>
          </label>

          {/* Prévisualisation */}
          <div style={{ background:CA.ink, borderRadius:12, padding:"20px",
            textAlign:"center", marginTop:14 }}>
            <div style={{ fontSize:9, color:cfg.colorGold||CA.gold, letterSpacing:4, marginBottom:8 }}>✦ DADA'S DROP ✦</div>
            <div style={{ fontFamily:"Georgia,serif", fontSize:18, color:"#fff", marginBottom:6 }}>
              {cfg.heroTitle||"L'élégance, livrée chez vous."}
            </div>
            <div style={{ fontSize:12, color:"rgba(255,255,255,.6)" }}>
              {cfg.heroSub||"Sacs & accessoires sélectionnés avec soin, livrés à Ouagadougou."}
            </div>
          </div>

          <p style={{ fontSize:11, color:dark?CA.dMute:CA.mute, marginTop:14 }}>
            🎨 Pour personnaliser les couleurs de base du site en profondeur, rends-toi dans l'onglet <b>Fondateur</b> (réservé aux fondateurs).
          </p>
        </div>
      )}

      {/* SÉCURITÉ */}
      {tab==="securite" && (
        <div style={{ background:cardBg, border:`1px solid ${bord}`, borderRadius:14, padding:"18px" }}>
          <h3 style={{ fontFamily:"Georgia,serif", fontSize:16, color:text, margin:"0 0 14px" }}>🔐 Changer le mot de passe</h3>
          <div style={{ display:"grid", gap:10, marginBottom:14 }}>
            {[
              { key:"old",  label:"Ancien mot de passe",  ph:"••••••••" },
              { key:"new1", label:"Nouveau mot de passe",  ph:"••••••••" },
              { key:"new2", label:"Confirmer le nouveau",  ph:"••••••••" },
            ].map(f => (
              <label key={f.key} style={{ display:"block" }}>
                <span style={{ fontSize:11.5, fontWeight:600, color:dark?CA.dMute:CA.mute,
                  display:"block", marginBottom:3 }}>{f.label}</span>
                <input type="password" style={inp} value={pwd[f.key]}
                  onChange={e=>setPwd(p=>({...p,[f.key]:e.target.value,err:"",ok:false}))}
                  placeholder={f.ph}/>
              </label>
            ))}
          </div>
          {pwd.err && <p style={{ color:CA.danger, fontSize:12.5, margin:"0 0 10px" }}>{pwd.err}</p>}
          {pwd.ok  && <p style={{ color:CA.success, fontSize:12.5, margin:"0 0 10px" }}>✅ Mot de passe mis à jour !</p>}
          <button onClick={changePwd}
            style={{ background:CA.ink, color:CA.gold, border:`1px solid ${CA.gold}44`,
              borderRadius:10, padding:"10px 16px", cursor:"pointer",
              fontSize:13.5, fontWeight:700, display:"flex", alignItems:"center", gap:6 }}>
            <Save size={14}/> Mettre à jour
          </button>
        </div>
      )}

      {/* À PROPOS */}
      {tab==="apropos" && (
        <div style={{ background:cardBg, border:`1px solid ${bord}`, borderRadius:14, padding:"18px" }}>
          <h3 style={{ fontFamily:"Georgia,serif", fontSize:16, color:text, margin:"0 0 14px" }}>📄 Page À propos</h3>
          <div style={{ display:"grid", gap:12 }}>
            <label style={{ display:"block" }}>
              <span style={{ fontSize:11.5, fontWeight:600, color:dark?CA.dMute:CA.mute, display:"block", marginBottom:3 }}>Titre de la boutique</span>
              <input style={inp} value={cfg.aboutTitle||"Dada's Drop"} onChange={setC("aboutTitle")}/>
            </label>
            <label style={{ display:"block" }}>
              <span style={{ fontSize:11.5, fontWeight:600, color:dark?CA.dMute:CA.mute, display:"block", marginBottom:3 }}>Sous-titre</span>
              <input style={inp} value={cfg.aboutSub||"Collection Premium · Ouagadougou, Burkina Faso"} onChange={setC("aboutSub")}/>
            </label>
            <label style={{ display:"block" }}>
              <span style={{ fontSize:11.5, fontWeight:600, color:dark?CA.dMute:CA.mute, display:"block", marginBottom:3 }}>Notre histoire</span>
              <textarea style={{ ...inp, resize:"vertical" }} rows={4}
                value={cfg.aboutStory||"Dada's Drop est née d'une passion pour l'élégance accessible. Nous sélectionnons avec soin des sacs et accessoires de qualité premium, importés pour vous et livrés directement à Ouagadougou."}
                onChange={setC("aboutStory")}/>
            </label>
          </div>
        </div>
      )}

      {/* PAGES LÉGALES */}
      {tab==="legal" && (
        <LegalEditor cfg={cfg} setCfg={setCfg} dark={dark} cardBg={cardBg} bord={bord} text={text} inp={inp}/>
      )}

      {/* Bouton Save global */}
      <button onClick={save}
        style={{ marginTop:16, background:saved?CA.success:CA.ink,
          color:saved?"#fff":CA.gold,
          border:`1px solid ${saved?CA.success:CA.gold}44`, borderRadius:11,
          padding:"12px 20px", cursor:"pointer", fontSize:14, fontWeight:700,
          display:"flex", alignItems:"center", gap:8, transition:"background .3s" }}>
        {saved?<><CheckCircle size={16}/> Enregistré !</>:<><Save size={16}/> Enregistrer</>}
      </button>
    </div>
  );
}

export { LegalEditor, AdminSettingsTab };
