// Données de démonstration (utilisées si Supabase ne répond pas)

/* ════════════════════════════════════════════
   🛍 PRODUITS DÉMO
════════════════════════════════════════════ */
const DEMO_PRODUCTS = [
  { id:1, name:"Mini Boston Rose", brand:"Coach", price:25000, cat:"sacs",
    stock:3, isNew:true, isBest:true, isPinned:false, isHidden:false, discount:0,
    accent:["#F4A0B0","#E8175D"],
    imgs:["https://i.ibb.co/XrgMg8kL/dc4bf9bd-aa95-47aa-9e7f-f7fa7061b61d.jpg","","",""],
    desc:"Petit sac Boston Coach monogrammé rose poudré, double anse + bandoulière réglable, finitions dorées.",
    variants:[
      { type:"color", label:"Rose poudré",  hex:"#F4A0B0", stock:2 },
      { type:"color", label:"Rose fuchsia", hex:"#E8175D", stock:1 },
    ]
  },
  { id:2, name:"Mini Boston Bleu Denim", brand:"Coach", price:25000, cat:"sacs",
    stock:2, isNew:true, isBest:true, isPinned:false, isHidden:false, discount:0,
    accent:["#A8C4D8","#5A8FAA"],
    imgs:["https://i.ibb.co/v4XQcD1Z/d3766d6c-cc2d-4fe4-ae36-128d07fbb530.jpg","","",""],
    desc:"Mini Boston Coach en denim bleu ciel, look estival et frais. Bandoulière incluse.",
    variants:[]
  },
  { id:3, name:"Coach Torry Camel", brand:"Coach", price:22000, cat:"bandoul",
    stock:4, isNew:false, isBest:true, isPinned:false, isHidden:false, discount:0,
    accent:["#C49060","#8B5E30"],
    imgs:["https://i.ibb.co/rKMpTt3v/4ab98af4-0144-4abe-afd8-ae9e7001e0c8.jpg","","",""],
    desc:"Sac Torry Coach monogrammé camel et cognac, chaîne dorée, look baguette très tendance.",
    variants:[
      { type:"color", label:"Camel",  hex:"#C49060", stock:2 },
      { type:"color", label:"Cognac", hex:"#8B5E30", stock:2 },
    ]
  },
  { id:4, name:"Mini Boston Beige & Blanc", brand:"Coach", price:24000, cat:"sacs",
    stock:5, isNew:true, isBest:false, isPinned:false, isHidden:false, discount:0,
    accent:["#E8DFC8","#C8B89A"],
    imgs:["https://i.ibb.co/0yZqtSWT/0eeb033d-192f-45d6-8e60-480ff04c63ea.jpg","","",""],
    desc:"Mini Boston Coach beige signature avec anses blanches, ultra élégant et polyvalent.",
    variants:[]
  },
  { id:5, name:"Tabby Coach — 8 coloris", brand:"Coach", price:35000, cat:"bandoul",
    stock:8, isNew:true, isBest:true, isPinned:false, isHidden:false, discount:0,
    accent:["#2A2A2A","#8B1A1A"],
    imgs:["https://i.ibb.co/nNPrjH0V/3edfe0d8-9988-4d70-adb8-bfea6d9a4c0c.jpg","","",""],
    desc:"L'iconique Tabby Coach matelassé, chaîne dorée. 8 coloris disponibles. Précisez votre choix.",
    variants:[
      { type:"color", label:"Noir",    hex:"#1A1A1A", stock:2 },
      { type:"color", label:"Bordeaux",hex:"#8B1A1A", stock:2 },
      { type:"color", label:"Camel",   hex:"#C49060", stock:2 },
      { type:"color", label:"Blanc",   hex:"#F5F0E8", stock:2 },
    ]
  },
];

const DEMO_PROMOS = [
  { code:"DADA10",     discount:10, maxUses:50,  uses:3,  active:true },
  { code:"BIENVENUE",  discount:15, maxUses:100, uses:12, active:true },
];

const DEMO_ORDERS_TRACK = {
  "DD-001":{ status:1, name:"Awa Traoré",    items:["Mini Boston Rose x1"],              total:25000, date:"10/06/2025", phone:"70112233" },
  "DD-002":{ status:2, name:"Fatou Diallo",  items:["Mini Boston Bleu Denim x2"],        total:50000, date:"12/06/2025", phone:"76445566" },
  "DD-003":{ status:3, name:"Mariam Koné",   items:["Coach Torry Camel x1","Tabby x1"], total:57000, date:"08/06/2025", phone:"65778899" },
};

export { DEMO_PRODUCTS, DEMO_PROMOS, DEMO_ORDERS_TRACK };
