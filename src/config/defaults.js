// Réglages par défaut du site et catégories par défaut

/* ════════════════════════════════════════════
   ⚙️ CONFIG PAR DÉFAUT
════════════════════════════════════════════ */
const DEFAULT_CFG = {
  brand:       "DADA'S DROP",
  whatsapp:    "33768745841",
  orangeMoney: "+226 70 00 00 00",
  moovMoney:   "+226 60 00 00 00",
  wave:        "+226 77 00 00 00",
  city:        "Ouagadougou",
  freeFrom:    20000,
  freeDelivery: false,
  heroTitle:   "L'élégance, livrée chez vous.",
  heroSub:     "Sacs & accessoires sélectionnés avec soin, livrés à Ouagadougou.",
  waMessage:   "Bonjour Dada's Drop 👋 Je suis intéressée par vos articles. Pouvez-vous m'aider ?",
  bannerActive: false,
  bannerText:  "",
  bannerColor: "#C9A84C",
  // Couleurs du site (personnalisables)
  colorGold:   "#C9A84C",
  colorCream:  "#FAF6EE",
  colorInk:    "#1A1A1A",
  colorAccent: "#1DC0D4",
  // Thème saisonnier actif ("classic" par défaut)
  theme:       "classic",
  // Paramètres Fondateur (réservés aux fondateurs)
  maintenance: false,
  maintenanceMsg: "Boutique en pause, nous revenons très vite ✦",
  founderPin:  "",   // PIN défini par David
};


const DEFAULT_CATS = [
  { id:"sacs",       label:"Sacs à main",   labelEn:"Handbags",      soon:false },
  { id:"bandoul",    label:"Bandoulières",   labelEn:"Shoulder bags", soon:false },
  { id:"pochettes",  label:"Pochettes",      labelEn:"Clutches",      soon:false },
  { id:"chaussures", label:"Chaussures",     labelEn:"Shoes",         soon:true  },
  { id:"bijoux",     label:"Bijoux",         labelEn:"Jewellery",     soon:true  },
  { id:"parfums",    label:"Parfums",        labelEn:"Perfumes",      soon:true  },
  { id:"gloss",      label:"Gloss",          labelEn:"Gloss",         soon:true  },
  { id:"vetements",  label:"Vêtements",      labelEn:"Clothing",      soon:true  },
];

export { DEFAULT_CFG, DEFAULT_CATS };
