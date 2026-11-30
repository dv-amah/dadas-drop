// Admin — onglet Catégories
import { useEffect, useState } from "react";
import { PlusCircle, Trash2 as Trash } from "lucide-react";
import { sb, SB_URL, sbHeaders } from "../lib/supabase";
import { CA } from "../config/theme";

/* ──────────────────────────────────────────
   ONGLET CATÉGORIES
────────────────────────────────────────── */
function AdminCatsTab({ cats, setCats, dark }) {
  const text   = dark ? CA.dText : CA.ink;
  const bord   = dark ? CA.dBorder : CA.border;
  const cardBg = dark ? CA.dCard : CA.card;
  const [form, setForm] = useState({ label:"", labelEn:"", soon:false });
  const [saving, setSaving] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [catTrash, setCatTrash] = useState([]);
  const [showTrash, setShowTrash] = useState(false);
  const [draggingCat, setDraggingCat] = useState(null);
  const dragCat = useState({ current:null })[0];
  const longPressC = useState({ current:null })[0];

  // Charger la corbeille catégories depuis Supabase + purge >60j
  useEffect(() => {
    sb.get("announcements", `?id=eq.categories_trash&select=data`)
      .then(rows => {
        const data = rows?.[0]?.data;
        if (!Array.isArray(data)) return;
        const now = Date.now();
        const SIXTY = 60*24*60*60*1000;
        const valid = data.filter(c => {
          if (!c.trashedAt) return true;
          return (now - new Date(c.trashedAt).getTime()) < SIXTY;
        });
        setCatTrash(valid);
        // Si purge effectuée, resauvegarder
        if (valid.length !== data.length) {
          fetch(`${SB_URL}/rest/v1/announcements?id=eq.categories_trash`, {
            method:"PATCH", headers:sbHeaders, body:JSON.stringify({ data:valid })
          }).catch(()=>{});
        }
      })
      .catch(e => console.warn("catTrash load:", e.message));
  }, []);

  // Dictionnaire de secours pour les mots de mode courants (si le service en ligne échoue)
  const FASHION_DICT = {
    "sacs":"Bags", "sac":"Bag", "sacs à main":"Handbags", "sac à main":"Handbag",
    "pochettes":"Clutches", "pochette":"Clutch", "bandoulières":"Shoulder bags",
    "bandoulière":"Shoulder bag", "ceintures":"Belts", "ceinture":"Belt",
    "chaussures":"Shoes", "chaussure":"Shoe", "talons":"Heels", "baskets":"Sneakers",
    "bijoux":"Jewellery", "bijou":"Jewellery", "colliers":"Necklaces", "collier":"Necklace",
    "bracelets":"Bracelets", "bracelet":"Bracelet", "bagues":"Rings", "bague":"Ring",
    "boucles d'oreilles":"Earrings", "montres":"Watches", "montre":"Watch",
    "lunettes":"Glasses", "lunettes de soleil":"Sunglasses",
    "parfums":"Perfumes", "parfum":"Perfume", "gloss":"Gloss", "rouge à lèvres":"Lipstick",
    "maquillage":"Makeup", "cosmétiques":"Cosmetics", "vêtements":"Clothing",
    "vêtement":"Clothing", "robes":"Dresses", "robe":"Dress", "hauts":"Tops",
    "pantalons":"Trousers", "jupes":"Skirts", "vestes":"Jackets", "manteaux":"Coats",
    "écharpes":"Scarves", "écharpe":"Scarf", "foulards":"Scarves", "chapeaux":"Hats",
    "chapeau":"Hat", "casquettes":"Caps", "gants":"Gloves", "portefeuilles":"Wallets",
    "portefeuille":"Wallet", "porte-monnaie":"Coin purses", "valises":"Suitcases",
    "accessoires":"Accessories", "accessoire":"Accessory", "nouveautés":"New arrivals",
    "promotions":"Sale", "soldes":"Sale", "homme":"Men", "femme":"Women",
    "enfant":"Kids", "enfants":"Kids", "unisexe":"Unisex",
  };

  // Traduction en direct avec debounce 800ms + dictionnaire de secours
  useEffect(() => {
    if (!form.label.trim()) { setForm(f=>({...f,labelEn:""})); return; }
    setTranslating(true);
    const timer = setTimeout(async () => {
      const key = form.label.trim().toLowerCase();
      // 1. Vérifier le dictionnaire de secours d'abord (instantané et fiable)
      if (FASHION_DICT[key]) {
        setForm(f => ({...f, labelEn: FASHION_DICT[key]}));
        setTranslating(false);
        return;
      }
      // 2. Sinon, traduction en ligne
      try {
        const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(form.label.trim())}&langpair=fr|en`);
        const data = await res.json();
        const translated = data?.responseData?.translatedText;
        if (translated && translated.toLowerCase() !== form.label.toLowerCase()) {
          // Nettoyer : capitaliser la première lettre
          const clean = translated.charAt(0).toUpperCase() + translated.slice(1);
          setForm(f => ({...f, labelEn: clean}));
        } else {
          // 3. Dernier recours : garder le mot français capitalisé
          setForm(f => ({...f, labelEn: form.label.trim().charAt(0).toUpperCase() + form.label.trim().slice(1)}));
        }
      } catch(e) {
        console.warn("Traduction:", e.message);
        // Si échec total, utiliser le mot français capitalisé
        setForm(f => ({...f, labelEn: form.label.trim().charAt(0).toUpperCase() + form.label.trim().slice(1)}));
      }
      setTranslating(false);
    }, 800);
    return () => clearTimeout(timer);
  }, [form.label]);

  const add = async () => {
    if (!form.label.trim()) return;
    const newId = form.label.toLowerCase().replace(/\s+/g,"-").replace(/[^a-z0-9-]/g,"");
    const exists = cats.some(c =>
      c.id === newId ||
      (c.label||"").toLowerCase().trim() === form.label.toLowerCase().trim()
    );
    if (exists) {
      window.alert(`⚠️ La catégorie "${form.label.trim()}" existe déjà.`);
      return;
    }
    const newCat = { id: newId,
      label:form.label.trim(), labelEn:form.labelEn||form.label.trim(), soon:form.soon };
    const updated = [...cats, newCat];
    setCats(updated);
    setForm({ label:"", labelEn:"", soon:false });
    await saveCats(updated);
  };

  // Helper : sauvegarder les catégories de façon fiable (PATCH forcé)
  const saveCats = async (data) => {
    try {
      // Essayer PATCH d'abord (plus fiable que upsert pour ligne existante)
      const r = await fetch(`${SB_URL}/rest/v1/announcements?id=eq.categories`, {
        method:"PATCH",
        headers:{ ...sbHeaders, Prefer:"return=representation" },
        body: JSON.stringify({ data })
      });
      if (!r.ok) throw new Error(r.status);
      const rows = await r.json();
      // Si PATCH n'a rien modifié (ligne n'existe pas), faire POST
      if (!rows?.length) {
        await sb.post("announcements", { id:"categories", data });
      }
    } catch(e) {
      // Fallback sur upsert
      try { await sb.upsert("announcements", { id:"categories", data }); }
      catch(e2) { console.warn("saveCats:", e2.message); }
    }
  };

  const toggleSoon = async (id) => {
    const updated = cats.map(c=>c.id===id?{...c,soon:!c.soon}:c);
    setCats(updated);
    await saveCats(updated);
  };

  // Sauvegarder la corbeille catégories dans Supabase
  const saveCatTrash = async (data) => {
    try {
      const r = await fetch(`${SB_URL}/rest/v1/announcements?id=eq.categories_trash`, {
        method:"PATCH", headers:{ ...sbHeaders, Prefer:"return=representation" },
        body: JSON.stringify({ data })
      });
      if (!r.ok) throw new Error(r.status);
      const rows = await r.json();
      if (!rows?.length) await sb.post("announcements", { id:"categories_trash", data });
    } catch(e) {
      try { await sb.upsert("announcements", { id:"categories_trash", data }); }
      catch(e2){ console.warn("saveCatTrash:", e2.message); }
    }
  };

  const del = async (id) => {
    if (!window.confirm("Mettre cette catégorie à la corbeille ?")) return;
    const cat = cats.find(c=>c.id===id);
    if (!cat) return;
    const updated = cats.filter(c=>c.id!==id);
    const newTrash = [...catTrash, { ...cat, trashedAt: new Date().toISOString() }];
    setCats(updated);
    setCatTrash(newTrash);
    await saveCats(updated);
    await saveCatTrash(newTrash);
  };

  const restoreCat = async (id) => {
    const cat = catTrash.find(c=>c.id===id);
    if (!cat) return;
    const newTrash = catTrash.filter(c=>c.id!==id);
    const { trashedAt, ...clean } = cat;
    const updated = [...cats, clean];
    setCatTrash(newTrash);
    setCats(updated);
    await saveCats(updated);
    await saveCatTrash(newTrash);
  };

  const deleteForeverCat = async (id) => {
    if (!window.confirm("Supprimer définitivement cette catégorie ?")) return;
    const newTrash = catTrash.filter(c=>c.id!==id);
    setCatTrash(newTrash);
    await saveCatTrash(newTrash);
  };

  // Réordonnancement visuel des catégories (sans Supabase pendant le drag)
  const reorderCats = (fromId, toId) => {
    if (fromId === toId) return;
    setCats(cs => {
      const arr = [...cs];
      const fromIdx = arr.findIndex(c=>c.id===fromId);
      const toIdx = arr.findIndex(c=>c.id===toId);
      if (fromIdx<0||toIdx<0) return arr;
      const [moved] = arr.splice(fromIdx,1);
      arr.splice(toIdx,0,moved);
      return arr;
    });
  };
  const cTouchStart = (e, id) => {
    longPressC.current = setTimeout(() => {
      dragCat.current = id;
      setDraggingCat(id);
      if (navigator.vibrate) navigator.vibrate(30);
    }, 350);
  };
  const cTouchMove = (e) => {
    if (!dragCat.current) {
      if (longPressC.current) { clearTimeout(longPressC.current); longPressC.current=null; }
      return;
    }
    const t = e.touches[0];
    const el = document.elementFromPoint(t.clientX, t.clientY);
    const card = el?.closest("[data-cid]");
    if (card) {
      const overId = card.getAttribute("data-cid");
      if (overId && overId !== dragCat.current) reorderCats(dragCat.current, overId);
    }
    e.preventDefault();
  };
  const cTouchEnd = () => {
    if (longPressC.current) { clearTimeout(longPressC.current); longPressC.current=null; }
    if (dragCat.current) {
      setCats(cs => { saveCats(cs); return cs; });
    }
    dragCat.current = null;
    setDraggingCat(null);
  };

  const inp = { width:"100%", padding:"9px 11px", borderRadius:9,
    border:`1.5px solid ${bord}`, background:dark?CA.dCard:"#fff",
    fontSize:"16px", color:text, fontFamily:"inherit" };

  return (
    <div>
      {/* Header fixe avec bouton corbeille — toujours visible */}
      <div style={{ display:"flex", justifyContent:"space-between",
        alignItems:"center", marginBottom:14, gap:8 }}>
        <span style={{ fontFamily:"Georgia,serif", fontSize:16, color:text }}>
          {showTrash
            ? `🗑 Corbeille — ${catTrash.length} catégorie${catTrash.length>1?"s":""}`
            : `${cats.length} catégorie${cats.length>1?"s":""}`}
        </span>
        <button onClick={() => setShowTrash(v=>!v)}
          style={{ background:showTrash?`${CA.danger}15`:"none",
            color:showTrash?CA.danger:dark?CA.dMute:CA.mute,
            border:`1px solid ${showTrash?CA.danger:dark?CA.dBorder:CA.border}`,
            borderRadius:9, padding:"8px 12px", cursor:"pointer",
            fontSize:12.5, fontWeight:700, display:"flex", alignItems:"center", gap:6 }}>
          {showTrash
            ? "← Retour aux catégories"
            : `🗑 Corbeille${catTrash.length>0?` (${catTrash.length})`:""}`}
        </button>
      </div>

      {/* VUE CORBEILLE */}
      {showTrash && (
        <div>
          {catTrash.length === 0 ? (
            <div style={{ textAlign:"center", padding:"50px 16px",
              color:dark?CA.dMute:"#bbb" }}>
              <span style={{ fontSize:42 }}>🗑</span>
              <p style={{ marginTop:10, fontSize:14 }}>La corbeille est vide.</p>
            </div>
          ) : (
            <div style={{ display:"grid", gap:8 }}>
              {catTrash.map(c => (
                <div key={c.id} style={{ background:cardBg,
                  border:`1px solid ${CA.danger}33`,
                  borderRadius:11, padding:"12px 14px",
                  display:"flex", alignItems:"center", gap:10 }}>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:600, fontSize:14, color:text }}>{c.label}</div>
                    {c.labelEn && (
                      <div style={{ fontSize:12, color:dark?CA.dMute:CA.mute }}>{c.labelEn}</div>
                    )}
                  </div>
                  <button onClick={() => restoreCat(c.id)}
                    style={{ fontSize:12, color:CA.success, background:"none",
                      border:`1px solid ${CA.success}44`, borderRadius:7,
                      padding:"6px 11px", cursor:"pointer", fontWeight:700,
                      whiteSpace:"nowrap" }}>
                    ↩ Restaurer
                  </button>
                  <button onClick={() => deleteForeverCat(c.id)}
                    style={{ width:30, height:30, borderRadius:7,
                      border:`1px solid ${dark?CA.dBorder:CA.border}`,
                      background:"none", cursor:"pointer", display:"grid",
                      placeItems:"center", color:CA.danger, flexShrink:0 }}>
                    <Trash size={12}/>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* VUE NORMALE */}
      {!showTrash && (<>
        {/* Formulaire ajout */}
        <div style={{ background:cardBg, border:`1px solid ${CA.gold}44`,
          borderRadius:14, padding:"16px", marginBottom:16 }}>
          <h4 style={{ fontFamily:"Georgia,serif", fontSize:15, color:text, margin:"0 0 12px" }}>
            ➕ Nouvelle catégorie
          </h4>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:10 }}>
            <label style={{ display:"block" }}>
              <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
                display:"block", marginBottom:3 }}>Nom français *</span>
              <input style={inp} value={form.label}
                onChange={e=>setForm(f=>({...f,label:e.target.value}))}
                placeholder="Ex : Ceintures"/>
            </label>
            <label style={{ display:"block" }}>
              <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
                display:"block", marginBottom:3 }}>Nom anglais</span>
              <div style={{ position:"relative" }}>
                <input style={{ ...inp, opacity:translating?.7:1,
                  paddingRight:translating?"36px":undefined }}
                  value={form.labelEn}
                  onChange={e=>setForm(f=>({...f,labelEn:e.target.value}))}
                  placeholder={translating?"Traduction en cours…":"Traduit automatiquement"}/>
                {translating && (
                  <span style={{ position:"absolute", right:10, top:"50%",
                    transform:"translateY(-50%)", fontSize:14 }}>⏳</span>
                )}
              </div>
            </label>
          </div>
          <label style={{ display:"flex", alignItems:"center", gap:6,
            cursor:"pointer", fontSize:13, color:text, marginBottom:12 }}>
            <input type="checkbox" checked={form.soon}
              onChange={e=>setForm(f=>({...f,soon:e.target.checked}))}/>
            Marquer comme "bientôt disponible"
          </label>
          <button onClick={add}
            style={{ background:CA.ink, color:CA.gold, border:`1px solid ${CA.gold}44`,
              borderRadius:10, padding:"9px 16px", cursor:"pointer",
              fontSize:13, fontWeight:700, display:"flex", alignItems:"center", gap:6 }}>
            <PlusCircle size={14}/> Ajouter la catégorie
          </button>
        </div>

        {/* Liste catégories */}
        <div style={{ display:"grid", gap:8 }}>
          {cats.map((c,idx) => (
            <div key={c.id}
              data-cid={c.id}
              draggable
              onDragStart={e => { dragCat.current=c.id; e.dataTransfer.effectAllowed="move"; }}
              onDragOver={e => e.preventDefault()}
              onDrop={e => { e.preventDefault(); if(dragCat.current){reorderCats(dragCat.current,c.id); setCats(cs=>{saveCats(cs);return cs;});} dragCat.current=null; }}
              onTouchStart={e => cTouchStart(e,c.id)}
              onTouchMove={cTouchMove}
              onTouchEnd={cTouchEnd}
              style={{ background:cardBg, border:`1px solid ${bord}`,
              borderRadius:11, padding:"12px 14px",
              display:"flex", alignItems:"center", gap:10,
              transform:draggingCat===c.id?"scale(1.02)":"scale(1)",
              boxShadow:draggingCat===c.id?"0 6px 18px rgba(0,0,0,.18)":undefined,
              transition:"transform .15s", userSelect:"none", WebkitUserSelect:"none", WebkitTouchCallout:"none" }}>
              <div style={{ flexShrink:0, color:dark?CA.dMute:CA.mute,
                cursor:"grab", fontSize:16, lineHeight:1, userSelect:"none" }}
                title="Maintiens puis glisse pour réordonner">
                ⠿
              </div>
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:600, fontSize:14, color:text }}>{c.label}</div>
                {c.labelEn && <div style={{ fontSize:12, color:dark?CA.dMute:CA.mute }}>{c.labelEn}</div>}
              </div>
              <button onClick={() => toggleSoon(c.id)}
                style={{ padding:"5px 10px", borderRadius:8, fontSize:12, fontWeight:600,
                  border:`1px solid ${c.soon?CA.warning:bord}`,
                  background:c.soon?`${CA.warning}18`:"none",
                  color:c.soon?CA.warning:dark?CA.dMute:CA.mute, cursor:"pointer" }}>
                {c.soon?"⏳ Bientôt":"✅ Actif"}
              </button>
              <button onClick={() => del(c.id)}
                style={{ width:30,height:30,borderRadius:8,border:`1px solid ${bord}`,
                  background:"none",cursor:"pointer",display:"grid",
                  placeItems:"center",color:CA.danger }}>
                <Trash size={12}/>
              </button>
            </div>
          ))}
        </div>
        <p style={{ fontSize:11, color:dark?CA.dMute:CA.mute, marginTop:10, textAlign:"center" }}>
          ✦ Maintiens une catégorie appuyée puis glisse pour réordonner
        </p>
      </>)}
    </div>
  );
}

export { AdminCatsTab };
