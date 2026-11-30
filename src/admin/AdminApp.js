// Admin : connexion, navigation entre onglets, chargement des données
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, BarChart2, Bell, Eye, EyeOff, Heart, Lock, LogOut, Moon, Package, Settings, ShoppingBag, ShoppingCart, Star, Sun, Tag, TrendingUp, Users, X } from "lucide-react";
import { sb } from "../lib/supabase";
import { darkenHex, timeAgo } from "../lib/utils";
import { CA, THEMES } from "../config/theme";
import { STATUS_ADMIN_COLORS, STATUS_ADMIN_LABELS } from "../config/status";
import { LogoDD } from "../components/common";
import { ThemeAnimation, ThemeGarland } from "../components/ThemeEffects";
import { INIT_USERS, isFounderUser, ROLES } from "./roles";
import { ABadge, AStatCard } from "./widgets";
import { AdminOrdersTab } from "./AdminOrdersTab";
import { AdminProductsTab } from "./AdminProductsTab";
import { AdminCatsTab } from "./AdminCatsTab";
import { AdminTeamTab } from "./AdminTeamTab";
import { AdminSettingsTab } from "./AdminSettingsTab";
import { AdminReviewsTab } from "./AdminReviewsTab";
import { AdminClientsTab } from "./AdminClientsTab";
import { AdminLoyaltyTab } from "./AdminLoyaltyTab";
import { AdminFounderTab } from "./AdminFounderTab";

