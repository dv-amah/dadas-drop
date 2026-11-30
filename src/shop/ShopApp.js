// Boutique : page principale qui assemble catalogue, panier, commande, suivi
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, Heart, Menu, MessageCircle, Moon, Package, Search, ShieldCheck, ShoppingBag, Smartphone, Star, Sun, Truck, X } from "lucide-react";
import { sb } from "../lib/supabase";
import { darkenHex, fcfa } from "../lib/utils";
import { C, GRAD, THEMES } from "../config/theme";
import { DEFAULT_CFG } from "../config/defaults";
import { T } from "../config/i18n";
import { primaryBtn } from "../config/styles";
import { Thumb } from "../components/common";
import { DraggableWA } from "../components/DraggableWA";
import { ThemeAnimation, ThemeGarland } from "../components/ThemeEffects";
import { ProductCard } from "./ProductCard";
import { ProductModal } from "./ProductModal";
import { FilterPanel } from "./FilterPanel";
import { SideMenu } from "./SideMenu";
import { CartDrawer } from "../cart/CartDrawer";
import { Checkout } from "../cart/Checkout";
import { TrackModal } from "../orders/TrackModal";
import { AboutPage } from "../pages/AboutPage";
import { LegalPage } from "../pages/LegalPage";
import { Page404 } from "../pages/Page404";

