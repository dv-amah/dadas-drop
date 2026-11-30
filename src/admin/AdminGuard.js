// Protection de l'accès à /admin
import { useNavigate } from "react-router-dom";
import { AdminApp } from "./AdminApp";

/* ════════════════════════════════════════════
   🔒 ADMIN GUARD — AdminApp est dans admin/AdminApp.js
════════════════════════════════════════════ */
function AdminGuard({ products, setProducts, cats, setCats, cfg, setCfg, promos, setPromos, dark, setDark }) {
  const navigate = useNavigate();
  return (
    <AdminApp
      products={products} setProducts={setProducts}
      cats={cats} setCats={setCats}
      cfg={cfg} setCfg={setCfg}
      promos={promos} setPromos={setPromos}
      dark={dark} setDark={setDark}
      onGoHome={() => navigate("/")}
    />
  );
}

export { AdminGuard };
