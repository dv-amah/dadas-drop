// Petites fonctions utiles : prix en FCFA, couleurs, dates relatives, liens produit

const fcfa = n => (n||0).toLocaleString("fr-FR") + " FCFA";
// Assombrit une couleur hexadécimale pour générer un fond "mode sombre"
// teinté à la couleur du thème actif (au lieu d'un gris générique déconnecté).
const darkenHex = (hex, amt=0.86) => {
  if (!hex || hex[0] !== "#") return "#12100C";
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n>>16)&255) * (1-amt));
  const g = Math.round(((n>>8)&255)  * (1-amt));
  const b = Math.round((n&255)       * (1-amt));
  return `#${[r,g,b].map(v=>v.toString(16).padStart(2,"0")).join("")}`;
};

const timeAgo = (timestamp) => {
  if (!timestamp) return "À l'instant";
  const d = new Date(timestamp);
  if (isNaN(d.getTime())) return "À l'instant";
  const diff = Math.floor((Date.now() - d.getTime()) / 1000);
  if (isNaN(diff) || diff < 60) return "À l'instant";
  if (diff < 3600) return `Il y a ${Math.floor(diff/60)} min`;
  if (diff < 86400) return `Il y a ${Math.floor(diff/3600)}h`;
  return `Il y a ${Math.floor(diff/86400)}j`;
};

/* ════════════════════════════════════════════
   🔗 SLUG — URL unique par article
════════════════════════════════════════════ */
const toSlug = (name) => (name||"")
  .toLowerCase()
  .normalize("NFD").replace(/[̀-ͯ]/g, "") // retirer accents
  .replace(/[^a-z0-9\s-]/g, "")
  .trim()
  .replace(/\s+/g, "-");

const slugToProduct = (slug, products) =>
  products.find(p => toSlug(p.name) === slug);

export { fcfa, darkenHex, timeAgo, toSlug, slugToProduct };
