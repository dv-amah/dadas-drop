// Admin — onglet Produits (ajout, édition, variantes, stock)
import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Edit, Plus, PlusCircle, Save, Trash2 as Trash, X } from "lucide-react";
import { sb } from "../lib/supabase";
import { C, CA } from "../config/theme";
import { StarRating } from "../components/common";
import { ABadge } from "./widgets";

/* ──────────────────────────────────────────
   ONGLET PRODUITS
────────────────────────────────────────── */
function AdminProductsTab({ products, setProducts, cats, dark }) {
  const text = dark ? CA.dText : CA.ink;
  const bord = dark ? CA.dBorder : CA.border;
  const cardBg = dark ? CA.dCard : CA.card;

  const emptyForm = {
    name:"", brand:"", price:"", cat: cats[0]?.id||"sacs",
    stock:"", isNew:false, isBest:false, isPinned:false, isHidden:false,
    discount:0, desc:"", descEn:"", imgs:["","","",""],
    variants:[], // [{ type:"color"|"size", label:"", hex:"", stock:0 }]
  };
  const [showForm, setShowForm] = useState(false);
  const [editP, setEditP]       = useState(null);
  const [saving, setSaving]     = useState(false);
  const [form, setForm]         = useState(emptyForm);
  const [newVariant, setNewVariant] = useState({ type:"color", label:"", hex:"#C9A84C", stock:"" });
  const [selectedIds, setSelectedIds] = useState([]);
  const [productTrash, setProductTrash] = useState([]);
  const [showTrash, setShowTrash] = useState(false);
  const [trashSelectedIds, setTrashSelectedIds] = useState([]);
  const [draggingPid, setDraggingPid] = useState(null);
  const [expandedVar, setExpandedVar] = useState(null);
  const dragPid = useState({ current:null })[0];
  const longPressP = useState({ current:null })[0];

  // Charger la corbeille depuis Supabase (produits avec trashed_at) + purge >60j
  useEffect(() => {
    sb.get("products", `?trashed_at=not.is.null&select=*`)
      .then(async rows => {
        if (!rows?.length) return;
        const now = Date.now();
        const SIXTY = 60*24*60*60*1000;
        const stillValid = [];
        for (const p of rows) {
          const age = now - new Date(p.trashed_at).getTime();
          if (age > SIXTY) {
            // Plus de 60 jours → suppression définitive
            try { await sb.del("products", p.id); } catch {}
          } else {
            stillValid.push({
              ...p,
              isNew:p.is_new??false, isBest:p.is_best??false,
              isPinned:p.is_pinned??false, isHidden:p.is_hidden??false,
              desc:p.description??p.desc??"", descEn:p.description_en??p.descEn??"", imgs:p.imgs||[],
              accent:p.accent||[], variants:p.variants||[],
              rating:p.rating||0, ratingCount:p.rating_count||0, isPreorder:p.is_preorder??false,
            });
          }
        }
        setProductTrash(stillValid);
      })
      .catch(e => console.warn("trash load:", e.message));
  }, []);

  const setF = k => e => setForm(f => ({...f, [k]: e.target.type==="checkbox"?e.target.checked:e.target.value}));
  const inp = { width:"100%", padding:"9px 11px", borderRadius:9,
    border:`1.5px solid ${bord}`, background:dark?CA.dCard:"#fff",
    fontSize:"16px", color:text, fontFamily:"inherit" };

  const startNew  = () => { setForm(emptyForm); setEditP(null); setShowForm(true); window.scrollTo({ top:0, behavior:"smooth" }); };
  const startEdit = p => {
    const imgs = p.imgs||[];
    setForm({ ...p, price:String(p.price), stock:String(p.stock),
      discount:String(p.discount||0),
      imgs:[imgs[0]||"",imgs[1]||"",imgs[2]||"",imgs[3]||""],
      variants:p.variants||[] });
    setEditP(p); setShowForm(true);
    window.scrollTo({ top:0, behavior:"smooth" });
  };

  const addVariant = () => {
    if (!newVariant.label.trim()) return;
    setForm(f => ({...f, variants:[...f.variants, {
      ...newVariant, stock:parseInt(newVariant.stock)||0
    }]}));
    setNewVariant({ type:newVariant.type, label:"", hex:"#C9A84C", stock:"" });
  };
  const removeVariant = idx => setForm(f => ({...f, variants:f.variants.filter((_,i)=>i!==idx)}));
  const setVariantImg = (i, j, val) => setForm(f => {
    const variants = f.variants.map((v, vi) => {
      if (vi !== i) return v;
      const imgs = [...(v.imgs || ["","","",""])];
      imgs[j] = val;
      return { ...v, imgs };
    });
    return { ...f, variants };
  });

  const save = async () => {
    if (!form.name||!form.price) return;
    setSaving(true);
    const localP = { ...form, id:editP?editP.id:Date.now(),
      price:parseInt(form.price)||0, stock:parseInt(form.stock)||0,
      discount:parseInt(form.discount)||0,
      imgs:(form.imgs||[]).filter(u=>u.trim()!=="") };
    // Colonnes qui existent dans Supabase
    const sbP = {
      name:         localP.name,
      name_en:      localP.name,
      brand:        localP.brand,
      price:        localP.price,
      cat:          localP.cat,
      cat_en:       localP.cat,
      stock:        localP.stock,
      is_new:       !!localP.isNew,
      is_best:      !!localP.isBest,
      is_pinned:    !!localP.isPinned,
      is_hidden:    !!localP.isHidden,
      description:  localP.desc||"",
      description_en: localP.descEn||"",
      imgs:         localP.imgs||[],
      accent:       localP.accent||[],
      discount:     localP.discount||0,
      variants:     localP.variants||[],
      rating:       localP.rating||0,
      rating_count: localP.ratingCount||0,
      is_preorder:  !!localP.isPreorder,
    };
    if (editP) {
      setProducts(ps=>ps.map(x=>x.id===editP.id?localP:x));
      try {
        await sb.patch("products",editP.id,sbP);
      } catch(e){
        console.warn("save patch échec:", e.message);
        // Réessayer sans les colonnes optionnelles récentes (si SQL pas à jour)
        const { is_preorder, ...safe } = sbP;
        try { await sb.patch("products",editP.id,safe); }
        catch(e2){ window.alert("⚠️ Erreur d'enregistrement. Vérifiez votre connexion."); }
      }
    } else {
      setProducts(ps=>[...ps,localP]);
      try {
        await sb.post("products",sbP);
      } catch(e){
        console.warn("save post échec:", e.message);
        const { is_preorder, ...safe } = sbP;
        try { await sb.post("products",safe); }
        catch(e2){ window.alert("⚠️ Erreur d'enregistrement. Vérifiez votre connexion."); }
      }
    }
    setSaving(false); setEditP(null); setShowForm(false);
  };

  const moveToTrash = async (id) => {
    if (!window.confirm("Mettre cet article à la corbeille ?")) return;
    const p = products.find(x=>x.id===id);
    if (!p) return;
    const now = new Date().toISOString();
    setProducts(ps=>ps.filter(x=>x.id!==id));
    setProductTrash(ts=>[...ts, {...p, trashed_at:now}]);
    setSelectedIds(ids=>ids.filter(x=>x!==id));
    try { await sb.patch("products", id, { trashed_at: now }); } catch(e){console.warn(e.message);}
  };

  const deleteSelected = async () => {
    if (!selectedIds.length) return;
    if (!window.confirm(`Mettre ${selectedIds.length} article${selectedIds.length>1?"s":""} à la corbeille ?`)) return;
    const now = new Date().toISOString();
    const toTrash = products.filter(p=>selectedIds.includes(p.id));
    const ids = [...selectedIds];
    setProducts(ps=>ps.filter(p=>!selectedIds.includes(p.id)));
    setProductTrash(ts=>[...ts,...toTrash.map(p=>({...p,trashed_at:now}))]);
    setSelectedIds([]);
    for (const id of ids) {
      try { await sb.patch("products", id, { trashed_at: now }); } catch(e){console.warn(e.message);}
    }
  };

  const restoreProduct = async (id) => {
    const p = productTrash.find(x=>x.id===id);
    if (!p) return;
    setProductTrash(ts=>ts.filter(x=>x.id!==id));
    setProducts(ps=>[{...p, trashed_at:null},...ps]);
    try { await sb.patch("products", id, { trashed_at: null }); } catch(e){console.warn(e.message);}
  };

  const deleteForeverProduct = async (id) => {
    if (!window.confirm("⚠️ Supprimer définitivement ? Irréversible.")) return;
    setProductTrash(ts=>ts.filter(x=>x.id!==id));
    try { await sb.del("products",id); } catch(e){console.warn(e.message);}
  };

  const toggleSelect = (id) => {
    setSelectedIds(ids=>ids.includes(id)?ids.filter(x=>x!==id):[...ids,id]);
  };

  const toggleTrashSelect = (id) => {
    setTrashSelectedIds(ids=>ids.includes(id)?ids.filter(x=>x!==id):[...ids,id]);
  };

  const restoreSelected = async () => {
    if (!trashSelectedIds.length) return;
    const toRestore = productTrash.filter(p=>trashSelectedIds.includes(p.id));
    const ids = [...trashSelectedIds];
    setProductTrash(ts=>ts.filter(p=>!trashSelectedIds.includes(p.id)));
    setProducts(ps=>[...toRestore.map(p=>({...p,trashed_at:null})), ...ps]);
    setTrashSelectedIds([]);
    for (const id of ids) {
      try { await sb.patch("products", id, { trashed_at: null }); } catch(e){console.warn(e.message);}
    }
  };

  const deleteSelectedForever = async () => {
    if (!trashSelectedIds.length) return;
    if (!window.confirm(`Supprimer définitivement ${trashSelectedIds.length} article${trashSelectedIds.length>1?"s":""} ? Irréversible.`)) return;
    const ids = [...trashSelectedIds];
    setProductTrash(ts=>ts.filter(p=>!ids.includes(p.id)));
    setTrashSelectedIds([]);
    for (const id of ids) {
      try { await sb.del("products", id); } catch(e){console.warn(e.message);}
    }
  };

  const toggleProp = async (id, prop) => {
    setProducts(ps=>ps.map(p=>p.id===id?{...p,[prop]:!p[prop]}:p));
    const p = products.find(x=>x.id===id);
    // Convertir camelCase → snake_case pour Supabase
    const sbProp = { isPinned:"is_pinned", isHidden:"is_hidden",
      isNew:"is_new", isBest:"is_best" }[prop] || prop;
    try { await sb.patch("products",id,{[sbProp]:!p[prop]}); } catch(e){console.warn(e.message);}
  };

  // Réordonner les produits (drag & drop appui long)
  // Réordonnancement visuel uniquement (pas de Supabase pendant le drag)
  const reorderProducts = (fromId, toId) => {
    if (fromId === toId) return;
    setProducts(ps => {
      const arr = [...ps];
      const fromIdx = arr.findIndex(p=>p.id===fromId);
      const toIdx = arr.findIndex(p=>p.id===toId);
      if (fromIdx<0||toIdx<0) return arr;
      const [moved] = arr.splice(fromIdx,1);
      arr.splice(toIdx,0,moved);
      return arr;
    });
  };
  const pTouchStart = (e, id) => {
    longPressP.current = setTimeout(() => {
      dragPid.current = id;
      setDraggingPid(id);
      // léger retour haptique si dispo
      if (navigator.vibrate) navigator.vibrate(30);
    }, 350);
  };
  const pTouchMove = (e) => {
    // Si on n'a pas encore activé le drag, annuler le timer (c'est un scroll)
    if (!dragPid.current) {
      if (longPressP.current) { clearTimeout(longPressP.current); longPressP.current=null; }
      return;
    }
    const t = e.touches[0];
    const el = document.elementFromPoint(t.clientX, t.clientY);
    const card = el?.closest("[data-pid]");
    if (card) {
      const overId = parseInt(card.getAttribute("data-pid"));
      if (overId && overId !== dragPid.current) {
        reorderProducts(dragPid.current, overId);
      }
    }
    e.preventDefault();
  };
  const pTouchEnd = () => {
    if (longPressP.current) { clearTimeout(longPressP.current); longPressP.current=null; }
    if (dragPid.current) {
      // Persister le nouvel ordre une seule fois, à la fin
      setProducts(ps => {
        ps.forEach((p,i) => { sb.patch("products", p.id, { sort_order:i }).catch(()=>{}); });
        return ps;
      });
    }
    dragPid.current = null;
    setDraggingPid(null);
  };

  const variantType = form.variants[0]?.type || newVariant.type;

  return (
    <div style={{ width:"100%", maxWidth:"100%", boxSizing:"border-box", overflowX:"hidden" }}>
      {/* Header */}
      <div style={{ display:"flex", justifyContent:"space-between",
        alignItems:"center", marginBottom:10, flexWrap:"wrap", gap:8 }}>
        <span style={{ fontFamily:"Georgia,serif", fontSize:16, color:text }}>
          {showTrash
            ? `🗑 Corbeille — ${productTrash.length} article${productTrash.length>1?"s":""}`
            : <>{products.length} articles
              {products.filter(p=>p.isPinned).length>0 &&
                <span style={{ fontSize:12, color:CA.gold, marginLeft:8 }}>
                  📌 {products.filter(p=>p.isPinned).length}
                </span>}</>}
        </span>
        <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
          {/* Bouton bascule corbeille */}
          <button onClick={() => { setShowTrash(v=>!v); setSelectedIds([]); setTrashSelectedIds([]); }}
            style={{ background:showTrash?`${CA.danger}15`:"none",
              color:showTrash?CA.danger:dark?CA.dMute:CA.mute,
              border:`1px solid ${showTrash?CA.danger:dark?CA.dBorder:CA.border}`,
              borderRadius:9, padding:"8px 10px", cursor:"pointer",
              fontSize:12, fontWeight:600, display:"flex", alignItems:"center", gap:5 }}>
            {showTrash ? "← Retour" : `🗑 Corbeille${productTrash.length>0?` (${productTrash.length})`:""}`}
          </button>
          {!showTrash && selectedIds.length > 0 && (
            <button onClick={deleteSelected}
              style={{ background:CA.danger, color:"#fff", border:"none",
                borderRadius:9, padding:"8px 12px", cursor:"pointer",
                fontSize:12.5, fontWeight:700, display:"flex", alignItems:"center", gap:5 }}>
              <Trash size={13}/> Corbeille ({selectedIds.length})
            </button>
          )}
          {!showTrash && selectedIds.length === 0 && products.length > 0 && (
            <button onClick={() => setSelectedIds(products.map(p=>p.id))}
              style={{ background:"none", color:dark?CA.dMute:CA.mute,
                border:`1px solid ${dark?CA.dBorder:CA.border}`,
                borderRadius:9, padding:"8px 10px", cursor:"pointer",
                fontSize:12, fontWeight:600 }}>
              ☐ Tout
            </button>
          )}
          {!showTrash && selectedIds.length > 0 && (
            <button onClick={() => setSelectedIds([])}
              style={{ background:"none", color:dark?CA.dMute:CA.mute,
                border:`1px solid ${dark?CA.dBorder:CA.border}`,
                borderRadius:9, padding:"8px 10px", cursor:"pointer",
                fontSize:12, fontWeight:600 }}>
              ✕
            </button>
          )}
          {!showTrash && (
            <button onClick={startNew}
              style={{ background:CA.ink, color:CA.gold, border:`1px solid ${CA.gold}44`,
                borderRadius:10, padding:"9px 14px", cursor:"pointer",
                fontSize:13, fontWeight:700, display:"flex", alignItems:"center", gap:6 }}>
              <PlusCircle size={14}/> Ajouter
            </button>
          )}
        </div>
      </div>

      {/* VUE CORBEILLE DÉDIÉE */}
      {showTrash && (
        <div>
          {productTrash.length === 0 ? (
            <div style={{ textAlign:"center", padding:"50px 16px", color:dark?CA.dMute:"#bbb" }}>
              <span style={{ fontSize:42 }}>🗑</span>
              <p style={{ marginTop:10, fontSize:14 }}>La corbeille est vide.</p>
            </div>
          ) : (<>
            {/* Actions corbeille */}
            <div style={{ display:"flex", gap:8, marginBottom:12, flexWrap:"wrap" }}>
              {trashSelectedIds.length > 0 ? (<>
                <button onClick={restoreSelected}
                  style={{ background:CA.success, color:"#fff", border:"none",
                    borderRadius:9, padding:"8px 12px", cursor:"pointer",
                    fontSize:12.5, fontWeight:700, display:"flex", alignItems:"center", gap:5 }}>
                  ↩ Restaurer ({trashSelectedIds.length})
                </button>
                <button onClick={deleteSelectedForever}
                  style={{ background:"none", color:CA.danger, border:`1px solid ${CA.danger}`,
                    borderRadius:9, padding:"8px 12px", cursor:"pointer",
                    fontSize:12.5, fontWeight:700, display:"flex", alignItems:"center", gap:5 }}>
                  <Trash size={12}/> Supprimer ({trashSelectedIds.length})
                </button>
                <button onClick={() => setTrashSelectedIds([])}
                  style={{ background:"none", color:dark?CA.dMute:CA.mute,
                    border:`1px solid ${dark?CA.dBorder:CA.border}`,
                    borderRadius:9, padding:"8px 10px", cursor:"pointer",
                    fontSize:12, fontWeight:600 }}>✕</button>
              </>) : (
                <button onClick={() => setTrashSelectedIds(productTrash.map(p=>p.id))}
                  style={{ background:"none", color:dark?CA.dMute:CA.mute,
                    border:`1px solid ${dark?CA.dBorder:CA.border}`,
                    borderRadius:9, padding:"8px 10px", cursor:"pointer",
                    fontSize:12, fontWeight:600 }}>
                  ☐ Tout sélectionner
                </button>
              )}
            </div>
            {/* Liste corbeille */}
            <div style={{ display:"grid", gap:8 }}>
              {productTrash.map(p => {
                const isSel = trashSelectedIds.includes(p.id);
                return (
                  <div key={p.id} style={{ background:isSel?`${CA.gold}10`:cardBg,
                    border:`1px solid ${isSel?CA.gold:bord}`, borderRadius:11,
                    padding:"10px 12px", display:"flex", alignItems:"center", gap:10,
                    boxSizing:"border-box", width:"100%" }}>
                    <button onClick={() => toggleTrashSelect(p.id)}
                      style={{ width:22, height:22, borderRadius:6, flexShrink:0,
                        border:`2px solid ${isSel?CA.gold:bord}`,
                        background:isSel?CA.gold:"transparent", cursor:"pointer",
                        display:"grid", placeItems:"center", color:"#fff", fontSize:12 }}>
                      {isSel ? "✓" : ""}
                    </button>
                    <div style={{ width:42, height:42, borderRadius:7, overflow:"hidden",
                      flexShrink:0, background:C.creamD }}>
                      {p.imgs?.[0] ? <img src={p.imgs[0]} alt={p.name}
                        style={{ width:"100%",height:"100%",objectFit:"cover" }}/>
                        : <div style={{ width:"100%",height:"100%",display:"grid",placeItems:"center" }}>👜</div>}
                    </div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:13, color:text, fontWeight:600,
                        whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{p.name}</div>
                      <div style={{ fontSize:11.5, color:dark?CA.dMute:CA.mute }}>
                        {(p.price||0).toLocaleString("fr-FR")} FCFA
                      </div>
                    </div>
                    <button onClick={() => { setProductTrash(ts=>ts.filter(x=>x.id!==p.id)); setProducts(ps=>[p,...ps]); }}
                      style={{ fontSize:11.5, color:CA.success, background:"none",
                        border:`1px solid ${CA.success}44`, borderRadius:7,
                        padding:"5px 9px", cursor:"pointer", fontWeight:700,
                        whiteSpace:"nowrap", flexShrink:0 }}>
                      ↩
                    </button>
                    <button onClick={() => deleteForeverProduct(p.id)}
                      style={{ width:28, height:28, borderRadius:7, border:`1px solid ${bord}`,
                        background:"none", cursor:"pointer", display:"grid",
                        placeItems:"center", color:CA.danger, flexShrink:0 }}>
                      <Trash size={12}/>
                    </button>
                  </div>
                );
              })}
            </div>
          </>)}
        </div>
      )}

      {/* Formulaire */}
      {!showTrash && showForm && (
        <div style={{ background:cardBg, border:`1px solid ${CA.gold}55`,
          borderRadius:14, padding:"18px", marginBottom:16 }}>
          <h4 style={{ fontFamily:"Georgia,serif", fontSize:16, color:text,
            margin:"0 0 16px" }}>
            {editP?"Modifier l'article":"Nouvel article"}
          </h4>

          {/* Grille 2 colonnes */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:10 }}>
            <label style={{ display:"block" }}>
              <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
                display:"block", marginBottom:3 }}>Nom *</span>
              <input style={inp} value={form.name||""} onChange={setF("name")}
                placeholder="Mini Boston Rose"/>
            </label>
            <label style={{ display:"block" }}>
              <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
                display:"block", marginBottom:3 }}>Marque *</span>
              <input style={inp} value={form.brand||""} onChange={setF("brand")}
                placeholder="Coach, Gucci…"/>
            </label>
            <label style={{ display:"block" }}>
              <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
                display:"block", marginBottom:3 }}>Prix FCFA *</span>
              <input style={inp} type="number" value={form.price||""} onChange={setF("price")}
                placeholder="25000"/>
            </label>
            <label style={{ display:"block" }}>
              <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
                display:"block", marginBottom:3 }}>
                Réduction %
                {form.discount>0 && form.price && (
                  <span style={{ color:CA.gold, marginLeft:4 }}>
                    → {Math.round((parseInt(form.price)||0)*(1-(parseInt(form.discount)||0)/100)).toLocaleString("fr-FR")} FCFA
                  </span>
                )}
              </span>
              <input style={inp} type="number" min="0" max="90"
                value={form.discount===0||form.discount==="0"||!form.discount?"":form.discount}
                onChange={setF("discount")} placeholder="0 = pas de promo"/>
            </label>
            <label style={{ display:"block" }}>
              <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
                display:"block", marginBottom:3 }}>Stock *</span>
              <input style={inp} type="number" value={form.stock||""} onChange={setF("stock")}
                placeholder="5"/>
            </label>
            <label style={{ display:"block" }}>
              <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
                display:"block", marginBottom:3 }}>Catégorie *</span>
              <select style={inp} value={form.cat||""} onChange={setF("cat")}>
                {cats.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </label>
          </div>

          {/* 4 photos */}
          <div style={{ marginBottom:12 }}>
            <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
              display:"block", marginBottom:6 }}>Photos (4 URLs max)</span>
            <div style={{ display:"grid", gap:7 }}>
              {[0,1,2,3].map(i => (
                <div key={i} style={{ display:"flex", gap:8, alignItems:"center" }}>
                  <span style={{ fontSize:10, color:dark?CA.dMute:CA.mute,
                    width:52, flexShrink:0 }}>
                    Photo {i+1}{i===0?" *":""}
                  </span>
                  <input style={{ ...inp, marginBottom:0 }}
                    value={form.imgs?.[i]||""}
                    onChange={e=>setForm(f=>{const imgs=[...(f.imgs||["","","",""])];imgs[i]=e.target.value;return{...f,imgs};})}
                    placeholder="https://i.ibb.co/…"/>
                  {form.imgs?.[i] && (
                    <div style={{ width:34,height:34,borderRadius:6,overflow:"hidden",flexShrink:0 }}>
                      <img src={form.imgs[i]} alt="" style={{ width:"100%",height:"100%",objectFit:"cover" }}
                        onError={e=>e.target.style.opacity=".2"}/>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Description */}
          <label style={{ display:"block", marginBottom:12 }}>
            <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
              display:"block", marginBottom:3 }}>Description (français)</span>
            <textarea style={{ ...inp, resize:"vertical" }} rows={2}
              value={form.desc||""} onChange={setF("desc")}/>
          </label>
          <label style={{ display:"block", marginBottom:12 }}>
            <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
              display:"block", marginBottom:3 }}>Description (anglais) — optionnel</span>
            <textarea style={{ ...inp, resize:"vertical" }} rows={2}
              placeholder="Affichée aux clientes quand le site est en anglais. Laisse vide pour garder le français."
              value={form.descEn||""} onChange={setF("descEn")}/>
          </label>

          {/* Variantes */}
          <div style={{ marginBottom:12 }}>
            <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
              display:"block", marginBottom:6 }}>Variantes (couleurs / tailles / pointures)</span>

            {/* Type de variante */}
            <div style={{ display:"flex", gap:6, marginBottom:8 }}>
              {[["color","🎨 Couleurs"],["size","📏 Tailles/Pointures"]].map(([type,label]) => (
                <button key={type}
                  onClick={() => setNewVariant(v=>({...v,type}))}
                  style={{ flex:1, padding:"7px", borderRadius:8, fontSize:12,
                    fontWeight:600, cursor:"pointer",
                    border:`1.5px solid ${newVariant.type===type?CA.gold:bord}`,
                    background:newVariant.type===type?CA.ink:"none",
                    color:newVariant.type===type?CA.gold:text }}>
                  {label}
                </button>
              ))}
            </div>

            {/* Liste variantes existantes */}
            {form.variants.length>0 && (
              <div style={{ display:"flex", flexWrap:"wrap", gap:7, marginBottom:8 }}>
                {form.variants.map((v,i) => (
                  <div key={i} style={{ display:"flex", alignItems:"center", gap:5,
                    padding:"5px 10px", borderRadius:20,
                    background:dark?CA.dBorder:CA.creamD,
                    border:`1px solid ${bord}` }}>
                    {v.type==="color" && (
                      <div style={{ width:14,height:14,borderRadius:999,
                        background:v.hex,border:"1px solid rgba(0,0,0,.15)" }}/>
                    )}
                    <span style={{ fontSize:12, color:text }}>{v.label}</span>
                    <span style={{ fontSize:10, color:CA.mute }}>(stock:{v.stock})</span>
                    <button onClick={() => removeVariant(i)}
                      style={{ border:"none",background:"none",
                        cursor:"pointer",color:CA.danger,padding:0,lineHeight:1 }}>
                      <X size={11}/>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Ajouter une variante */}
            <div style={{ display:"flex", gap:7, alignItems:"flex-end", flexWrap:"wrap" }}>
              {newVariant.type==="color" && (
                <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                  <input type="color" value={newVariant.hex}
                    onChange={e=>setNewVariant(v=>({...v,hex:e.target.value}))}
                    style={{ width:38,height:34,borderRadius:7,
                      border:`1px solid ${bord}`,cursor:"pointer",padding:2 }}/>
                </div>
              )}
              <input value={newVariant.label}
                onChange={e=>setNewVariant(v=>({...v,label:e.target.value}))}
                placeholder={newVariant.type==="color"?"Ex: Rose poudré":"Ex: 38 ou M"}
                style={{ ...inp, flex:1, minWidth:100, marginBottom:0 }}/>
              <input type="number" value={newVariant.stock}
                onChange={e=>setNewVariant(v=>({...v,stock:e.target.value}))}
                placeholder="Stock"
                style={{ ...inp, width:72, marginBottom:0 }}/>
              <button onClick={addVariant}
                style={{ background:CA.ink, color:CA.gold,
                  border:`1px solid ${CA.gold}44`, borderRadius:9,
                  padding:"9px 12px", cursor:"pointer",
                  fontSize:13, fontWeight:700,
                  display:"flex", alignItems:"center", gap:5, flexShrink:0 }}>
                <Plus size={13}/> Ajouter
              </button>
            </div>
          </div>

          {/* 📸 Photos par couleur (Shein-style) */}
          {form.variants.some(v => v.type === "color") && (
            <div style={{ marginBottom:14, padding:"11px 12px", borderRadius:10,
              background:dark?CA.dCard:CA.creamD, border:`1px solid ${bord}` }}>
              <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
                display:"block", marginBottom:3 }}>📸 Photos par couleur (optionnel)</span>
              <span style={{ fontSize:10.5, color:CA.mute, display:"block",
                marginBottom:9, lineHeight:1.45 }}>
                Quand la cliente choisit cette couleur sur la fiche, ses photos remplacent
                celles du produit. Laisse vide pour garder les photos principales.
              </span>
              {form.variants.map((v, i) => {
                if (v.type !== "color") return null;
                const filled = (v.imgs || []).filter(u => u && u.trim() !== "").length;
                const open = expandedVar === i;
                return (
                  <div key={i} style={{ marginBottom:7, border:`1px solid ${bord}`,
                    borderRadius:8, overflow:"hidden", background:dark?CA.dCard:"#fff" }}>
                    <button onClick={() => setExpandedVar(open ? null : i)}
                      style={{ width:"100%", display:"flex", alignItems:"center", gap:8,
                        padding:"9px 11px", background:"none", border:"none",
                        cursor:"pointer", color:text, fontFamily:"inherit" }}>
                      <div style={{ width:16, height:16, borderRadius:999, flexShrink:0,
                        background:v.hex, border:"1px solid rgba(0,0,0,.15)" }}/>
                      <span style={{ fontSize:12.5, fontWeight:600, flex:1, textAlign:"left" }}>
                        {v.label}
                      </span>
                      <span style={{ fontSize:10.5, fontWeight:600,
                        color: filled>0?CA.gold:CA.mute }}>🖼 {filled}/4</span>
                      {open ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}
                    </button>
                    {open && (
                      <div style={{ padding:"0 11px 11px", display:"grid", gap:6 }}>
                        {[0,1,2,3].map(j => (
                          <div key={j} style={{ display:"flex", gap:8, alignItems:"center" }}>
                            <span style={{ fontSize:10, color:CA.mute, width:48, flexShrink:0 }}>
                              Photo {j+1}
                            </span>
                            <input style={{ ...inp, marginBottom:0, fontSize:"15px", padding:"7px 9px" }}
                              value={v.imgs?.[j] || ""}
                              onChange={e => setVariantImg(i, j, e.target.value)}
                              placeholder="https://i.ibb.co/…"/>
                            {v.imgs?.[j] && (
                              <div style={{ width:30, height:30, borderRadius:6,
                                overflow:"hidden", flexShrink:0 }}>
                                <img src={v.imgs[j]} alt="" style={{ width:"100%", height:"100%", objectFit:"cover" }}
                                  onError={e => e.target.style.opacity=".2"}/>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Note manuelle */}
          <div style={{ marginBottom:14 }}>
            <span style={{ fontSize:11, fontWeight:600, color:dark?CA.dMute:CA.mute,
              display:"block", marginBottom:5 }}>
              Note manuelle (si pas encore d'avis clients)
            </span>
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              <StarRating
                rating={form.rating||0} size={24} interactive
                onRate={v=>setForm(f=>({...f,rating:v}))}/>
              {form.rating>0 && (
                <button onClick={()=>setForm(f=>({...f,rating:0}))}
                  style={{ fontSize:11, color:CA.mute, background:"none",
                    border:"none", cursor:"pointer" }}>
                  Retirer
                </button>
              )}
            </div>
          </div>
          {/* Options */}
          <div style={{ display:"flex", flexWrap:"wrap", gap:12, marginBottom:14 }}>
            {[
              { k:"isNew",    label:"🆕 Nouveauté" },
              { k:"isBest",   label:"✦ Badge TOP" },
              { k:"isPinned", label:"📌 Épingler" },
              { k:"isHidden", label:"🙈 Masquer" },
              { k:"isPreorder", label:"🕒 Précommande" },
            ].map(({ k, label }) => (
              <label key={k} style={{ display:"flex", alignItems:"center",
                gap:6, cursor:"pointer", fontSize:13, color:text }}>
                <input type="checkbox" checked={!!form[k]} onChange={setF(k)}/> {label}
              </label>
            ))}
          </div>
          <p style={{ fontSize:11, color:dark?CA.dMute:CA.mute, marginTop:-6, marginBottom:14, lineHeight:1.5 }}>
            ✦ <b>Badge TOP</b> = badge "coup de cœur" affiché au client (ton choix marketing).
          </p>

          <div style={{ display:"flex", gap:8 }}>
            <button onClick={save} disabled={saving}
              style={{ background:CA.ink, color:CA.gold,
                border:`1px solid ${CA.gold}44`, borderRadius:10,
                padding:"10px 16px", cursor:"pointer",
                fontSize:13.5, fontWeight:700,
                display:"flex", alignItems:"center", gap:6 }}>
              <Save size={14}/> {saving?"Enregistrement…":"Enregistrer"}
            </button>
            <button onClick={() => { setShowForm(false); setEditP(null); }}
              style={{ background:"none", color:text, border:`1px solid ${bord}`,
                borderRadius:10, padding:"10px 14px",
                cursor:"pointer", fontSize:13.5, fontWeight:600,
                display:"flex", alignItems:"center", gap:6 }}>
              <X size={14}/> Annuler
            </button>
          </div>
        </div>
      )}

      {/* Liste produits */}
      {!showTrash && (
      <div style={{ display:"grid", gap:8, width:"100%", boxSizing:"border-box" }}>
        {products.map((p,idx) => {
          const isSelected = selectedIds.includes(p.id);
          return (
          <div key={p.id}
            data-pid={p.id}
            draggable
            onDragStart={e => { dragPid.current=p.id; e.dataTransfer.effectAllowed="move"; }}
            onDragOver={e => e.preventDefault()}
            onDrop={e => { e.preventDefault(); if(dragPid.current) reorderProducts(dragPid.current,p.id); dragPid.current=null; }}
            onTouchStart={e => pTouchStart(e,p.id)}
            onTouchMove={pTouchMove}
            onTouchEnd={pTouchEnd}
            style={{ background: isSelected?`${CA.gold}10`:cardBg,
            border:`1px solid ${isSelected?CA.gold:p.isPinned?CA.gold+"88":bord}`,
            borderRadius:12, padding:"12px 13px",
            display:"flex", gap:10, alignItems:"center",
            boxSizing:"border-box", width:"100%", overflow:"hidden",
            opacity:p.isHidden?.5:1,
            transform:draggingPid===p.id?"scale(1.02)":"scale(1)",
            boxShadow:draggingPid===p.id?"0 6px 18px rgba(0,0,0,.18)":undefined,
            transition:"transform .15s", userSelect:"none", WebkitUserSelect:"none", WebkitTouchCallout:"none" }}>
            {/* Checkbox sélection */}
            <button onClick={() => toggleSelect(p.id)}
              style={{ width:22, height:22, borderRadius:6, flexShrink:0,
                border:`2px solid ${isSelected?CA.gold:bord}`,
                background:isSelected?CA.gold:"transparent",
                cursor:"pointer", display:"grid", placeItems:"center",
                color:"#fff", fontSize:12 }}>
              {isSelected ? "✓" : ""}
            </button>
            {/* Poignée de déplacement */}
            <div style={{ flexShrink:0, color:dark?CA.dMute:CA.mute,
              cursor:"grab", display:"grid", placeItems:"center",
              fontSize:16, lineHeight:1, userSelect:"none" }}
              title="Maintiens puis glisse pour réordonner">
              ⠿
            </div>
            {/* Vignette */}
            <div style={{ width:50, height:50, borderRadius:8, overflow:"hidden",
              flexShrink:0, background:p.accent?`linear-gradient(135deg,${p.accent[0]},${p.accent[1]})`:"#eee" }}>
              {p.imgs?.[0]
                ? <img src={p.imgs[0]} alt={p.name} style={{ width:"100%",height:"100%",objectFit:"cover" }}/>
                : <div style={{ width:"100%",height:"100%",display:"grid",placeItems:"center" }}>👜</div>}
            </div>
            {/* Infos */}
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontFamily:"Georgia,serif", fontSize:13, color:text,
                fontWeight:600, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                {p.isPinned&&"📌 "}{p.name}
              </div>
              <div style={{ fontSize:11.5, color:dark?CA.dMute:CA.mute }}>
                {p.brand}
                {p.discount>0 ? <>
                  <span style={{ textDecoration:"line-through", marginLeft:6 }}>
                    {(p.price||0).toLocaleString("fr-FR")}
                  </span>
                  <span style={{ color:CA.danger, fontWeight:700, marginLeft:4 }}>
                    {Math.round(p.price*(1-p.discount/100)).toLocaleString("fr-FR")} FCFA
                  </span>
                  <span style={{ background:CA.danger, color:"#fff", fontSize:9,
                    fontWeight:700, padding:"1px 4px", borderRadius:999, marginLeft:4 }}>
                    -{p.discount}%
                  </span>
                </> : <> · {(p.price||0).toLocaleString("fr-FR")} FCFA</>}
              </div>
              <div style={{ display:"flex", gap:5, marginTop:4, flexWrap:"wrap" }}>
                <ABadge color={p.stock===0?CA.danger:p.stock<=5?CA.warning:CA.success}>
                  {p.stock===0?"Épuisé":`Stock:${p.stock}`}
                </ABadge>
                {(p.variants||[]).length>0 && (
                  <ABadge color="#1DC0D4">
                    {(p.variants||[]).length} variante{(p.variants||[]).length>1?"s":""}
                  </ABadge>
                )}
                {p.isNew && <ABadge color={CA.gold}>Nouveau</ABadge>}
                {p.isHidden && <ABadge color={CA.mute}>Masqué</ABadge>}
                <ABadge color={dark?"#888":"#999"}>
                  👁 {p.views||0} vue{(p.views||0)>1?"s":""}
                </ABadge>
              </div>
            </div>
            {/* Actions — 2x2 sur mobile */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:5, flexShrink:0 }}>
              <button onClick={() => toggleProp(p.id,"isPinned")}
                title={p.isPinned?"Désépingler":"Épingler"}
                style={{ width:32,height:32,borderRadius:8,
                  border:`1px solid ${p.isPinned?CA.gold:bord}`,
                  background:p.isPinned?`${CA.gold}22`:"none",
                  cursor:"pointer",display:"grid",placeItems:"center",fontSize:14 }}>
                📌
              </button>
              <button onClick={() => toggleProp(p.id,"isHidden")}
                title={p.isHidden?"Afficher":"Masquer"}
                style={{ width:32,height:32,borderRadius:8,border:`1px solid ${bord}`,
                  background:"none",cursor:"pointer",
                  display:"grid",placeItems:"center",fontSize:14 }}>
                {p.isHidden?"👁️":"🙈"}
              </button>
              <button onClick={() => startEdit(p)}
                style={{ width:32,height:32,borderRadius:8,border:`1px solid ${bord}`,
                  background:"none",cursor:"pointer",
                  display:"grid",placeItems:"center",color:text }}>
                <Edit size={13}/>
              </button>
              <button onClick={() => moveToTrash(p.id)}
                title="Mettre à la corbeille"
                style={{ width:32,height:32,borderRadius:8,border:`1px solid ${bord}`,
                  background:"none",cursor:"pointer",
                  display:"grid",placeItems:"center",color:CA.danger }}>
                <Trash size={13}/>
              </button>
            </div>
          </div>
          );
        })}
      </div>
      )}
    </div>
  );
}

export { AdminProductsTab };
