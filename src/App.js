// Point d'entrée : routes du site (boutique, article, admin)
import { useCallback, useEffect, useMemo, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { sb, sbRealtime } from "./lib/supabase";
import { C } from "./config/theme";
import { DEFAULT_CATS, DEFAULT_CFG } from "./config/defaults";
import { DEMO_PRODUCTS, DEMO_PROMOS } from "./data/demo";
import { LogoDD } from "./components/common";
import { ShopApp } from "./shop/ShopApp";
import { ArticlePage } from "./pages/ArticlePage";
import { AdminGuard } from "./admin/AdminGuard";

/* ════════════════════════════════════════════
   🚀 APP RACINE
════════════════════════════════════════════ */
export default function App() {
  const [products, setProducts] = useState(DEMO_PRODUCTS);
  const [cats, setCats]         = useState(DEFAULT_CATS);
  const [cfg, setCfg]           = useState(DEFAULT_CFG);
  const [promos, setPromos]     = useState(DEMO_PROMOS);
  const [dark, setDark]         = useState(false);
  const [loading, setLoading]   = useState(true);

  // SEO / Open Graph — balises meta pour l'aperçu WhatsApp/Google
  useEffect(() => {
    const brand = cfg?.brand || "Dada's Drop";
    const title = `${brand} — Sacs & accessoires premium livrés à Ouagadougou`;
    const desc = cfg?.heroSub || "Sacs à main, pochettes et accessoires sélectionnés avec soin, livrés à Ouagadougou. Paiement à la livraison, commande facile via WhatsApp.";
    const img = products?.[0]?.imgs?.[0] || "";
    document.title = title;
    const setMeta = (attr, key, content) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`);
      if (!el) { el = document.createElement("meta"); el.setAttribute(attr, key); document.head.appendChild(el); }
      el.setAttribute("content", content);
    };
    setMeta("name", "description", desc);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", desc);
    setMeta("property", "og:type", "website");
    if (img) setMeta("property", "og:image", img);
    setMeta("property", "og:site_name", brand);
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", desc);
    if (img) setMeta("name", "twitter:image", img);
  }, [cfg, products]);

  // Chargeurs Supabase (réutilisés au démarrage ET par le Realtime)
  const loadProducts = useCallback(() => sb.get("products", "?trashed_at=is.null&order=id.asc")
    .then(rows => {
      if (rows) {
        setProducts(rows.map(p => ({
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
        })));
      }
    }).catch(() => {}), []);
  const loadConfig = useCallback(() => sb.get("announcements", "?id=eq.config&select=data")
    .then(rows => { if (rows?.[0]?.data) setCfg(c => ({ ...c, ...rows[0].data })); }).catch(() => {}), []);
  const loadCats = useCallback(() => sb.get("announcements", "?id=eq.categories&select=data")
    .then(rows => { if (rows?.[0]?.data) setCats(rows[0].data); }).catch(() => {}), []);
  const loadPromos = useCallback(() => sb.get("promos", "?select=*")
    .then(rows => {
      // Important : on remplace TOUJOURS l'état sur une réponse réussie,
      // même vide (table réellement vide = 0 promo, pas un échec réseau).
      // Sinon les codes de démo restaient bloqués affichés indéfiniment.
      if (rows) {
        setPromos(rows.map(p => ({
          code:     p.code     || p.id     || "",
          discount: p.discount || 0,
          maxUses:  p.max_uses || p.maxUses || 999,
          uses:     p.uses     || 0,
          active:   p.active   ?? true,
          expiresAt: p.expires_at || p.expiresAt || null,
        })));
      }
    }).catch(() => {}), []);

  // Avis (pour calculer la vraie note affichée sur les produits)
  const [reviewsAll, setReviewsAll] = useState([]);
  const loadReviews = useCallback(() => sb.get("reviews", "?select=product,stars,hidden&limit=500")
    .then(rows => setReviewsAll(rows || [])).catch(() => {}), []);

  // Note affichée = calculée sur les VRAIS avis (la note manuelle ne sert
  // que de solution de repli quand un produit n'a encore aucun avis)
  const productsView = useMemo(() => {
    if (!reviewsAll.length) return products;
    return products.map(p => {
      const pn = (p.name || "").toLowerCase().trim();
      if (!pn) return p;
      const matched = reviewsAll.filter(r => {
        if (r.hidden === true || !(r.stars > 0)) return false;
        const rn = (r.product || "").toLowerCase().trim();
        return rn && (rn === pn || rn.includes(pn) || pn.includes(rn));
      });
      if (!matched.length) return p;
      const avg = matched.reduce((s, r) => s + r.stars, 0) / matched.length;
      return { ...p, rating: Math.round(avg * 10) / 10, ratingCount: matched.length };
    });
  }, [products, reviewsAll]);

  // Chargement initial depuis Supabase
  useEffect(() => {
    Promise.allSettled([loadProducts(), loadConfig(), loadCats(), loadPromos(), loadReviews()])
      .finally(() => setLoading(false));
  }, [loadProducts, loadConfig, loadCats, loadPromos, loadReviews]);

  // 🔴 Realtime — synchro instantanée admin → client (produits, promos, config/catégories, avis)
  useEffect(() => {
    const ch = sbRealtime.channel("dd-sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "products" },      () => loadProducts())
      .on("postgres_changes", { event: "*", schema: "public", table: "promos" },        () => loadPromos())
      .on("postgres_changes", { event: "*", schema: "public", table: "reviews" },       () => loadReviews())
      .on("postgres_changes", { event: "*", schema: "public", table: "announcements" }, () => { loadConfig(); loadCats(); })
      .subscribe();
    return () => { try { sbRealtime.removeChannel(ch); } catch (e) {} };
  }, [loadProducts, loadConfig, loadCats, loadPromos, loadReviews]);

  if (loading) return (
    <div style={{ minHeight:"100vh", background:C.cream,
      display:"grid", placeItems:"center", fontFamily:"Georgia,serif" }}>
      <div style={{ textAlign:"center" }}>
        <LogoDD size={56}/>
        <p style={{ color:C.mute, marginTop:16, letterSpacing:2, fontSize:12 }}>
          CHARGEMENT…
        </p>
      </div>
    </div>
  );

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={
          <ShopApp products={productsView} setProducts={setProducts}
            cats={cats} setCats={setCats}
            cfg={cfg} setCfg={setCfg}
            promos={promos}
            dark={dark} setDark={setDark}/>
        }/>
        <Route path="/catalogue" element={
          <ShopApp products={productsView} setProducts={setProducts}
            cats={cats} setCats={setCats}
            cfg={cfg} setCfg={setCfg}
            promos={promos}
            dark={dark} setDark={setDark} initialPage="catalogue"/>
        }/>
        {/* Route article direct — /article/mini-boston-rose */}
        <Route path="/article/:slug" element={
          <ArticlePage products={productsView} cats={cats} cfg={cfg}
            promos={promos} dark={dark} setDark={setDark}/>
        }/>
        <Route path="/admin" element={
          <AdminGuard products={products} setProducts={setProducts}
            cats={cats} setCats={setCats}
            cfg={cfg} setCfg={setCfg}
            promos={promos} setPromos={setPromos}
            dark={dark} setDark={setDark}/>
        }/>
        <Route path="/admin/*" element={
          <AdminGuard products={products} setProducts={setProducts}
            cats={cats} setCats={setCats}
            cfg={cfg} setCfg={setCfg}
            promos={promos} setPromos={setPromos}
            dark={dark} setDark={setDark}/>
        }/>
        <Route path="*" element={<Navigate to="/" replace/>}/>
      </Routes>
    </BrowserRouter>
  );
}