/* ════════════════════════════════════════════
   🛍 SHOP APP
════════════════════════════════════════════ */
function ShopApp({ products, setProducts, cats, setCats, cfg, setCfg, promos, dark, setDark, initialPage="home" }) {
  const [lang, setLang]         = useState("fr");
  const [page, setPageRaw]      = useState(initialPage);
  const [toast, setToast]       = useState(null);

  // Navigation qui force le scroll en haut même si on est déjà sur la page
  const setPage = useCallback((p) => {
    setPageRaw(prev => {
      if (prev === p) {
        window.scrollTo({ top:0, behavior:"smooth" });
      }
      return p;
    });
  }, []);
  const [query, setQuery]       = useState("");
  const [cat, setCat]           = useState(0);
  const [sort, setSort]         = useState("new");
  const [inStock, setInStock]   = useState(false);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [cart, setCart]         = useState(() => {
    try { const s = localStorage.getItem("dd_cart"); return s?JSON.parse(s):[]; } catch { return []; }
  });
  const [selected, setSelected]   = useState(null);
  const [cartOpen, setCartOpen]   = useState(false);
  const [checkout, setCheckout]   = useState(false);
  const [trackOpen, setTrackOpen] = useState(false);
  const [menuOpen, setMenuOpen]   = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mounted, setMounted]     = useState(false);
  const [deliveredCount, setDeliveredCount] = useState(0);
  const [homeReviews, setHomeReviews] = useState([]);
  const [avgSatisfaction, setAvgSatisfaction] = useState(null);
  const [favs, setFavs]           = useState(() => {
    try { const s = localStorage.getItem("dd_favs"); return s?JSON.parse(s):[]; } catch { return []; }
  });

  // Charger le nombre de commandes livrées + derniers avis (page accueil)
  useEffect(() => {
    sb.get("orders", "?status=eq.3&select=id")
      .then(rows => setDeliveredCount(rows?.length || 0))
      .catch(()=>{});
    sb.get("reviews", "?order=id.desc&limit=12")
      .then(rows => setHomeReviews((rows||[]).filter(r => r.hidden !== true && r.stars >= 4)))
      .catch(()=>{});
    // Note moyenne réelle (page d'accueil) — sur TOUS les avis visibles, pas juste les 12 derniers
    sb.get("reviews", "?select=stars,hidden&limit=1000")
      .then(rows => {
        const valid = (rows||[]).filter(r => r.hidden !== true && r.stars > 0);
        if (valid.length) setAvgSatisfaction(valid.reduce((s,r)=>s+r.stars,0)/valid.length);
      }).catch(()=>{});
  }, []);

  useEffect(() => {
    try { localStorage.setItem("dd_favs", JSON.stringify(favs)); } catch {}
  }, [favs]);

  const toggleFav = useCallback((id) => {
    setFavs(fs => fs.includes(id) ? fs.filter(x=>x!==id) : [...fs,id]);
  }, []);

  useEffect(() => { setTimeout(() => setMounted(true), 80); }, []);

  // Scroll en haut à chaque changement de page
  useEffect(() => {
    window.scrollTo({ top:0, behavior:"instant" });
  }, [page]);

  // Sync catégories + config toutes les 10s
  useEffect(() => {
    const fetchCatsCfg = () => {
      // Cache-bust pour forcer Supabase à retourner la version fraîche
      const bust = `&limit=1`;
      sb.get("announcements", `?id=eq.categories&select=data${bust}`)
        .then(rows => { if(rows?.[0]?.data) setCats(rows[0].data); })
        .catch(e => console.warn("cats sync:", e.message));
      sb.get("announcements", `?id=eq.config&select=data${bust}`)
        .then(rows => { if(rows?.[0]?.data) setCfg(c=>({...c,...rows[0].data})); })
        .catch(e => console.warn("cfg sync:", e.message));
    };
    fetchCatsCfg(); // immédiat au montage
    const fastSync = setInterval(fetchCatsCfg, 2500);
    return () => clearInterval(fastSync);
  }, []);

  // Sync produits toutes les 60s (plus lourd)
  useEffect(() => {
    const slowSync = setInterval(() => {
      sb.get("products", "?trashed_at=is.null&order=id.asc")
        .then(rows => {
          if(rows?.length>0) {
            const normalized = rows.map(p => ({
              ...p,
              isNew:    p.is_new    ?? p.isNew    ?? false,
              isBest:   p.is_best   ?? p.isBest   ?? false,
              isPinned: p.is_pinned ?? p.isPinned ?? false,
              isHidden: p.is_hidden ?? p.isHidden ?? false,
              desc:     p.description ?? p.desc   ?? "",
              descEn:   p.description_en ?? p.descEn ?? "",
              imgs:     p.imgs || [],
              accent:   p.accent || [],
              variants: p.variants || [],
              rating:   p.rating   || 0,
              ratingCount: p.rating_count || 0,
              isPreorder: p.is_preorder ?? false,
            }));
            setProducts(normalized);
          }
        })
        .catch(e => console.warn("products sync:", e.message));
    }, 10000);
    return () => clearInterval(slowSync);
  }, []);
  // Refresh immédiat quand l'utilisateur revient sur l'onglet/app
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      const bust = ``;
      sb.get("announcements", `?id=eq.categories&select=data${bust}`)
        .then(rows => { if(rows?.[0]?.data) setCats(rows[0].data); }).catch(()=>{});
      sb.get("announcements", `?id=eq.config&select=data${bust}`)
        .then(rows => { if(rows?.[0]?.data) setCfg(c=>({...c,...rows[0].data})); }).catch(()=>{});
      sb.get("products", "?trashed_at=is.null&order=id.asc")
        .then(rows => {
          if(rows?.length>0) {
            setProducts(rows.map(p => ({
              ...p,
              isNew:p.is_new??p.isNew??false, isBest:p.is_best??p.isBest??false,
              isPinned:p.is_pinned??p.isPinned??false, isHidden:p.is_hidden??p.isHidden??false,
              desc:p.description??p.desc??"", descEn:p.description_en??p.descEn??"", imgs:p.imgs||[], accent:p.accent||[],
              variants:p.variants||[], rating:p.rating||0, ratingCount:p.rating_count||0, isPreorder:p.is_preorder??false,
            })));
          }
        }).catch(()=>{});
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);
  useEffect(() => {
    const isOpen = menuOpen||cartOpen||checkout||trackOpen||!!selected;
    if (isOpen) {
      // Technique iOS-compatible : fixer le body à la position de scroll actuelle
      const scrollY = window.scrollY;
      document.body.style.position = "fixed";
      document.body.style.top = `-${scrollY}px`;
      document.body.style.left = "0";
      document.body.style.right = "0";
      document.body.style.width = "100%";
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.position = "";
        document.body.style.top = "";
        document.body.style.left = "";
        document.body.style.right = "";
        document.body.style.width = "";
        document.body.style.overflow = "";
        window.scrollTo(0, scrollY); // restaurer la position
      };
    }
  }, [menuOpen,cartOpen,checkout,trackOpen,selected]);

  const t    = T[lang];
  // Couleurs effectives : un thème saisonnier actif surcharge les couleurs custom
  const activeTheme = (cfg?.theme && cfg.theme !== "classic") ? THEMES[cfg.theme] : null;
  // Thèmes à fond sombre (Halloween, Nouvel An, Nuit Luxe…) : on bascule
  // toute l'interface en palette nuit → lisibilité garantie partout.
  dark = dark || !!activeTheme?.darkUI;
  const bord = dark ? C.dBorder : C.border;
  const effGold  = activeTheme?.colorGold  || cfg?.colorGold  || C.gold;
  const effCream = activeTheme?.colorCream || cfg?.colorCream || C.cream;
  const effInk   = cfg?.colorInk || C.ink;
  const text = dark ? C.dText : effInk;

  const bg   = dark ? (activeTheme?.darkUI ? activeTheme.colorCream : (activeTheme ? darkenHex(activeTheme.colorAccent) : C.dBg)) : effCream;
  const hdrBg = dark ? "rgba(15,12,8,.92)"
    : `rgba(${parseInt(effCream.slice(1,3),16)},${parseInt(effCream.slice(3,5),16)},${parseInt(effCream.slice(5,7),16)},.92)`;
  // Couleur dorée effective (thème ou custom)
  const gold = effGold;

  // Fond appliqué à la PAGE ENTIÈRE (corrige le mode sombre "rectangle")
  useEffect(() => {
    document.body.style.background = bg;
    return () => { document.body.style.background = ""; };
  }, [bg]);

  // Produits visibles : épinglés en premier, masqués filtrés
  // Les articles épuisés restent VISIBLES (façon Shein) — le bouton devient "Rupture de stock"
  const visibleProducts = useMemo(() => {
    const v = products.filter(p => !p.isHidden);
    return [...v.filter(p=>p.isPinned), ...v.filter(p=>!p.isPinned)];
  }, [products]);

  const list = useMemo(() => {
    let r = visibleProducts.filter(p => {
      if (query.trim()) {
        if (inStock && p.stock===0) return false;
        const q = query.toLowerCase().trim();
        return (
          (p.name||"").toLowerCase().includes(q) ||
          (p.brand||"").toLowerCase().includes(q) ||
          (p.cat||"").toLowerCase().includes(q) ||
          (p.desc||"").toLowerCase().includes(q) ||
          String(p.price).includes(q) ||
          (p.variants||[]).some(v=>v.label.toLowerCase().includes(q))
        );
      }
      if (cat && cat!=="all") {
        const catObj = cats.find(c=>c.id===cat);
        if (catObj?.soon) return false;
        // Comparer avec l'ID court ET le label français (pour compatibilité Supabase)
        const matchId    = p.cat === cat;
        const matchLabel = catObj && (
          p.cat === catObj.label ||
          p.cat === catObj.labelEn ||
          (p.cat||"").toLowerCase() === (catObj.label||"").toLowerCase()
        );
        if (!matchId && !matchLabel) return false;
      }
      if (inStock && p.stock===0) return false;
      if (minPrice!=="" && p.price<parseInt(minPrice)) return false;
      if (maxPrice!=="" && p.price>parseInt(maxPrice)) return false;
      return true;
    });
    if (sort==="asc")  r = [...r].sort((a,b)=>a.price-b.price);
    if (sort==="desc") r = [...r].sort((a,b)=>b.price-a.price);
    return r;
  }, [query,cat,sort,inStock,visibleProducts,minPrice,maxPrice,cats]);

  const bestSellers = visibleProducts.filter(p=>p.isBest&&p.stock>0).slice(0,4);

  const addToCart = useCallback((p, qty=1, variant=null) => {
    setCart(c => {
      const key = `${p.id}-${variant?.label||""}`;
      const ex  = c.find(i => `${i.id}-${i.variant?.label||""}` === key);
      if (ex) return c.map(i =>
        `${i.id}-${i.variant?.label||""}` === key
          ? { ...i, qty:Math.min(p.stock, i.qty+qty) } : i
      );
      return [...c, { id:p.id, qty, variant }];
    });
    // Toast discret "ajouté au panier"
    setToast(`✦ ${p.name} ajouté au panier`);
  }, []);

  // Faire disparaître le toast après 2,2s
  useEffect(() => {
    if (!toast) return;
    const tm = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(tm);
  }, [toast]);

  const setQty = (id, qty, variant) => setCart(c => {
    const key = `${id}-${variant?.label||""}`;
    return qty<=0
      ? c.filter(i=>`${i.id}-${i.variant?.label||""}`!==key)
      : c.map(i=>`${i.id}-${i.variant?.label||""}`===key?{...i,qty}:i);
  });
  const removeItem = (id, variant) => setCart(c =>
    c.filter(i=>`${i.id}-${i.variant?.label||""}`!==`${id}-${variant?.label||""}`)
  );

  const lines = cart.map(it => {
    const p = products.find(x=>x.id===it.id);
    return p ? { ...p, qty:it.qty, variant:it.variant } : null;
  }).filter(Boolean);
  const total = lines.reduce((s,l) => {
    const price = l.discount>0?Math.round(l.price*(1-l.discount/100)):l.price;
    return s + price*l.qty;
  }, 0);
  const count = cart.reduce((s,i)=>s+i.qty,0);

  // Catégorie sélectionnée
  const selectedCat = cats.find(c=>c.id===cat);
  const heroTitle = cfg?.heroTitle || DEFAULT_CFG.heroTitle;
  const heroSub   = cfg?.heroSub   || DEFAULT_CFG.heroSub;
  const waMsg     = cfg?.waMessage || DEFAULT_CFG.waMessage;
  const whatsapp  = cfg?.whatsapp  || DEFAULT_CFG.whatsapp;

  // ── MODE MAINTENANCE (activé par le Fondateur) ──
  if (cfg?.maintenance) {
    return (
      <div style={{ minHeight:"100vh", background: dark?C.dBg:effCream,
        display:"flex", flexDirection:"column", alignItems:"center",
        justifyContent:"center", padding:"24px", textAlign:"center",
        fontFamily:"'Helvetica Neue',Arial,sans-serif" }}>
        <div style={{ fontSize:54, marginBottom:18 }}>🛍️</div>
        <h1 style={{ fontFamily:"Georgia,serif", fontSize:26, fontWeight:700,
          color:effGold, letterSpacing:2, margin:"0 0 6px" }}>
          {cfg?.brand || "DADA'S DROP"}
        </h1>
        <div style={{ width:50, height:2, background:effGold, borderRadius:99, margin:"10px 0 20px" }}/>
        <p style={{ fontSize:16, color: dark?C.dText:C.ink, maxWidth:340, lineHeight:1.6, margin:0 }}>
          {cfg?.maintenanceMsg || "Boutique en pause, nous revenons très vite ✦"}
        </p>
        {cfg?.whatsapp && (
          <a href={`https://wa.me/${cfg.whatsapp}`} target="_blank" rel="noreferrer"
            style={{ marginTop:24, display:"inline-flex", alignItems:"center", gap:7,
              background:"#25D366", color:"#fff", textDecoration:"none",
              padding:"11px 20px", borderRadius:11, fontWeight:700, fontSize:14 }}>
            <MessageCircle size={16}/> Nous contacter
          </a>
        )}
      </div>
    );
  }

  return (
    <div style={{ background:bg, minHeight:"100vh", color:text,
      fontFamily:"'Helvetica Neue',Arial,sans-serif" }}>
      <style>{`
        *{box-sizing:border-box}
        input,textarea,select{font-family:inherit}
        @supports(-webkit-touch-callout:none){input,textarea,select{font-size:16px!important}}
        input:focus,textarea:focus,select:focus{outline:none;border-color:${cfg?.colorGold||C.gold}!important}
        .dd-card:hover{box-shadow:0 12px 28px rgba(0,0,0,.12);transform:translateY(-2px)!important}
        @keyframes ddFade{from{opacity:0}to{opacity:1}}
        @keyframes ddHero{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        @keyframes ddToast{from{opacity:0;transform:translate(-50%,12px)}to{opacity:1;transform:translate(-50%,0)}}
        .dd-lang-btn{display:inline-flex}
        @media(max-width:600px){
          .dd-grid{grid-template-columns:repeat(2,1fr)!important}
          .dd-hero-title{font-size:26px!important}
          .dd-lang-btn{display:none!important}
        }
        body.filter-open{overflow:hidden!important;touch-action:none}
        ::-webkit-scrollbar{width:4px}
        ::-webkit-scrollbar-thumb{background:${C.gold}44;border-radius:99px}
      `}</style>

      {/* ── ANIMATION DE THÈME SAISONNIER (mode clair ET sombre) ── */}
      <ThemeAnimation theme={cfg?.theme || "classic"} />
      {/* ── GUIRLANDE DÉCORATIVE DE FÊTE ── */}
      <ThemeGarland theme={cfg?.theme || "classic"} />

      {/* ── BANNIÈRE ── */}
      {cfg?.bannerActive && cfg?.bannerText && (
        <div style={{ background:cfg.bannerColor||C.gold,
          color: cfg.bannerColor===C.ink?"#fff":C.ink,
          padding:"9px 16px", fontSize:13, fontWeight:700,
          textAlign:"center", letterSpacing:.3 }}>
          {cfg.bannerText}
        </div>
      )}

      {/* ── HEADER ── */}
      <header style={{ position:"sticky", top:0, zIndex:50,
        background:hdrBg, backdropFilter:"blur(14px)",
        borderBottom:`1px solid ${bord}` }}>
        <div style={{ maxWidth:1200, margin:"0 auto", padding:"0 16px",
          height:58, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          {/* Gauche */}
          <div style={{ display:"flex", alignItems:"center", gap:12, flex:1 }}>
            <button onClick={() => setMenuOpen(true)}
              style={{ border:"none", background:"none", cursor:"pointer", color:text, padding:4 }}>
              <Menu size={20}/>
            </button>
            <button onClick={() => setSearchOpen(v=>!v)}
              style={{ border:"none", background:"none", cursor:"pointer", color:text, padding:4 }}>
              <Search size={18}/>
            </button>
          </div>
          {/* Centre logo */}
          <div style={{ position:"absolute", left:"50%", transform:"translateX(-50%)",
            display:"flex", flexDirection:"column", alignItems:"center",
            cursor:"pointer", userSelect:"none" }}
            onClick={() => setPage("home")}>
            <span style={{ fontFamily:"Georgia,serif", fontSize:17, fontWeight:700,
              color:text, letterSpacing:3, lineHeight:1, whiteSpace:"nowrap" }}>
              {activeTheme?.emoji && <span style={{ marginRight:5 }}>{activeTheme.emoji}</span>}
              {cfg?.brand || "DADA'S DROP"}
              {activeTheme?.emoji && <span style={{ marginLeft:5 }}>{activeTheme.emoji}</span>}
            </span>
            <span style={{ fontSize:7.5, color:C.gold, letterSpacing:3.5,
              marginTop:1, whiteSpace:"nowrap" }}>
              ✦ COLLECTION PREMIUM ✦
            </span>
          </div>
          {/* Droite */}
          <div style={{ display:"flex", alignItems:"center", gap:8,
            flex:1, justifyContent:"flex-end" }}>
            <button className="dd-lang-btn"
              onClick={() => setLang(l=>l==="fr"?"en":"fr")}
              style={{ border:`1px solid ${bord}`, background: dark?C.dCard:"#fff",
                borderRadius:7, padding:"5px 9px", cursor:"pointer",
                color:text, fontSize:11.5, fontWeight:700, letterSpacing:.5 }}>
              {t.lang}
            </button>
            <button onClick={() => setDark(v=>!v)}
              style={{ border:"none", background:"none", cursor:"pointer", color:text, padding:4 }}>
              {dark?<Sun size={18}/>:<Moon size={18}/>}
            </button>
            <button onClick={() => setCartOpen(true)}
              style={{ position:"relative", border:"none", background:"none",
                cursor:"pointer", color:text, padding:4 }}>
              <ShoppingBag size={20}/>
              {count>0 && <span style={{ position:"absolute", top:-6, right:-6,
                background:C.ink, color:C.gold, fontSize:9.5, fontWeight:800,
                minWidth:17, height:17, borderRadius:999,
                display:"grid", placeItems:"center", padding:"0 3px",
                border:`1.5px solid ${C.gold}` }}>{count}</span>}
            </button>
          </div>
        </div>

        {/* Barre recherche avec autocomplétion */}
        {searchOpen && (
          <div style={{ borderTop:`1px solid ${bord}`, padding:"10px 16px", background:hdrBg }}>
            <div style={{ maxWidth:600, margin:"0 auto", position:"relative" }}>
              <Search size={15} color={dark?C.dMute:C.mute}
                style={{ position:"absolute", left:11, top:14, zIndex:1 }}/>
              <input autoFocus value={query}
                onChange={e => { setQuery(e.target.value); setPage("catalogue"); setCat(0); }}
                onKeyDown={e => e.key==="Escape"&&(setQuery("")||setSearchOpen(false))}
                placeholder={t.search}
                style={{ width:"100%", padding:"9px 36px 9px 34px",
                  borderRadius: query&&visibleProducts.some(p=>p.name.toLowerCase().includes(query.toLowerCase())&&query.trim())
                    ? "8px 8px 0 0" : 8,
                  border:`1px solid ${bord}`,
                  background: dark?C.dCard:"#fff",
                  fontSize:"16px", color:text }}/>
              {query && <button onClick={() => { setQuery(""); setSearchOpen(false); }}
                style={{ position:"absolute", right:8, top:"50%",
                  transform:"translateY(-50%)", border:"none",
                  background:"none", cursor:"pointer", color: dark?C.dMute:C.mute }}>
                <X size={15}/>
              </button>}
              {/* Suggestions */}
              {query.trim().length>=1 && (() => {
                const q = query.toLowerCase().trim();
                const sugg = visibleProducts.filter(p =>
                  p.name.toLowerCase().includes(q)||
                  (p.brand||"").toLowerCase().includes(q)||
                  (p.variants||[]).some(v=>v.label.toLowerCase().includes(q))
                ).slice(0,6);
                if (!sugg.length) return null;
                return (
                  <div style={{ position:"absolute", top:"100%", left:0, right:0,
                    background: dark?C.dCard:"#fff",
                    border:`1px solid ${bord}`, borderTop:"none",
                    borderRadius:"0 0 10px 10px", zIndex:200,
                    boxShadow:"0 8px 24px rgba(0,0,0,.12)", overflow:"hidden" }}>
                    {sugg.map((p,i) => (
                      <button key={p.id}
                        onClick={() => { setQuery(p.name); setPage("catalogue"); setCat(0); setSearchOpen(false); }}
                        style={{ width:"100%", display:"flex", alignItems:"center",
                          gap:10, padding:"9px 14px", border:"none",
                          borderBottom:i<sugg.length-1?`1px solid ${dark?C.dBorder:C.border}`:"none",
                          background:"none", cursor:"pointer", textAlign:"left" }}
                        onMouseEnter={e=>e.currentTarget.style.background=dark?C.dBorder:C.creamD}
                        onMouseLeave={e=>e.currentTarget.style.background="none"}>
                        <div style={{ width:32, height:32, borderRadius:6,
                          overflow:"hidden", flexShrink:0 }}>
                          <Thumb p={p}/>
                        </div>
                        <div style={{ flex:1, minWidth:0 }}>
                          <div style={{ fontSize:13, fontWeight:600, color:text,
                            whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                            {p.name.split(new RegExp(`(${query.trim()})`, "gi")).map((part,j) =>
                              part.toLowerCase()===q
                                ? <span key={j} style={{ color:C.gold }}>{part}</span>
                                : part
                            )}
                          </div>
                          <div style={{ fontSize:11, color: dark?C.dMute:C.mute }}>
                            {p.brand} · {fcfa(p.discount>0?Math.round(p.price*(1-p.discount/100)):p.price)}
                          </div>
                        </div>
                        <span style={{ fontSize:10, fontWeight:600,
                          color: p.stock===0?C.danger:C.success }}>
                          {p.stock===0?"Épuisé":"En stock"}
                        </span>
                      </button>
                    ))}
                    <button onClick={() => { setPage("catalogue"); setCat(0); setSearchOpen(false); }}
                      style={{ width:"100%", padding:"9px 14px", border:"none",
                        background: dark?`${C.gold}11`:`${C.gold}0A`,
                        cursor:"pointer", color:C.gold, fontSize:12.5, fontWeight:700,
                        textAlign:"center", display:"flex", alignItems:"center",
                        justifyContent:"center", gap:5 }}>
                      <Search size={13}/> Voir tous les résultats pour "{query}"
                    </button>
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </header>

      {/* ── PAGES ── */}
      {page==="home" && (<>
        {/* HERO */}
        <section style={{ maxWidth:1200, margin:"0 auto", padding:"20px 16px 0",
          animation:"ddHero .7s ease both" }}>
          <div style={{ borderRadius:20, overflow:"hidden", position:"relative",
            background:C.ink, minHeight:360,
            display:"flex", alignItems:"center", justifyContent:"center" }}>
            <div style={{ position:"absolute", inset:0,
              background: cfg?.heroBgImg
                ? `linear-gradient(135deg, rgba(20,15,8,.72), rgba(20,15,8,.55)), url(${cfg.heroBgImg}) center/cover no-repeat`
                : "linear-gradient(135deg,#1A1510,#2A2015,#1A1008)" }}/>
            <div style={{ position:"relative", zIndex:1, textAlign:"center",
              padding:"48px 20px", color:"#fff" }}>
              <span style={{ fontSize:10, color:C.gold, letterSpacing:5,
                fontWeight:600, display:"block", marginBottom:16 }}>
                ✦ DADA'S DROP ✦
              </span>
              <h1 className="dd-hero-title"
                style={{ fontFamily:"Georgia,serif", fontSize:40, fontWeight:400,
                  lineHeight:1.2, margin:"0 0 14px", maxWidth:540 }}>
                {heroTitle}
              </h1>
              <p style={{ fontSize:15, color:"rgba(255,255,255,.7)",
                maxWidth:380, margin:"0 auto 28px", lineHeight:1.6 }}>
                {heroSub}
              </p>
              <div style={{ display:"flex", gap:10, justifyContent:"center", flexWrap:"wrap" }}>
                <button onClick={() => setPage("catalogue")}
                  style={{ display:"inline-flex", alignItems:"center", gap:7,
                    background:C.gold, color:C.ink, border:"none",
                    borderRadius:10, padding:"12px 22px", fontWeight:700,
                    fontSize:14, cursor:"pointer" }}>
                  {t.discover} <ArrowRight size={16}/>
                </button>
                <button onClick={() => setTrackOpen(true)}
                  style={{ display:"inline-flex", alignItems:"center", gap:7,
                    background:"transparent", color:"rgba(255,255,255,.8)",
                    border:"1px solid rgba(201,168,76,.4)", borderRadius:10,
                    padding:"12px 20px", fontWeight:600, fontSize:14, cursor:"pointer" }}>
                  <Package size={16}/> {t.trackOrder}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* COMPTEUR CONFIANCE */}
        {deliveredCount > 0 && (
          <section style={{ maxWidth:1200, margin:"0 auto", padding:"20px 16px 0" }}>
            <div style={{ display:"flex", justifyContent:"center", gap:24,
              flexWrap:"wrap", background:dark?C.dCard:"#fff",
              border:`1px solid ${dark?C.dBorder:C.border}`,
              borderRadius:14, padding:"16px 20px" }}>
              <div style={{ textAlign:"center" }}>
                <div style={{ fontFamily:"Georgia,serif", fontSize:24, fontWeight:700,
                  color:gold }}>{deliveredCount}+</div>
                <div style={{ fontSize:11.5, color:dark?C.dMute:C.mute }}>
                  {t.ordersDelivered}
                </div>
              </div>
              <div style={{ width:1, background:dark?C.dBorder:C.border }}/>
              <div style={{ textAlign:"center" }}>
                <div style={{ fontFamily:"Georgia,serif", fontSize:24, fontWeight:700,
                  color:gold }}>✓</div>
                <div style={{ fontSize:11.5, color:dark?C.dMute:C.mute }}>
                  {t.easyDelivery}
                </div>
              </div>
              <div style={{ width:1, background:dark?C.dBorder:C.border }}/>
              <div style={{ textAlign:"center" }}>
                <div style={{ fontFamily:"Georgia,serif", fontSize:24, fontWeight:700,
                  color:gold }}>{avgSatisfaction ? `★ ${avgSatisfaction.toFixed(1)}` : "—"}</div>
                <div style={{ fontSize:11.5, color:dark?C.dMute:C.mute }}>
                  {t.satisfaction}
                </div>
              </div>
            </div>
          </section>
        )}
        <section style={{ maxWidth:1200, margin:"0 auto", padding:"32px 16px 0" }}>
          <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:18 }}>
            <div style={{ width:3, height:18, background:GRAD, borderRadius:99 }}/>
            <h2 style={{ fontFamily:"Georgia,serif", fontSize:18, color:text,
              margin:0, fontWeight:400 }}>{t.bestSeller}</h2>
          </div>
          <div className="dd-grid"
            style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:14 }}>
            {bestSellers.map((p,i) => (
              <ProductCard key={p.id} p={p} t={t} cats={cats}
                idx={i} mounted={mounted} dark={dark}
                isFav={favs.includes(p.id)} onToggleFav={toggleFav}
                onOpen={setSelected} onAdd={addToCart}/>
            ))}
          </div>
          <div style={{ textAlign:"center", marginTop:24 }}>
            <button onClick={() => setPage("catalogue")}
              style={{ ...primaryBtn, gap:7 }}>
              {t.catalogue} <ArrowRight size={14}/>
            </button>
          </div>
        </section>

        {/* AVANTAGES */}
        <section style={{ maxWidth:1200, margin:"28px auto 0", padding:"0 16px 32px" }}>
          <div style={{ display:"grid",
            gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:10 }}>
            {[
              { icon:<Truck size={18} color={C.gold}/>,         label:"Livraison Ouagadougou", sub:"Rapide et soigné" },
              { icon:<Smartphone size={18} color={C.gold}/>,    label:"Mobile Money",           sub:"Orange · Moov · Wave" },
              { icon:<ShieldCheck size={18} color={C.gold}/>,   label:"Sélection Dada",         sub:"Chaque pièce choisie" },
              { icon:<MessageCircle size={18} color="#25D366"/>, label:"Commande WhatsApp",      sub:"Réponse rapide" },
            ].map((f,i) => (
              <div key={i} style={{ background: dark?C.dCard:"#fff",
                border:`1px solid ${bord}`, borderRadius:12, padding:"14px" }}>
                <div style={{ width:36, height:36, borderRadius:9,
                  background: dark?C.dBorder:C.creamD,
                  display:"grid", placeItems:"center", marginBottom:9 }}>
                  {f.icon}
                </div>
                <div style={{ fontFamily:"Georgia,serif", fontSize:13,
                  color:text, marginBottom:2 }}>{f.label}</div>
                <div style={{ fontSize:12, color: dark?C.dMute:C.mute }}>{f.sub}</div>
              </div>
            ))}
          </div>
        </section>

        {/* CAROUSEL AVIS CLIENTS */}
        {homeReviews.length > 0 && (
          <section style={{ maxWidth:1200, margin:"0 auto", padding:"0 16px 40px" }}>
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:18 }}>
              <div style={{ width:3, height:18, background:GRAD, borderRadius:99 }}/>
              <h2 style={{ fontFamily:"Georgia,serif", fontSize:18, color:text,
                margin:0, fontWeight:400 }}>
                {t.customerReviews}
              </h2>
            </div>
            <div style={{ display:"flex", gap:12, overflowX:"auto",
              paddingBottom:8, WebkitOverflowScrolling:"touch",
              scrollSnapType:"x mandatory" }}>
              {homeReviews.map((r,i) => (
                <div key={r.id||i} style={{ flexShrink:0, width:260,
                  scrollSnapAlign:"start",
                  background:dark?C.dCard:"#fff",
                  border:`1px solid ${bord}`, borderRadius:14, padding:"16px" }}>
                  <div style={{ display:"flex", gap:2, marginBottom:8 }}>
                    {[1,2,3,4,5].map(s => (
                      <Star key={s} size={14}
                        fill={s<=r.stars?gold:"none"}
                        color={s<=r.stars?gold:bord}/>
                    ))}
                  </div>
                  {r.text && (
                    <p style={{ fontSize:13.5, color:text, lineHeight:1.6,
                      margin:"0 0 10px", display:"-webkit-box",
                      WebkitLineClamp:4, WebkitBoxOrient:"vertical",
                      overflow:"hidden" }}>
                      "{r.text}"
                    </p>
                  )}
                  <div style={{ fontSize:11.5, color:gold, fontWeight:600 }}>
                    {r.product || "Article vérifié"}
                  </div>
                  {r.reply && (
                    <div style={{ marginTop:10, padding:"8px 10px",
                      background:dark?C.dBorder:C.creamD, borderRadius:9,
                      fontSize:12, color:dark?C.dMute:C.mute }}>
                      <strong style={{ color:gold }}>Dada's Drop :</strong> {r.reply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </>)}

      {page==="catalogue" && (
        <section style={{ maxWidth:1200, margin:"0 auto", padding:"20px 16px 40px" }}>
          <h1 style={{ fontFamily:"Georgia,serif", fontSize:22, color:text,
            margin:"0 0 18px", fontWeight:400 }}>{t.catalogue}</h1>
          <FilterPanel cats={cats} cat={cat} setCat={setCat}
            sort={sort} setSort={setSort}
            inStock={inStock} setInStock={setInStock}
            minPrice={minPrice} setMinPrice={setMinPrice}
            maxPrice={maxPrice} setMaxPrice={setMaxPrice}
            lang={lang} dark={dark} text={text} bord={bord}/>
          <div style={{ marginBottom:14 }}>
            <span style={{ fontSize:13, color: dark?C.dMute:C.mute }}>
              <strong style={{ color:text }}>{list.length}</strong> article{list.length>1?"s":""}
            </span>
          </div>

          {/* Catégorie "bientôt" */}
          {selectedCat?.soon ? (
            <div style={{ textAlign:"center", padding:"60px 16px" }}>
              <div style={{ fontSize:56, marginBottom:12 }}>🔜</div>
              <h3 style={{ fontFamily:"Georgia,serif", color:text,
                margin:"0 0 8px", fontSize:22 }}>
                {lang==="fr"?selectedCat.label:selectedCat.labelEn} — Bientôt disponible !
              </h3>
              <p style={{ color: dark?C.dMute:C.mute, fontSize:14,
                maxWidth:320, margin:"0 auto 24px", lineHeight:1.6 }}>
                Cette catégorie arrive très prochainement.
              </p>
              <button onClick={() => setCat(0)} style={{ ...primaryBtn, gap:7 }}>
                Voir les articles disponibles <ArrowRight size={14}/>
              </button>
            </div>
          ) : list.length===0 ? (
            <div style={{ textAlign:"center", padding:"60px 16px" }}>
              <Search size={40} color={dark?C.dBorder:"#ddd"} strokeWidth={1.2}/>
              <p style={{ marginTop:12, color: dark?C.dMute:"#bbb",
                fontSize:14, lineHeight:1.7 }}>
                {t.noResult}<br/>{t.noResultHint}
              </p>
              <button onClick={() => { setQuery(""); setCat(0); }}
                style={{ ...primaryBtn, marginTop:16, gap:7 }}>
                Voir tous les articles <ArrowRight size={14}/>
              </button>
            </div>
          ) : (
            <div className="dd-grid"
              style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:14 }}>
              {list.map((p,i) => (
                <ProductCard key={p.id} p={p} t={t} cats={cats}
                  idx={i} mounted={mounted} dark={dark}
                  isFav={favs.includes(p.id)} onToggleFav={toggleFav}
                  onOpen={setSelected} onAdd={addToCart}/>
              ))}
            </div>
          )}
        </section>
      )}

      {page==="favs" && (
        <section style={{ maxWidth:1200, margin:"0 auto", padding:"20px 16px 40px" }}>
          <h1 style={{ fontFamily:"Georgia,serif", fontSize:22, color:text,
            margin:"0 0 6px", fontWeight:400 }}>❤️ Mes favoris</h1>
          <p style={{ fontSize:13, color:dark?C.dMute:C.mute, marginBottom:18 }}>
            {favs.length} article{favs.length>1?"s":""} sauvegardé{favs.length>1?"s":""}
          </p>
          {favs.length===0 ? (
            <div style={{ textAlign:"center", padding:"60px 16px" }}>
              <Heart size={44} color={dark?C.dBorder:"#ddd"} strokeWidth={1.2}/>
              <p style={{ marginTop:12, color:dark?C.dMute:"#bbb", fontSize:14 }}>
                Vous n'avez pas encore de favoris.<br/>
                Appuyez sur ❤️ sur un article pour l'ajouter ici.
              </p>
              <button onClick={()=>setPage("catalogue")}
                style={{ ...primaryBtn, marginTop:16, gap:7 }}>
                {t.seeCatalogue} <ArrowRight size={14}/>
              </button>
            </div>
          ) : (<>
            {/* Séparateur visuel */}
            <div style={{ height:2, background:GRAD, borderRadius:99,
              marginBottom:20, maxWidth:60 }}/>
            <div className="dd-grid"
              style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:14 }}>
              {visibleProducts.filter(p=>favs.includes(p.id)).map((p,i) => (
                <ProductCard key={p.id} p={p} t={t} cats={cats}
                  idx={i} mounted={mounted} dark={dark}
                  isFav={true} onToggleFav={toggleFav}
                  onOpen={setSelected} onAdd={addToCart}/>
              ))}
            </div>
          </>)}
        </section>
      )}
      {page==="new" && (
        <section style={{ maxWidth:1200, margin:"0 auto", padding:"20px 16px 40px" }}>
          <h1 style={{ fontFamily:"Georgia,serif", fontSize:22, color:text,
            margin:"0 0 6px", fontWeight:400 }}>🆕 {t.newArrivals}</h1>
          <p style={{ fontSize:13, color:dark?C.dMute:C.mute, marginBottom:18 }}>
            {t.newArrivalsSub}
          </p>
          {visibleProducts.filter(p=>p.isNew).length===0 ? (
            <div style={{ textAlign:"center", padding:"60px 16px" }}>
              <span style={{ fontSize:44 }}>🆕</span>
              <p style={{ marginTop:12, color:dark?C.dMute:"#bbb", fontSize:14 }}>
                {t.noNew}
              </p>
              <button onClick={()=>setPage("catalogue")}
                style={{ ...primaryBtn, marginTop:16, gap:7 }}>
                {t.seeCatalogue} <ArrowRight size={14}/>
              </button>
            </div>
          ) : (<>
            <div style={{ height:2, background:GRAD, borderRadius:99,
              marginBottom:20, maxWidth:60 }}/>
            <div className="dd-grid"
              style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:14 }}>
              {visibleProducts.filter(p=>p.isNew).map((p,i) => (
                <ProductCard key={p.id} p={p} t={t} cats={cats}
                  idx={i} mounted={mounted} dark={dark}
                  isFav={favs.includes(p.id)} onToggleFav={toggleFav}
                  onOpen={setSelected} onAdd={addToCart}/>
              ))}
            </div>
          </>)}
        </section>
      )}
      {page==="about"  && <AboutPage dark={dark} cfg={cfg}/>}
      {page==="legal"  && <LegalPage type="legal" dark={dark} setPage={setPage} cfg={cfg}/>}
      {page==="cgv"    && <LegalPage type="cgv"   dark={dark} setPage={setPage} cfg={cfg}/>}
      {page==="rgpd"   && <LegalPage type="rgpd"  dark={dark} setPage={setPage} cfg={cfg}/>}
      {page==="sav"    && <LegalPage type="sav"   dark={dark} setPage={setPage} cfg={cfg}/>}
      {page==="404"    && <Page404   dark={dark}  setPage={setPage}/>}

      {/* FOOTER */}
      <footer style={{ background:C.ink, color:"#fff",
        padding:"32px 16px", borderTop:`1px solid ${C.gold}22` }}>
        <div style={{ maxWidth:1200, margin:"0 auto", display:"flex",
          flexWrap:"wrap", gap:20, justifyContent:"space-between", alignItems:"center" }}>
          <div>
            <div style={{ fontFamily:"Georgia,serif", fontSize:18,
              fontWeight:700, letterSpacing:2, color:"#fff" }}>DADA'S DROP</div>
            <div style={{ fontSize:10, color:C.gold, letterSpacing:4, marginTop:2 }}>
              ✦ COLLECTION PREMIUM ✦
            </div>
            <p style={{ color:"#5A5040", fontSize:12, margin:"8px 0 0", maxWidth:260 }}>
              Sacs & accessoires livrés au Burkina Faso.
            </p>
          </div>
          <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
            <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer"
              style={{ display:"inline-flex", alignItems:"center", gap:6,
                background:"#25D366", color:"#fff", textDecoration:"none",
                padding:"9px 14px", borderRadius:9, fontWeight:700, fontSize:13 }}>
              <MessageCircle size={15}/> WhatsApp
            </a>
          </div>
        </div>
        <div style={{ maxWidth:1200, margin:"16px auto 0",
          borderTop:`1px solid ${C.gold}1A`, paddingTop:14,
          display:"flex", justifyContent:"space-between",
          flexWrap:"wrap", gap:8, alignItems:"center" }}>
          <span style={{ fontSize:11, color:"#3A3020" }}>
            © {new Date().getFullYear()} Dada's Drop
          </span>
          <div style={{ display:"flex", gap:12, flexWrap:"wrap" }}>
            {[["legal","Mentions légales"],["cgv","CGV"],["rgpd","RGPD"],["sav","SAV"]].map(([p,l]) => (
              <button key={p} onClick={() => setPage(p)}
                style={{ fontSize:11, color:C.gold, background:"none",
                  border:"none", cursor:"pointer", textDecoration:"underline" }}>
                {l}
              </button>
            ))}
          </div>
        </div>
      </footer>

      {/* WHATSAPP FLOTTANT DÉPLAÇABLE */}
      <DraggableWA whatsapp={whatsapp} waMsg={waMsg}/>

      {/* TOAST "ajouté au panier" */}
      {toast && (
        <div style={{ position:"fixed", bottom:"calc(90px + env(safe-area-inset-bottom,0px))",
          left:"50%", transform:"translateX(-50%)", zIndex:80,
          background:C.ink, color:C.gold, padding:"11px 20px",
          borderRadius:999, fontSize:13, fontWeight:600,
          boxShadow:"0 6px 24px rgba(0,0,0,.3)", border:`1px solid ${C.gold}44`,
          maxWidth:"88vw", textAlign:"center", whiteSpace:"nowrap",
          overflow:"hidden", textOverflow:"ellipsis",
          animation:"ddToast .3s ease" }}>
          {toast}
        </div>
      )}

      {/* MODALS */}
      <SideMenu open={menuOpen} onClose={() => setMenuOpen(false)}
        t={t} lang={lang} setLang={setLang} dark={dark}
        setPage={setPage} setCat={setCat} cats={cats} favs={favs}/>
      <ProductModal p={selected} t={t} lang={lang} dark={dark}
        products={products} onOpen={setSelected}
        onOpenCart={() => setCartOpen(true)}
        onClose={() => setSelected(null)} onAdd={addToCart}/>
      <CartDrawer open={cartOpen} cart={cart} products={products}
        t={t} dark={dark} cfg={cfg} onClose={() => setCartOpen(false)}
        onQty={setQty} onRemove={removeItem} onClearCart={() => setCart([])}
        onCheckout={() => { setCartOpen(false); setCheckout(true); }}/>
      <Checkout open={checkout} lines={lines} total={total}
        t={t} dark={dark} promos={promos} cfg={cfg}
        onClose={() => setCheckout(false)}
        onClearCart={() => setCart([])}/>
      <TrackModal open={trackOpen} t={t} dark={dark}
        products={products} cfg={cfg}
        onClose={() => setTrackOpen(false)}/>
    </div>
  );
}

export { ShopApp };