/* ════════════════════════════════════════════
   🏢 ADMIN APP — layout mobile-first complet
════════════════════════════════════════════ */
/* ──────────────────────────────────────────
   ADMIN APP PRINCIPALE
────────────────────────────────────────── */
function AdminApp({ products, setProducts, cats, setCats, cfg, setCfg,
  promos, setPromos, dark, setDark, onGoHome }) {

  const [auth, setAuth]   = useState(null);
  const [email, setEmail] = useState("");
  const [pass, setPass]   = useState("");
  const [showPw, setShowPw] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [tab, setTab]     = useState("overview");
  const [orders, setOrders] = useState([]);
  const [trash, setTrash]   = useState([]);
  const [users, setUsers]   = useState(INIT_USERS);
  const [notifs, setNotifs] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [dismissedStock, setDismissedStock] = useState(() => {
    try { return JSON.parse(localStorage.getItem("dd_dismissed_stock")) || []; } catch { return []; }
  }); // produits dont la notif stock a été rejetée
  const [notifTrash, setNotifTrash] = useState(() => {
    try { return JSON.parse(localStorage.getItem("dd_notif_trash")) || []; } catch { return []; }
  });         // corbeille des notifications
  const [showNotifTrash, setShowNotifTrash] = useState(false);
  const dismissedPendingSig = useRef((() => {
    try { return localStorage.getItem("dd_dismissed_pending") || null; } catch { return null; }
  })()); // signature de la notif "commandes en attente" rejetée

  // Persistance des rejets/corbeille : sans ça, un rechargement de page
  // faisait revenir des notifications déjà supprimées.
  useEffect(() => {
    try {
      localStorage.setItem("dd_dismissed_stock", JSON.stringify(dismissedStock));
      localStorage.setItem("dd_notif_trash", JSON.stringify(notifTrash.slice(0, 50)));
      localStorage.setItem("dd_dismissed_pending", dismissedPendingSig.current || "");
    } catch (e) {}
  }, [dismissedStock, notifTrash]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // Notif "commandes en attente" : UNE seule (id stable), mise à jour au lieu
  // d'être dupliquée, et qui ne revient pas après suppression tant que rien
  // de nouveau n'arrive (signature = liste des commandes en attente).
  const upsertPendingNotif = useCallback((allOrders) => {
    const pending = allOrders.filter(o => o.status===1 && !o.deleted);
    const sig = pending.map(o => o.id).sort().join("|");
    setNotifs(ns => {
      const others = ns.filter(n => n.id !== "pending-orders");
      const existing = ns.find(n => n.id === "pending-orders");
      if (!pending.length) return existing ? others : ns;
      if (dismissedPendingSig.current === sig) return existing ? others : ns;
      if (existing && existing.sig === sig) return ns;
      return [{ id:"pending-orders", sig,
        msg:`📦 ${pending.length} commande${pending.length>1?"s":""} en attente de traitement`,
        time:new Date().toISOString(), read:false }, ...others];
    });
  }, []);

  // Suppression d'une notif → corbeille (+ mémorise le rejet pour ne pas la recréer)
  const trashNotif = useCallback((n) => {
    if (n.stockProductId) setDismissedStock(ds => [...ds, n.stockProductId]);
    if (n.id === "pending-orders") dismissedPendingSig.current = n.sig || null;
    setNotifTrash(ts => [{...n, deletedAt: Date.now()}, ...ts].slice(0, 50));
    setNotifs(ns => ns.filter(x => x.id !== n.id));
  }, []);

  // Restaurer une notif depuis la corbeille
  const restoreNotif = useCallback((n) => {
    setNotifTrash(ts => ts.filter(x => !(x.id === n.id && x.deletedAt === n.deletedAt)));
    if (n.stockProductId) setDismissedStock(ds => ds.filter(id => id !== n.stockProductId));
    if (n.id === "pending-orders") dismissedPendingSig.current = null;
    setNotifs(ns => ns.some(x => x.id === n.id) ? ns : [{...n, read:true}, ...ns]);
  }, []);

  const bg     = dark ? CA.dBg    : CA.cream;
  const text   = dark ? CA.dText  : CA.ink;
  const bord   = dark ? CA.dBorder: CA.border;
  const cardBg = dark ? CA.dCard  : CA.card;
  const unread = notifs.filter(n=>!n.read).length;
  // Préférence personnelle : couper les animations/guirlande décoratives
  // CÔTÉ ADMIN uniquement (le site client garde toujours l'effet).
  // Utile pour se concentrer — ne se synchronise pas entre membres.
  const [adminFxOff, setAdminFxOff] = useState(() => {
    try { return localStorage.getItem("dd_admin_fx_off") === "1"; } catch { return false; }
  });
  const toggleAdminFx = () => {
    setAdminFxOff(v => {
      try { localStorage.setItem("dd_admin_fx_off", (!v) ? "1" : "0"); } catch(e){}
      return !v;
    });
  };

  // Thème saisonnier : décore aussi l'admin (fond teinté, guirlande, animation)
  const adminTheme = (cfg?.theme && cfg.theme !== "classic") ? THEMES[cfg.theme] : null;
  const themedBg = adminTheme
    ? (dark ? (adminTheme.darkUI ? adminTheme.colorCream : darkenHex(adminTheme.colorAccent)) : adminTheme.colorCream)
    : bg;

  // Fond appliqué à la PAGE ENTIÈRE (corrige le mode sombre "rectangle" côté admin)
  useEffect(() => {
    document.body.style.background = themedBg;
    return () => { document.body.style.background = ""; };
  }, [themedBg]);

  // Stock faible → notifs auto + suppression si stock corrigé
  useEffect(() => {
    const lowStock = products.filter(p=>p.stock>0&&p.stock<=5);
    const okStock  = products.filter(p=>p.stock>5);
    // Si un produit repasse au-dessus de 5, on le retire des "rejetés" (il pourra re-notifier plus tard)
    setDismissedStock(ds => ds.filter(id => !okStock.some(p => p.id === id)));
    setNotifs(ns => {
      let updated = ns.filter(n => {
        if (!n.msg.includes("Stock faible")) return true;
        return !okStock.some(p => n.msg.includes(p.name));
      });
      const existing = updated.map(n=>n.msg);
      const newNotifs = lowStock
        .filter(p=>!existing.some(m=>m.includes(p.name)))
        .filter(p=>!dismissedStock.includes(p.id)) // ne pas recréer si déjà rejeté
        .map(p=>({ id:Date.now()+p.id, stockProductId:p.id,
          msg:`⚠️ Stock faible : ${p.name} (${p.stock} restant${p.stock>1?"s":""})`,
          time:new Date().toISOString(), read:false }));
      return [...updated, ...newNotifs];
    });
  }, [products, dismissedStock]);

  // Charger membres équipe depuis Supabase
  useEffect(() => {
    if (!auth) return;
    sb.rpc("team_list", { p_token:auth.token })
      .then(rows => {
        if (rows?.length > 0) {
          setUsers(rows.map(u => ({ ...u, active: u.active ?? true })));
        }
      }).catch(e => console.warn("team_list:", e.message));
  }, [auth]);

  // REALTIME — surveiller les changements de rôle en temps réel
  useEffect(() => {
    if (!auth) return;

    // Polling toutes les 3 secondes pour vérifier si le rôle a changé
    const checkRole = setInterval(async () => {
      try {
        const current = await sb.rpc("team_me", { p_token:auth.token });
        if (!current) return;

        // Session expirée ou fermée → retour à l'écran de connexion
        if (current.session === false) {
          clearInterval(checkRole);
          window.alert("⏱️ Session expirée, reconnecte-toi.");
          logout();
          return;
        }

        // Les fondateurs sont intouchables — jamais déconnectés par le polling
        if (isFounderUser(auth)) return;

        // Compte désactivé → déconnexion forcée
        if (current.active === false) {
          clearInterval(checkRole);
          window.alert("⛔ Votre compte a été désactivé. Vous allez être déconnecté.");
          logout();
          return;
        }

        // Rôle modifié → mettre à jour auth en direct (hausse OU baisse)
        const roleLevel = { delivery:1, manager:2, admin:3 };
        if (roleLevel[current.role] !== roleLevel[auth.role]) {
          const isUp = roleLevel[current.role] > roleLevel[auth.role];
          setAuth(a => ({...a, role: current.role}));
          if (!isUp) setTab("orders");
          const roleLabel = ROLES[current.role]?.label || current.role;
          setNotifs(ns => [{
            id:Date.now(),
            msg: isUp
              ? `🎉 Félicitations ! Vous êtes maintenant ${roleLabel}. De nouveaux droits vous ont été accordés.`
              : `⚠️ Votre rôle a changé → ${roleLabel}. Vos droits ont été mis à jour.`,
            time:new Date().toISOString(), read:false
          }, ...ns]);
          return;
        }
      } catch(e) { console.warn("Realtime check:", e.message); }
    }, 3000); // toutes les 3 secondes

    return () => clearInterval(checkRole);
  }, [auth]);

  // Rafraîchissement auto commandes toutes les 30s
  useEffect(() => {
    if (!auth) return;
    const interval = setInterval(() => {
      sb.get("orders", "?order=created_at.desc&limit=100")
        .then(rows => {
          if (rows?.length > 0) {
            const all = rows.map(o => ({
              ...o,
              name:  o.customer_name  || o.name  || "Client",
              phone: o.customer_phone || o.phone || "",
              date:  o.created_at ? o.created_at.split("T")[0] : o.date || "",
              assignedTo: o.assigned_to ?? o.assignedTo ?? null,
            }));
            // Séparer commandes actives et corbeille
            setOrders(all.filter(o => !o.deleted));
            setTrash(all.filter(o => o.deleted));
            upsertPendingNotif(all);
          }
        }).catch(e => console.warn(e.message));
    // 5s pour le livreur (quasi instantané), 30s pour les autres
    }, auth?.role === "delivery" ? 5000 : 15000);
    return () => clearInterval(interval);
  }, [auth]);

  // Charger commandes depuis Supabase
  useEffect(() => {
    if (!auth) return;
    setLoadingOrders(true);
    sb.get("orders", "?order=created_at.desc&limit=100")
      .then(rows => {
        if (rows?.length>0) {
          const all = rows.map(o => ({
            ...o,
            name:  o.customer_name  || o.name  || "Client",
            phone: o.customer_phone || o.phone || "",
            date:  o.created_at ? o.created_at.split("T")[0] : o.date || "",
            assignedTo: o.assigned_to ?? o.assignedTo ?? null,
          }));
          setOrders(all.filter(o => !o.deleted));
          setTrash(all.filter(o => o.deleted));
          // Notif commandes en attente — une seule, mise à jour
          upsertPendingNotif(all);
        } else {
          setOrders([]);
          setTrash([]);
        }
      })
      .catch(e=>console.warn("Supabase orders:",e.message))
      .finally(()=>setLoadingOrders(false));
  }, [auth]);

  // Sync produits admin toutes les 20s (vues, stock, etc.) + au retour sur l'onglet
  useEffect(() => {
    if (!auth) return;
    const normalize = rows => rows.map(p => ({
      ...p,
      isNew:    p.is_new    ?? p.isNew    ?? false,
      isBest:   p.is_best   ?? p.isBest   ?? false,
      isPinned: p.is_pinned ?? p.isPinned ?? false,
      isHidden: p.is_hidden ?? p.isHidden ?? false,
      desc:     p.description ?? p.desc   ?? "",
              descEn:   p.description_en ?? p.descEn ?? "",
      imgs:     p.imgs || [], accent: p.accent || [],
      variants: p.variants || [], rating: p.rating || 0,
      ratingCount: p.rating_count || 0,
      isPreorder: p.is_preorder ?? false,
    }));
    const refreshProducts = () => {
      sb.get("products", `?trashed_at=is.null&order=id.asc`)
        .then(rows => { if (rows?.length) setProducts(normalize(rows)); })
        .catch(()=>{});
    };
    const iv = setInterval(refreshProducts, 20000);
    const onVis = () => { if (document.visibilityState === "visible") refreshProducts(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(iv); document.removeEventListener("visibilitychange", onVis); };
  }, [auth]);

  const login = async () => {
    // Le serveur vérifie email + mot de passe (verify_login) et renvoie le membre avec un jeton de session.
    // Plus de liste locale de secours : sans réponse du serveur, pas de connexion.
    try {
      const u = await sb.rpc("verify_login", { p_email:email.trim(), p_pwd:pass });
      if (u && u.token) {
        setAuth(u);
        setWrong(false);
        if (u.role==="delivery") setTab("orders");
        return;
      }
    } catch(e) { console.warn("Login Supabase:", e.message); }
    setWrong(true);
  };
  const logout = () => {
    if (auth?.token) sb.rpc("team_logout", { p_token:auth.token }).catch(()=>{});
    setAuth(null); setEmail(""); setPass(""); setTab("overview");
  };

  const can = action => {
    if (!auth) return false;
    if (auth.role==="admin") return true;
    if (auth.role==="manager") return ["view_orders","edit_orders","add_product","view_stats"].includes(action);
    if (auth.role==="delivery") return ["view_my_orders"].includes(action);
    return false;
  };

  /* ── LOGIN ── */
  if (!auth) return (
    <div style={{ minHeight:"100vh", background:bg, display:"flex",
      alignItems:"center", justifyContent:"center", padding:"20px 16px" }}>
      <div style={{ maxWidth:380, width:"100%", background:cardBg,
        borderRadius:20, padding:"28px 24px",
        boxShadow:"0 24px 56px rgba(0,0,0,.15)",
        border:`1px solid ${bord}`,
        boxSizing:"border-box", overflow:"hidden" }}>
        <div style={{ textAlign:"center", marginBottom:24 }}>
          <LogoDD size={60}/>
          <h1 style={{ fontFamily:"Georgia,serif", fontSize:20, color:text, margin:"14px 0 4px" }}>
            Dada's Drop
          </h1>
          <p style={{ fontSize:12, color:dark?CA.dMute:CA.mute, margin:0, letterSpacing:.5 }}>
            ESPACE ADMINISTRATION
          </p>
        </div>
        <label style={{ display:"block", marginBottom:14 }}>
          <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
            display:"block", marginBottom:6, letterSpacing:.3 }}>
            ADRESSE EMAIL
          </span>
          <input value={email} onChange={e=>setEmail(e.target.value)}
            placeholder="email@dadasdrop.com" type="email"
            style={{ width:"100%", padding:"12px 14px", borderRadius:10,
              border:`1.5px solid ${wrong?"#E05030":bord}`,
              background:dark?CA.dCard:"#fff",
              fontSize:"16px", color:text, fontFamily:"inherit",
              boxSizing:"border-box" }}
            onKeyDown={e=>e.key==="Enter"&&login()}/>
        </label>
        <label style={{ display:"block", marginBottom:14, position:"relative" }}>
          <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
            display:"block", marginBottom:6, letterSpacing:.3 }}>
            MOT DE PASSE
          </span>
          <div style={{ position:"relative" }}>
            <input value={pass} onChange={e=>setPass(e.target.value)}
              type={showPw?"text":"password"} placeholder="••••••••"
              style={{ width:"100%", padding:"12px 44px 12px 14px", borderRadius:10,
                border:`1.5px solid ${wrong?"#E05030":bord}`,
                background:dark?CA.dCard:"#fff",
                fontSize:"16px", color:text, fontFamily:"inherit",
                boxSizing:"border-box" }}
              onKeyDown={e=>e.key==="Enter"&&login()}/>
            <button onClick={()=>setShowPw(v=>!v)}
              style={{ position:"absolute", right:12, top:"50%",
                transform:"translateY(-50%)", border:"none",
                background:"none", cursor:"pointer", color:dark?CA.dMute:CA.mute,
                display:"flex", alignItems:"center" }}>
              {showPw?<EyeOff size={17}/>:<Eye size={17}/>}
            </button>
          </div>
        </label>
        {wrong && (
          <div style={{ display:"flex", alignItems:"center", gap:6,
            color:CA.danger, fontSize:12.5, marginBottom:8 }}>
            <AlertCircle size={13}/> Email ou mot de passe incorrect.
          </div>
        )}
        <button onClick={login}
          style={{ width:"100%", padding:"13px", background:CA.ink, color:CA.gold,
            border:`1px solid ${CA.gold}44`, borderRadius:11, fontWeight:700,
            fontSize:15, cursor:"pointer", marginTop:8,
            display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
          <Lock size={16}/> Accéder au tableau de bord
        </button>
        <button onClick={onGoHome}
          style={{ width:"100%", padding:"10px", background:"none",
            color:dark?CA.dMute:CA.mute, border:"none", borderRadius:11,
            fontWeight:500, fontSize:13, cursor:"pointer", marginTop:8,
            display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
          <ArrowLeft size={13}/> Retour au site
        </button>
        <p style={{ textAlign:"center", fontSize:11,
          color:dark?CA.dMute:"#bbb", marginTop:14 }}>
          Accès réservé à l'équipe Dada's Drop
        </p>
      </div>
    </div>
  );

  /* ── TABLEAU DE BORD ── */
  const myOrders = auth.role==="delivery"
    ? orders.filter(o=>o.assignedTo===auth.id) : orders;
  const totalRev = orders.filter(o=>o.status===3).reduce((s,o)=>s+(o.total||0),0);
  const pending  = orders.filter(o=>o.status===1).length;
  const lowStock = products.filter(p=>p.stock<=5);

  const tabs = [
    ...(auth.role!=="delivery" && can("view_stats") ? [{ key:"overview", icon:<BarChart2 size={14}/>, label:"Bilan" }] : []),
    { key:"orders", icon:<ShoppingCart size={14}/>, label:auth.role==="delivery"?"Livraisons":"Commandes" },
    ...(can("add_product") ? [{ key:"products", icon:<ShoppingBag size={14}/>, label:"Produits" }] : []),
    ...(auth.role!=="delivery" ? [{ key:"reviews", icon:<Star size={14}/>, label:"Avis" }] : []),
    ...(auth.role!=="delivery" ? [{ key:"clients", icon:<Heart size={14}/>, label:"Clientèle" }] : []),
    ...(auth.role==="admin"?[
      { key:"loyalty",  icon:<Tag size={14}/>,      label:"Fidélité" },
      { key:"cats",     icon:<Tag size={14}/>,      label:"Catégories" },
      { key:"team",     icon:<Users size={14}/>,    label:"Équipe" },
      { key:"settings", icon:<Settings size={14}/>, label:"Paramètres" },
    ]:[]),
    // Onglet Fondateur — réservé aux fondateurs
    ...(isFounderUser(auth) ? [{ key:"founder", icon:<Lock size={14}/>, label:"Fondateur" }] : []),
  ];

  return (
    <div style={{ minHeight:"100vh", background:themedBg,
      fontFamily:"'Helvetica Neue',Arial,sans-serif" }}>
      <style>{`
        *{box-sizing:border-box}
        input,textarea,select{font-family:inherit}
        @supports(-webkit-touch-callout:none){input,textarea,select{font-size:16px!important}}
        input:focus,textarea:focus,select:focus{outline:none;border-color:${CA.gold}!important}
        ::-webkit-scrollbar{width:4px}
        ::-webkit-scrollbar-thumb{background:${CA.gold}44;border-radius:99px}
      `}</style>

      {/* Déco du thème saisonnier côté admin aussi (coupable via le bouton ✨) */}
      {!adminFxOff && <ThemeAnimation theme={cfg?.theme || "classic"} />}
      {!adminFxOff && <ThemeGarland theme={cfg?.theme || "classic"} />}

      {/* TOPBAR — compact mobile */}
      <header style={{ background:CA.ink, borderBottom:`1px solid ${CA.gold}33`,
        padding:"0 14px", height:54,
        display:"flex", alignItems:"center", justifyContent:"space-between",
        position:"sticky", top:0, zIndex:50 }}>
        {/* Gauche — logo */}
        <div style={{ display:"flex", alignItems:"center", gap:9, minWidth:0 }}>
          <LogoDD size={30}/>
          <div style={{ minWidth:0 }}>
            <div style={{ fontFamily:"Georgia,serif", fontSize:12, fontWeight:700,
              color:"#fff", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
              DADA'S DROP
            </div>
            <div style={{ fontSize:9, color:CA.gold, letterSpacing:1 }}>ADMINISTRATION</div>
          </div>
        </div>
        {/* Droite — notifs + user + déco */}
        <div style={{ display:"flex", alignItems:"center", gap:8, flexShrink:0 }}>
          {/* Notifs */}
          <div style={{ position:"relative" }}>
            <button onClick={() => setNotifOpen(v=>!v)}
              style={{ border:"none", background:"none", cursor:"pointer",
                color:"#fff", padding:4, position:"relative" }}>
              <Bell size={18}/>
              {unread>0 && <span style={{ position:"absolute", top:-1, right:-1,
                background:CA.danger, color:"#fff", fontSize:9, fontWeight:800,
                width:15, height:15, borderRadius:999,
                display:"grid", placeItems:"center" }}>{unread}</span>}
            </button>
            {notifOpen && (<>
              <div onClick={() => setNotifOpen(false)}
                style={{ position:"fixed", inset:0, zIndex:99 }}/>
              <div style={{
                position:"fixed",
                top:58, right:10,
                width:"min(300px,calc(100vw - 20px))",
                background:cardBg, border:`1px solid ${bord}`,
                borderRadius:14, boxShadow:"0 12px 32px rgba(0,0,0,.3)",
                zIndex:100, overflow:"hidden" }}>
                <div style={{ padding:"10px 14px",
                  borderBottom:`1px solid ${bord}`,
                  display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  <span style={{ fontWeight:700, fontSize:13, color:text }}>
                    {showNotifTrash ? `🗑 Corbeille (${notifTrash.length})` : <>Notifications {unread>0 && `(${unread})`}</>}
                  </span>
                  <div style={{ display:"flex", gap:8 }}>
                    {!showNotifTrash && unread > 0 && (
                      <button onClick={() => setNotifs(n=>n.map(x=>({...x,read:true})))}
                        style={{ border:"none", background:"none", cursor:"pointer",
                          color:CA.gold, fontSize:11, fontWeight:600 }}>Tout lire</button>
                    )}
                    {!showNotifTrash && notifs.some(n=>n.read) && (
                      <button onClick={() => {
                          setNotifs(n => {
                            const read = n.filter(x=>x.read);
                            const readStock = read.filter(x=>x.stockProductId).map(x=>x.stockProductId);
                            if (readStock.length) setDismissedStock(ds => [...ds, ...readStock]);
                            const pend = read.find(x=>x.id==="pending-orders");
                            if (pend) dismissedPendingSig.current = pend.sig || null;
                            if (read.length) setNotifTrash(ts => [...read.map(x=>({...x, deletedAt:Date.now()})), ...ts].slice(0,50));
                            return n.filter(x=>!x.read);
                          });
                        }}
                        style={{ border:"none", background:"none", cursor:"pointer",
                          color:CA.danger, fontSize:11, fontWeight:600 }}>Effacer lues</button>
                    )}
                    {showNotifTrash && notifTrash.length > 0 && (
                      <button onClick={() => setNotifTrash([])}
                        style={{ border:"none", background:"none", cursor:"pointer",
                          color:CA.danger, fontSize:11, fontWeight:600 }}>Vider</button>
                    )}
                    <button onClick={() => setShowNotifTrash(v=>!v)}
                      title={showNotifTrash?"Retour aux notifications":"Corbeille des notifications"}
                      style={{ border:"none", background:"none", cursor:"pointer",
                        color:showNotifTrash?CA.gold:CA.mute, fontSize:11, fontWeight:600 }}>
                      {showNotifTrash ? "← Retour" : `🗑${notifTrash.length>0?` ${notifTrash.length}`:""}`}
                    </button>
                  </div>
                </div>
                <div style={{ maxHeight:"60vh", overflowY:"auto" }}>
                  {showNotifTrash ? (
                    notifTrash.length === 0 ? (
                      <div style={{ padding:"24px 16px", textAlign:"center",
                        color:CA.mute, fontSize:12.5 }}>
                        🗑<p style={{ marginTop:8 }}>Corbeille vide</p>
                      </div>
                    ) : notifTrash.map((n,i) => (
                      <div key={`${n.id}-${n.deletedAt}-${i}`}
                        style={{ padding:"10px 14px", borderBottom:`1px solid ${bord}`,
                          display:"flex", alignItems:"flex-start", gap:8, opacity:.85 }}>
                        <div style={{ flex:1 }}>
                          <div style={{ fontSize:12.5, color:text }}>{n.msg}</div>
                          <div style={{ fontSize:10.5, color:CA.mute, marginTop:2 }}>{timeAgo(n.time)}</div>
                        </div>
                        <button onClick={() => restoreNotif(n)}
                          title="Restaurer cette notification"
                          style={{ flexShrink:0, border:`1px solid ${bord}`, background:"none",
                            borderRadius:6, cursor:"pointer", color:CA.gold, padding:"3px 8px",
                            fontSize:11, fontWeight:600 }}>
                          ↩
                        </button>
                      </div>
                    ))
                  ) : notifs.length === 0 ? (
                    <div style={{ padding:"24px 16px", textAlign:"center",
                      color:CA.mute, fontSize:12.5 }}>
                      <Bell size={28} strokeWidth={1.3} style={{ opacity:.4 }}/>
                      <p style={{ marginTop:8 }}>Aucune notification</p>
                    </div>
                  ) : notifs.map(n => (
                    <div key={n.id}
                      style={{ padding:"10px 14px",
                        borderBottom:`1px solid ${bord}`,
                        background:n.read?"transparent":`${CA.gold}0A`,
                        display:"flex", alignItems:"flex-start", gap:8 }}>
                      <div style={{ flex:1, cursor:"pointer" }}
                        onClick={() => setNotifs(ns => ns.map(x => x.id===n.id ? {...x,read:true} : x))}>
                        <div style={{ display:"flex", alignItems:"flex-start", gap:6 }}>
                          {!n.read && <div style={{ width:7, height:7, borderRadius:999,
                            background:CA.gold, flexShrink:0, marginTop:5 }}/>}
                          <div style={{ fontSize:12.5, color:text, fontWeight:n.read?400:600, flex:1 }}>
                            {n.msg}
                          </div>
                        </div>
                        <div style={{ fontSize:10.5, color:CA.mute, marginTop:2,
                          marginLeft:n.read?0:13 }}>{timeAgo(n.time)}</div>
                      </div>
                      <button onClick={() => trashNotif(n)}
                        title="Supprimer"
                        style={{ flexShrink:0, border:"none", background:"none",
                          cursor:"pointer", color:CA.mute, padding:2 }}>
                        <X size={13}/>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>)}
          </div>
          {/* User */}
          <div style={{ textAlign:"right" }}>
            <div style={{ fontSize:12, color:"#fff", fontWeight:600,
              whiteSpace:"nowrap" }}>
              {auth.name.split(" ")[0]}
            </div>
            <div style={{ fontSize:9.5, color:CA.gold, whiteSpace:"nowrap" }}>
              {isFounderUser(auth) ? "👑 ✦ Fondateur" : `${ROLES[auth.role]?.badge} ${ROLES[auth.role]?.label}`}
            </div>
          </div>
          {/* Animations décoratives du thème (admin uniquement) — pour se concentrer */}
          {(cfg?.theme && cfg.theme !== "classic") && (
            <button onClick={toggleAdminFx}
              title={adminFxOff ? "Réactiver les animations du thème (admin)" : "Couper les animations du thème (admin) — le site client garde l'effet"}
              style={{ border:`1px solid ${CA.gold}33`, background:"none",
                borderRadius:8, padding:"7px", cursor:"pointer",
                color:adminFxOff?(dark?CA.dMute:CA.mute):CA.gold, display:"grid", placeItems:"center" }}>
              {adminFxOff ? <span style={{fontSize:14}}>✨🚫</span> : <span style={{fontSize:14}}>✨</span>}
            </button>
          )}
          {/* Dark mode */}
          {setDark && (
            <button onClick={() => setDark(v=>!v)} title={dark?"Mode clair":"Mode sombre"}
              style={{ border:`1px solid ${CA.gold}33`, background:"none",
                borderRadius:8, padding:"7px", cursor:"pointer",
                color:CA.gold, display:"grid", placeItems:"center" }}>
              {dark ? <Sun size={14}/> : <Moon size={14}/>}
            </button>
          )}
          {/* Déconnexion */}
          <button onClick={logout} title="Déconnexion"
            style={{ border:`1px solid ${CA.gold}44`, background:"none",
              borderRadius:8, padding:"7px", cursor:"pointer",
              color:CA.gold, display:"grid", placeItems:"center" }}>
            <LogOut size={14}/>
          </button>
        </div>
      </header>

      <div style={{ maxWidth:1100, margin:"0 auto", padding:"16px 14px 48px" }}>
        {/* ONGLETS — scroll horizontal sur mobile */}
        <div style={{ display:"flex", gap:6, marginBottom:18,
          overflowX:"auto", paddingBottom:4,
          WebkitOverflowScrolling:"touch" }}>
          {tabs.map(tb => (
            <button key={tb.key} onClick={() => setTab(tb.key)}
              style={{ display:"flex", alignItems:"center", gap:5,
                padding:"8px 13px", borderRadius:9, flexShrink:0,
                border:`1.5px solid ${tab===tb.key?CA.gold:bord}`,
                background:tab===tb.key?CA.ink:cardBg,
                color:tab===tb.key?CA.gold:text,
                cursor:"pointer", fontSize:12.5, fontWeight:600,
                whiteSpace:"nowrap" }}>
              {tb.icon} {tb.label}
            </button>
          ))}
        </div>

        {/* VUE D'ENSEMBLE */}
        {tab==="overview" && (
          <div>
            {pending>0 && (
              <div style={{ background:`${CA.warning}15`,
                border:`1px solid ${CA.warning}44`, borderRadius:12,
                padding:"12px 14px", marginBottom:16,
                display:"flex", alignItems:"center", gap:10 }}>
                <AlertCircle size={18} color={CA.warning}/>
                <span style={{ fontSize:13.5, color:text, fontWeight:600, flex:1 }}>
                  {pending} commande{pending>1?"s":""} en attente
                </span>
                <button onClick={() => setTab("orders")}
                  style={{ background:CA.warning, color:"#fff", border:"none",
                    borderRadius:7, padding:"5px 12px", cursor:"pointer",
                    fontSize:12, fontWeight:700 }}>Voir</button>
              </div>
            )}
            <div style={{ display:"grid",
              gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",
              gap:10, marginBottom:20 }}>
              <AStatCard icon={<ShoppingCart size={18} color={CA.gold}/>}
                value={orders.length} label="Commandes" color={CA.gold} dark={dark}/>
              <AStatCard icon={<TrendingUp size={18} color={CA.success}/>}
                value={`${totalRev.toLocaleString("fr-FR")} F`}
                label="Revenus" color={CA.success} dark={dark}/>
              <AStatCard icon={<ShoppingBag size={18} color="#1DC0D4"/>}
                value={products.length} label="Articles" color="#1DC0D4" dark={dark}/>
              <AStatCard icon={<Package size={18} color={CA.warning}/>}
                value={pending} label="En attente" color={CA.warning} dark={dark}/>
            </div>

            {loadingOrders ? (
              <div style={{ textAlign:"center", padding:32, color:text }}>
                Chargement des commandes…
              </div>
            ) : (<>
              {/* Commandes récentes */}
              <div style={{ background:cardBg, border:`1px solid ${bord}`,
                borderRadius:14, padding:"16px", marginBottom:14 }}>
                <h3 style={{ fontFamily:"Georgia,serif", fontSize:15,
                  color:text, margin:"0 0 12px" }}>Commandes récentes</h3>
                {orders.slice(0,5).map((o,i) => (
                  <div key={o.id} style={{ display:"flex", justifyContent:"space-between",
                    alignItems:"center", padding:"9px 0",
                    borderBottom:i<4?`1px solid ${bord}`:"none" }}>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontWeight:600, fontSize:13, color:text }}>
                        #{o.id} — {o.name||o.customer_name||"Client"}
                      </div>
                      <div style={{ fontSize:11.5, color:dark?CA.dMute:CA.mute }}>
                        {(o.items||[]).join(", ")}
                      </div>
                    </div>
                    <div style={{ display:"flex", flexDirection:"column",
                      alignItems:"flex-end", gap:3, flexShrink:0, marginLeft:8 }}>
                      <ABadge color={STATUS_ADMIN_COLORS[o.status]}>
                        {STATUS_ADMIN_LABELS[o.status]}
                      </ABadge>
                      <span style={{ fontFamily:"Georgia,serif", fontWeight:700,
                        color:CA.gold, fontSize:12 }}>
                        {(o.total||0).toLocaleString("fr-FR")} F
                      </span>
                    </div>
                  </div>
                ))}
                {orders.length===0 && (
                  <p style={{ color:dark?CA.dMute:CA.mute, fontSize:13 }}>
                    Aucune commande pour l'instant.
                  </p>
                )}
              </div>

              {/* Stock faible */}
              <div style={{ background:cardBg, border:`1px solid ${bord}`,
                borderRadius:14, padding:"16px", marginBottom:14 }}>
                <h3 style={{ fontFamily:"Georgia,serif", fontSize:15,
                  color:text, margin:"0 0 12px" }}>⚠️ Stock faible</h3>
                {lowStock.length===0 ? (
                  <p style={{ color:dark?CA.dMute:CA.mute, fontSize:13 }}>
                    Tous les stocks sont corrects ✅
                  </p>
                ) : lowStock.map(p => (
                  <div key={p.id} style={{ display:"flex",
                    justifyContent:"space-between", alignItems:"center",
                    padding:"8px 0", borderBottom:`1px solid ${bord}` }}>
                    <span style={{ fontSize:13, color:text }}>{p.name}</span>
                    <ABadge color={p.stock===0?CA.danger:CA.warning}>
                      {p.stock===0?"Épuisé":`${p.stock} restant${p.stock>1?"s":""}`}
                    </ABadge>
                  </div>
                ))}
              </div>

              {/* Best-sellers automatiques calculés depuis les commandes */}
              {(() => {
                const salesCount = {};
                orders.filter(o=>o.status===3).forEach(o => {
                  (o.items||[]).forEach(item => {
                    const name = (item||"").split(" x")[0].replace(/ \(.*\)/,"").trim();
                    if (name) salesCount[name] = (salesCount[name]||0) + 1;
                  });
                });
                const ranked = Object.entries(salesCount)
                  .sort(([,a],[,b])=>b-a).slice(0,5);
                if (!ranked.length) return null;
                return (
                  <div style={{ background:cardBg, border:`1px solid ${bord}`,
                    borderRadius:14, padding:"16px" }}>
                    <h3 style={{ fontFamily:"Georgia,serif", fontSize:15,
                      color:text, margin:"0 0 12px" }}>🏆 Meilleures ventes</h3>
                    {ranked.map(([name, count], i) => (
                      <div key={name} style={{ display:"flex", alignItems:"center",
                        gap:10, padding:"8px 0",
                        borderBottom:i<ranked.length-1?`1px solid ${bord}`:"none" }}>
                        <span style={{ fontFamily:"Georgia,serif", fontSize:16,
                          color:CA.gold, fontWeight:700, width:22, flexShrink:0 }}>
                          {i===0?"🥇":i===1?"🥈":i===2?"🥉":`${i+1}.`}
                        </span>
                        <span style={{ flex:1, fontSize:13, color:text }}>{name}</span>
                        <ABadge color={CA.success}>{count} vendu{count>1?"s":""}</ABadge>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </>)}
          </div>
        )}

        {tab==="reviews" && auth.role!=="delivery" && (
          <AdminReviewsTab auth={auth} dark={dark}/>
        )}
        {tab==="clients" && auth.role!=="delivery" && (
          <AdminClientsTab orders={orders} dark={dark}/>
        )}
        {tab==="loyalty" && auth.role==="admin" && (
          <AdminLoyaltyTab cfg={cfg} setCfg={setCfg} orders={orders} dark={dark}/>
        )}
        {tab==="orders" && (
          <AdminOrdersTab orders={myOrders} setOrders={setOrders}
            trash={trash} setTrash={setTrash}
            users={users} auth={auth} dark={dark}/>
        )}
        {tab==="products" && can("add_product") && (
          <AdminProductsTab products={products} setProducts={setProducts}
            cats={cats} dark={dark}/>
        )}
        {tab==="cats" && auth.role==="admin" && (
          <AdminCatsTab cats={cats} setCats={setCats} dark={dark}/>
        )}
        {tab==="team" && auth.role==="admin" && (
          <AdminTeamTab users={users} setUsers={setUsers} auth={auth} dark={dark}/>
        )}
        {tab==="settings" && auth.role==="admin" && (
          <AdminSettingsTab cfg={cfg} setCfg={setCfg}
            promos={promos} setPromos={setPromos} dark={dark}
            auth={auth} setAuth={setAuth} setUsers={setUsers}/>
        )}
        {tab==="founder" && isFounderUser(auth) && (
          <AdminFounderTab cfg={cfg} setCfg={setCfg} dark={dark} auth={auth}/>
        )}
      </div>
    </div>
  );
}

export { AdminApp };
