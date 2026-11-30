// Admin — onglet Équipe (membres, rôles, mots de passe via fonctions serveur)
import { useState } from "react";
import { Check, CheckCircle, Lock, PlusCircle, Save, Trash2 as Trash, X } from "lucide-react";
import { sb } from "../lib/supabase";
import { CA } from "../config/theme";
import { isFounderUser, ROLES } from "./roles";
import { ABadge } from "./widgets";

/* ──────────────────────────────────────────
   ONGLET ÉQUIPE
────────────────────────────────────────── */
function AdminTeamTab({ users, setUsers, auth, dark }) {
  const text   = dark ? CA.dText : CA.ink;
  const bord   = dark ? CA.dBorder : CA.border;
  const cardBg = dark ? CA.dCard : CA.card;
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name:"", email:"", role:"delivery", pwd:"" });
  const [profileUser, setProfileUser] = useState(null); // membre dont on voit la fiche
  const [profileEdit, setProfileEdit] = useState({ email:"", pwd:"", msg:"" });
  const [draggingId, setDraggingId] = useState(null);
  const dragId = useState({ current:null })[0];
  const longPress = useState({ current:null })[0];
  const inp = { width:"100%", padding:"9px 11px", borderRadius:9,
    border:`1.5px solid ${bord}`, background:dark?CA.dCard:"#fff",
    fontSize:"16px", color:text, fontFamily:"inherit" };

  // Drag tactile sur appui long (300ms)
  const handleTouchStart = (e, id) => {
    if (!(isFounderUser(auth) || auth.role==="admin")) return;
    if (isFounderUser(users.find(x=>x.id===id))) return; // fondateurs non déplaçables
    longPress.current = setTimeout(() => {
      dragId.current = id;
      setDraggingId(id);
      if (navigator.vibrate) navigator.vibrate(30);
    }, 350);
  };
  const handleTouchMove = (e) => {
    if (!dragId.current) {
      if (longPress.current) { clearTimeout(longPress.current); longPress.current = null; }
      return;
    }
    const t = e.touches[0];
    const el = document.elementFromPoint(t.clientX, t.clientY);
    const card = el?.closest("[data-uid]");
    if (card) {
      const overId = parseInt(card.getAttribute("data-uid"));
      // Ne jamais déplacer à la place d'un fondateur
      if (overId && !isFounderUser(users.find(x=>x.id===overId)) && overId !== dragId.current) {
        moveUserVisual(dragId.current, overId);
      }
    }
    e.preventDefault();
  };
  const handleTouchEnd = () => {
    if (longPress.current) { clearTimeout(longPress.current); longPress.current = null; }
    if (dragId.current) {
      setUsers(us => {
        us.forEach((u,i) => { sb.rpc("team_update", { p_token:auth.token, p_id:u.id, p_patch:{ sort_order:i } }).catch(()=>{}); });
        return us;
      });
    }
    dragId.current = null;
    setDraggingId(null);
  };

  // Réordonnancement visuel équipe (sans Supabase pendant le drag)
  const moveUserVisual = (fromId, toId) => {
    if (fromId === toId || isFounderUser(users.find(x=>x.id===fromId))) return;
    setUsers(us => {
      const arr = [...us];
      const fromIdx = arr.findIndex(u=>u.id===fromId);
      const toIdx = arr.findIndex(u=>u.id===toId);
      if (fromIdx<0||toIdx<0||isFounderUser(arr[toIdx])) return arr; // places des fondateurs protégées
      const [moved] = arr.splice(fromIdx,1);
      arr.splice(toIdx,0,moved);
      return arr;
    });
  };

  const add = async () => {
    if (!form.name||!form.email||!form.pwd) return;
    if (form.pwd.length < 6) { window.alert("⚠️ Mot de passe trop court (min 6)."); return; }
    const { pwd, ...rest } = form;   // le mot de passe part au serveur, il ne reste pas dans la liste
    const u = { id:Date.now(), ...rest, active:true };
    setUsers(us=>[...us,u]);
    setForm({ name:"", email:"", role:"delivery", pwd:"" }); setShowForm(false);
    try {
      await sb.rpc("team_insert", { p_token:auth.token, p_id:u.id, p_name:u.name, p_email:u.email, p_role:u.role, p_pwd:pwd });
    } catch(e) {
      // refusé par le serveur (email déjà pris, droits…) : on retire la ligne ajoutée
      console.warn("add:", e.message);
      setUsers(us=>us.filter(x=>x.id!==u.id));
      window.alert(e.message.includes("email_deja_utilise") ? "⚠️ Cet email est déjà utilisé." : "⚠️ Ajout impossible.");
    }
  };

  // Ouvrir la fiche profil d'un membre
  const openProfile = (u) => {
    setProfileUser(u);
    setProfileEdit({ email:u.email, pwd:"", msg:"" });
  };
  // Sauvegarder email + mot de passe (réservé à ceux qui peuvent gérer ce membre)
  const saveProfile = async () => {
    if (!profileUser) return;
    const newEmail = profileEdit.email.trim().toLowerCase();
    if (!newEmail.includes("@")) { setProfileEdit(p=>({...p,msg:"⚠️ Email invalide."})); return; }
    // Email déjà utilisé par un autre membre ?
    if (users.some(u => u.id!==profileUser.id && u.email.toLowerCase()===newEmail)) {
      setProfileEdit(p=>({...p,msg:"⚠️ Cet email est déjà utilisé."})); return;
    }
    const patch = { email:newEmail };
    if (profileEdit.pwd.trim()) {
      if (profileEdit.pwd.trim().length < 6) { setProfileEdit(p=>({...p,msg:"⚠️ Mot de passe trop court (min 6)."})); return; }
      patch.pwd = profileEdit.pwd.trim();
    }
    try { await sb.rpc("team_update", { p_token:auth.token, p_id:profileUser.id, p_patch:patch }); }
    catch(e){ console.warn("saveProfile:", e.message); setProfileEdit(p=>({...p,msg:"⚠️ Échec de l'enregistrement."})); return; }
    setUsers(us => us.map(u => u.id===profileUser.id ? {...u, email:newEmail} : u));
    setProfileEdit(p=>({...p, pwd:"", msg:"✅ Enregistré !"}));
    setTimeout(()=>setProfileEdit(p=>({...p,msg:""})), 2500);
  };
  // ─── Règles de permission ───
  // Les fondateurs (David, Oden) sont intouchables par TOUS et ont pouvoir sur tous les autres.
  // Ces règles sont aussi vérifiées côté serveur (fonction team_update).
  // Sinon : on ne peut agir que sur quelqu'un qu'on a soi-même promu (promoted_by===auth.id),
  // ou si la cible n'est pas admin. On ne peut jamais toucher celui qui nous a promu.
  const canManage = (target) => {
    if (isFounderUser(target)) return false;    // fondateurs intouchables
    if (isFounderUser(auth)) return true;       // un fondateur peut tout sur les autres
    if (target.id === auth.id) return false;    // pas soi-même
    if (target.promoted_by === auth.id) return true;  // j'ai promu cette personne
    if (target.role === "admin") return false;  // sinon pas les autres admins
    return true;
  };

  const toggle = async id => {
    if (isFounderUser(users.find(x=>x.id===id))) {
      window.alert("⛔ Le Fondateur ne peut pas être désactivé.");
      return;
    }
    if (id === auth.id) {
      window.alert("⛔ Vous ne pouvez pas désactiver votre propre compte.");
      return;
    }
    const u = users.find(x=>x.id===id);
    if (!u) return;
    if (!canManage(u)) {
      window.alert("⛔ Vous n'avez pas les droits sur ce membre.");
      return;
    }
    // Modèle validé : seul le Fondateur peut désactiver/réactiver un admin
    // (sinon deux admins pourraient se bloquer mutuellement sans solution).
    if (u.role === "admin" && !isFounderUser(auth)) {
      window.alert("⛔ Seul le Fondateur peut désactiver ou réactiver un administrateur.");
      return;
    }
    if (u.active) {
      if (!window.confirm(`Désactiver ${u.name} ? Il ne pourra plus se connecter.`)) return;
    } else {
      if (!window.confirm(`Réactiver ${u.name} ?`)) return;
    }
    setUsers(us=>us.map(x=>x.id===id?{...x,active:!u.active}:x));
    try { await sb.rpc("team_update", { p_token:auth.token, p_id:id, p_patch:{ active:!u.active } }); }
    catch(e){ console.warn(e.message); setUsers(us=>us.map(x=>x.id===id?{...x,active:u.active}:x)); window.alert("⚠️ Modification refusée."); }
  };

  const changeRole = async (id, role) => {
    if (isFounderUser(users.find(x=>x.id===id))) {
      window.alert("⛔ Le rôle du Fondateur ne peut pas être modifié.");
      return;
    }
    const u = users.find(x=>x.id===id);
    if (!u) return;
    if (!canManage(u)) {
      window.alert("⛔ Vous ne pouvez modifier que les membres que vous avez vous-même promus.");
      return;
    }
    if (role==="admin" && !window.confirm(`⚠️ Donner les droits Admin à ce membre ?
Il aura accès à tout le tableau de bord. Vous pourrez le rétrograder car c'est vous qui le promouvez.`)) return;
    // On enregistre qui a promu ce membre (pour la hiérarchie)
    const patch = { role };
    if (role === "admin") patch.promoted_by = auth.id;
    setUsers(us=>us.map(x=>x.id===id?{...x,...patch}:x));
    // promoted_by est enregistré par le serveur lui-même
    try { await sb.rpc("team_update", { p_token:auth.token, p_id:id, p_patch:{ role } }); }
    catch(e){ console.warn(e.message); setUsers(us=>us.map(x=>x.id===id?u:x)); window.alert("⚠️ Modification refusée."); }
  };

  const del = async id => {
    if (isFounderUser(users.find(x=>x.id===id))) {
      window.alert("⛔ Le Fondateur ne peut pas être supprimé.");
      return;
    }
    const u = users.find(x=>x.id===id);
    if (!u) return;
    if (!canManage(u)) {
      window.alert("⛔ Vous n'avez pas les droits sur ce membre.");
      return;
    }
    if (!window.confirm("Supprimer ce membre ?")) return;
    setUsers(us=>us.filter(x=>x.id!==id));
    try { await sb.rpc("team_delete", { p_token:auth.token, p_id:id }); }
    catch(e){ console.warn(e.message); setUsers(us=>[...us,u]); window.alert("⚠️ Suppression refusée."); }
  };

  // Réordonner l'équipe par drag & drop (appui long)
  const moveUser = async (fromId, toId) => {
    const isF = id => isFounderUser(users.find(x=>x.id===id));
    if (fromId === toId || isF(fromId) || isF(toId)) return;
    const arr = [...users];
    const fromIdx = arr.findIndex(u=>u.id===fromId);
    const toIdx = arr.findIndex(u=>u.id===toId);
    if (fromIdx<0 || toIdx<0) return;
    const [moved] = arr.splice(fromIdx, 1);
    arr.splice(toIdx, 0, moved);
    setUsers(arr);
    try {
      await Promise.all(arr.map((u,i) => sb.rpc("team_update", { p_token:auth.token, p_id:u.id, p_patch:{ sort_order: i } })));
    } catch(e){ console.warn("ordre équipe:", e.message); }
  };

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between",
        alignItems:"center", marginBottom:14 }}>
        <span style={{ fontFamily:"Georgia,serif", fontSize:16, color:text }}>
          {users.length} membres
        </span>
        <button onClick={() => setShowForm(v=>!v)}
          style={{ background:CA.ink, color:CA.gold, border:`1px solid ${CA.gold}44`,
            borderRadius:10, padding:"9px 14px", cursor:"pointer",
            fontSize:13, fontWeight:700, display:"flex", alignItems:"center", gap:6 }}>
          <PlusCircle size={14}/> Ajouter
        </button>
      </div>
      {showForm && (
        <div style={{ background:cardBg, border:`1px solid ${CA.gold}44`,
          borderRadius:14, padding:"16px", marginBottom:14 }}>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:10 }}>
            <label style={{ display:"block" }}>
              <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
                display:"block", marginBottom:3 }}>Nom *</span>
              <input style={inp} value={form.name}
                onChange={e=>setForm(f=>({...f,name:e.target.value}))}/>
            </label>
            <label style={{ display:"block" }}>
              <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
                display:"block", marginBottom:3 }}>Email *</span>
              <input style={inp} type="email" value={form.email}
                onChange={e=>setForm(f=>({...f,email:e.target.value}))}/>
            </label>
          </div>
          <label style={{ display:"block", marginBottom:12 }}>
            <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
              display:"block", marginBottom:3 }}>Rôle *</span>
            <select style={inp} value={form.role}
              onChange={e=>setForm(f=>({...f,role:e.target.value}))}>
              <option value="manager">🤵🏽‍♂️ Gestionnaire</option>
              <option value="delivery">🚚 Livreur</option>
            </select>
          </label>
          <label style={{ display:"block", marginBottom:12 }}>
            <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
              display:"block", marginBottom:3 }}>Mot de passe *</span>
            <input style={inp} type="password" value={form.pwd}
              onChange={e=>setForm(f=>({...f,pwd:e.target.value}))}
              placeholder="Au moins 6 caractères"/>
            <span style={{ fontSize:10, color:dark?CA.dMute:CA.mute, marginTop:3, display:"block" }}>
              Min. 6 caractères, difficile à deviner (pas Prénom@dadasdrop)
            </span>
          </label>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={add}
              style={{ background:CA.ink, color:CA.gold, border:`1px solid ${CA.gold}44`,
                borderRadius:10, padding:"9px 14px", cursor:"pointer",
                fontSize:13, fontWeight:700, display:"flex", alignItems:"center", gap:5 }}>
              <Check size={13}/> Ajouter
            </button>
            <button onClick={() => setShowForm(false)}
              style={{ background:"none", color:text, border:`1px solid ${bord}`,
                borderRadius:10, padding:"9px 12px", cursor:"pointer",
                fontSize:13, display:"flex", alignItems:"center", gap:5 }}>
              <X size={13}/> Annuler
            </button>
          </div>
        </div>
      )}
      <div style={{ display:"grid", gap:8, width:"100%", boxSizing:"border-box" }}>
        {users.map(u => {
          const isFounder = isFounderUser(u);
          const manageable = canManage(u);
          return (
          <div key={u.id}
            data-uid={u.id}
            draggable={(isFounderUser(auth) || auth.role==="admin") && !isFounderUser(u)}
            onDragStart={e => { dragId.current = u.id; e.dataTransfer.effectAllowed="move"; }}
            onDragOver={e => { e.preventDefault(); }}
            onDrop={e => { e.preventDefault(); if(dragId.current) moveUser(dragId.current, u.id); dragId.current=null; }}
            onTouchStart={e => handleTouchStart(e, u.id)}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            style={{ background:cardBg,
              border:`1px solid ${isFounder?CA.gold:bord}`,
              borderRadius:12, padding:"13px 14px",
              display:"flex", alignItems:"center", gap:8, opacity:u.active?1:.55,
              boxSizing:"border-box", width:"100%", overflow:"hidden",
              boxShadow:isFounder?`0 0 0 1px ${CA.gold}33`:undefined,
              cursor:(isFounderUser(auth)||auth.role==="admin")?"grab":"default",
              transform:draggingId===u.id?"scale(1.02)":"scale(1)",
              transition:"transform .15s", userSelect:"none", WebkitUserSelect:"none", WebkitTouchCallout:"none" }}>
            <div style={{ width:40,height:40,borderRadius:999,
              background:isFounder?`${CA.gold}33`:`${CA.gold}22`, display:"grid", placeItems:"center",
              fontSize:18, flexShrink:0 }}>
              {isFounder ? "👑" : ROLES[u.role]?.badge||"👤"}
            </div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontWeight:600, fontSize:14, color:text }}>
                {u.name}
              </div>
              <div style={{ fontSize:11.5, color:dark?CA.dMute:CA.mute,
                whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                {u.email}
              </div>
              <ABadge color={isFounder?CA.gold:u.role==="admin"?CA.gold:u.role==="manager"?"#1DC0D4":CA.success}>
                {isFounder ? "✦ Fondateur" : ROLES[u.role]?.label||u.role}
              </ABadge>
            </div>
            <div style={{ display:"flex", gap:5, flexShrink:0 }}>
              {/* Fiche profil — soi-même (changer son mdp) ou membre qu'on gère */}
              {(u.id===auth.id || manageable) && (
                <button onClick={() => openProfile(u)}
                  title="Voir / modifier la fiche"
                  style={{ width:32,height:32,borderRadius:8,
                    border:`1px solid ${bord}`, background:"none",
                    cursor:"pointer",display:"grid",placeItems:"center",
                    color:dark?CA.dMute:CA.mute }}>
                  <Lock size={13}/>
                </button>
              )}
              {/* Changer le rôle — seulement si on a les droits sur ce membre */}
              {!isFounder && manageable && (
                <select value={u.role}
                  onChange={e => changeRole(u.id, e.target.value)}
                  style={{ padding:"4px 4px", borderRadius:8, fontSize:11,
                    border:`1px solid ${bord}`,
                    background:dark?CA.dCard:"#fff",
                    color:text, cursor:"pointer", fontFamily:"inherit",
                    maxWidth:130, flexShrink:1 }}>
                  <option value="delivery">🚚 Livreur</option>
                  <option value="manager">🤵🏽‍♂️ Gestionnaire</option>
                  <option value="admin">👑 Admin</option>
                </select>
              )}
              {/* Activer / désactiver — jamais sur David ni soi-même */}
              {!isFounder && u.id !== auth.id && manageable && (
                <button onClick={() => toggle(u.id)}
                  title={u.active?"Désactiver ce membre":"Réactiver ce membre"}
                  style={{ width:32,height:32,borderRadius:8,
                    border:`1px solid ${u.active?CA.success:CA.danger}`,
                    background:u.active?`${CA.success}11`:`${CA.danger}11`,
                    cursor:"pointer",display:"grid",placeItems:"center",
                    color:u.active?CA.success:CA.danger }}>
                  {u.active?<CheckCircle size={13}/>:<X size={13}/>}
                </button>
              )}
              {/* Supprimer — jamais sur David, seulement non-admin manageable */}
              {!isFounder && u.role!=="admin" && manageable && (
                <button onClick={() => del(u.id)}
                  style={{ width:32,height:32,borderRadius:8,border:`1px solid ${bord}`,
                    background:"none",cursor:"pointer",display:"grid",
                    placeItems:"center",color:CA.danger }}>
                  <Trash size={13}/>
                </button>
              )}
            </div>
          </div>
          );
        })}
      </div>
      {(isFounderUser(auth) || auth.role==="admin") && users.length > 1 && (
        <p style={{ fontSize:11, color:dark?CA.dMute:CA.mute, marginTop:10, textAlign:"center" }}>
          ✦ Maintiens un membre appuyé puis glisse pour réordonner la liste
        </p>
      )}

      {/* ── FICHE PROFIL MEMBRE ── */}
      {profileUser && (() => {
        const isSelf = profileUser.id === auth.id;
        const isFounderProfile = isFounderUser(profileUser);
        const canEditFull = !isSelf && (isFounderUser(auth) || canManage(profileUser)); // admin gère le membre
        // Modèle validé : Fondateur + admins changent leur PROPRE email ;
        // gestionnaires/livreurs doivent passer par un admin.
        const canEditOwnEmail = isSelf && (isFounderUser(auth) || auth.role==="admin");
        const canEditEmail = (canEditFull && !isFounderProfile) || canEditOwnEmail;
        return (
          <div onClick={()=>setProfileUser(null)}
            style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.5)",
              display:"flex", alignItems:"center", justifyContent:"center",
              padding:16, zIndex:3000 }}>
            <div onClick={e=>e.stopPropagation()}
              style={{ background:dark?CA.dCard:"#fff", borderRadius:16,
                padding:22, width:"100%", maxWidth:380, maxHeight:"85vh", overflowY:"auto",
                boxShadow:"0 20px 50px rgba(0,0,0,.3)" }}>
              {/* En-tête */}
              <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:18 }}>
                <div style={{ width:48, height:48, borderRadius:12,
                  background:isFounderProfile?`${CA.gold}33`:`${CA.gold}18`,
                  display:"grid", placeItems:"center", fontSize:20 }}>
                  {isFounderProfile ? "👑" : ROLES[profileUser.role]?.badge || "👤"}
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontFamily:"Georgia,serif", fontSize:17,
                    fontWeight:700, color:text }}>{profileUser.name}</div>
                  <ABadge color={isFounderProfile?CA.gold:profileUser.role==="admin"?CA.gold:profileUser.role==="manager"?"#1DC0D4":CA.success}>
                    {isFounderProfile ? "✦ Fondateur" : ROLES[profileUser.role]?.label||profileUser.role}
                  </ABadge>
                </div>
                <button onClick={()=>setProfileUser(null)}
                  style={{ border:"none", background:"none", cursor:"pointer", color:CA.mute }}>
                  <X size={18}/>
                </button>
              </div>

              {/* Infos lecture seule */}
              <div style={{ fontSize:12.5, color:dark?CA.dMute:CA.mute, marginBottom:16,
                lineHeight:1.7, background:dark?CA.dBorder:CA.creamD,
                borderRadius:10, padding:"10px 12px" }}>
                <div>👤 Rôle : <b style={{color:text}}>{isFounderProfile?"Fondateur":ROLES[profileUser.role]?.label}</b></div>
                {profileUser.promoted_by && (
                  <div>⬆️ Promu par : <b style={{color:text}}>{users.find(x=>x.id===profileUser.promoted_by)?.name || "—"}</b></div>
                )}
                <div>🔌 Statut : <b style={{color:profileUser.active!==false?CA.success:CA.danger}}>
                  {profileUser.active!==false?"Actif":"Désactivé"}</b></div>
              </div>

              {/* Édition email — Fondateur/admin sur membre en dessous, OU lecture seule sinon */}
              <div style={{ marginBottom:14 }}>
                <label style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
                  display:"block", marginBottom:4 }}>Adresse email</label>
                {canEditEmail ? (
                  <input value={profileEdit.email}
                    onChange={e=>setProfileEdit(p=>({...p,email:e.target.value}))}
                    style={inp} type="email"/>
                ) : (
                  <div style={{ ...inp, color:dark?CA.dMute:CA.mute, background:dark?CA.dBorder:CA.creamD }}>
                    {profileUser.email}
                  </div>
                )}
                {isSelf && !canEditOwnEmail && (
                  <p style={{ fontSize:10.5, color:dark?CA.dMute:CA.mute, marginTop:4 }}>
                    Pour changer ton email, demande à un administrateur.
                  </p>
                )}
              </div>

              {/* Édition mot de passe */}
              {(isSelf || canEditFull) && (
                <div style={{ marginBottom:14 }}>
                  <label style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
                    display:"block", marginBottom:4 }}>
                    {isSelf ? "Nouveau mot de passe" : "Mot de passe provisoire"}
                  </label>
                  <input value={profileEdit.pwd}
                    onChange={e=>setProfileEdit(p=>({...p,pwd:e.target.value}))}
                    style={inp} type="text" placeholder="Laisser vide pour ne pas changer"/>
                  {!isSelf && canEditFull && (
                    <p style={{ fontSize:10.5, color:dark?CA.dMute:CA.mute, marginTop:4 }}>
                      Le membre pourra le changer lui-même ensuite depuis sa fiche.
                    </p>
                  )}
                </div>
              )}

              {profileEdit.msg && (
                <p style={{ fontSize:12.5, fontWeight:600, textAlign:"center",
                  color: profileEdit.msg.startsWith("✅")?CA.success:CA.danger,
                  margin:"0 0 12px" }}>{profileEdit.msg}</p>
              )}

              {/* Bouton enregistrer (si on peut éditer qqch) */}
              {(isSelf || (canEditFull && !isFounderProfile)) && (
                <button onClick={saveProfile}
                  style={{ width:"100%", padding:"11px", borderRadius:11,
                    border:"none", background:CA.ink, color:CA.gold,
                    fontSize:14, fontWeight:700, cursor:"pointer",
                    display:"flex", alignItems:"center", justifyContent:"center", gap:7 }}>
                  <Save size={15}/> Enregistrer
                </button>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export { AdminTeamTab };
