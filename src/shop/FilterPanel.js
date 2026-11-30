// Panneau de filtres du catalogue
import { useEffect, useState } from "react";
import { Check, Filter, X } from "lucide-react";
import { C } from "../config/theme";

/* ════════════════════════════════════════════
   📋 FILTRE (Bottom Sheet)
════════════════════════════════════════════ */
function FilterPanel({ cats, cat, setCat, sort, setSort, inStock, setInStock,
  minPrice, setMinPrice, maxPrice, setMaxPrice, lang, dark, text, bord }) {
  const [open, setOpen] = useState(false);
  const active = (cat>0?1:0)+(inStock?1:0)+(minPrice||maxPrice?1:0)+(sort!=="new"?1:0);

  useEffect(() => {
    document.body.classList.toggle("filter-open", open);
    return () => document.body.classList.remove("filter-open");
  }, [open]);

  const close = () => setOpen(false);
  const allCats = [{ id:"all", label:"Tout", labelEn:"All", soon:false }, ...cats];

  return (<>
    <div style={{ display:"flex", gap:8, marginBottom:16, alignItems:"center", flexWrap:"wrap" }}>
      <button onClick={() => setOpen(true)}
        style={{ display:"inline-flex", alignItems:"center", gap:7,
          padding:"9px 16px", borderRadius:10,
          border:`1.5px solid ${active>0?C.gold:bord}`,
          background: active>0?C.ink:(dark?C.dCard:"#fff"),
          color: active>0?C.gold:text, cursor:"pointer",
          fontSize:13.5, fontWeight:600 }}>
        <Filter size={15}/> {lang==="fr"?"Filtrer":"Filter"}
        {active>0 && <span style={{ background:C.gold, color:C.ink,
          fontSize:10, fontWeight:800, width:18, height:18,
          borderRadius:999, display:"grid", placeItems:"center" }}>{active}</span>}
      </button>
      {cat>0 && (
        <div style={{ display:"inline-flex", alignItems:"center", gap:5,
          padding:"7px 12px", borderRadius:999,
          background:`${C.gold}18`, border:`1px solid ${C.gold}44`,
          fontSize:12.5, color:C.gold, fontWeight:600 }}>
          {allCats.find(c=>c.id===cat)?.[lang==="fr"?"label":"labelEn"]||cat}
          <button onClick={() => setCat(0)}
            style={{ border:"none", background:"none", cursor:"pointer",
              color:C.gold, padding:0 }}><X size={12}/></button>
        </div>
      )}
    </div>

    {open && <div onClick={close}
      style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.5)",
        zIndex:60, animation:"ddFade .2s ease" }}/>}

    <div style={{ position:"fixed", bottom:0, left:0, right:0,
      background: dark?C.dCard:"#fff", zIndex:61,
      borderRadius:"20px 20px 0 0", padding:"0 0 env(safe-area-inset-bottom,20px)",
      transform: open?"translateY(0)":"translateY(105%)",
      transition:"transform .35s cubic-bezier(.2,.8,.2,1)",
      maxHeight:"82vh", overflowY:"auto",
      boxShadow:"0 -8px 32px rgba(0,0,0,.2)" }}>
      <div style={{ display:"flex", justifyContent:"center", padding:"12px 0 0" }}>
        <div style={{ width:40, height:4, borderRadius:99,
          background: dark?C.dBorder:C.border }}/>
      </div>
      <div style={{ padding:"14px 20px 0", display:"flex",
        justifyContent:"space-between", alignItems:"center" }}>
        <span style={{ fontFamily:"Georgia,serif", fontSize:17, color:text }}>
          {lang==="fr"?"Filtres":"Filters"}
        </span>
        <div style={{ display:"flex", gap:8 }}>
          {active>0 && <button onClick={() => { setCat(0);setSort("new");setInStock(false);setMinPrice("");setMaxPrice(""); }}
            style={{ fontSize:12.5, color:C.gold, background:"none", border:"none", cursor:"pointer" }}>
            {lang==="fr"?"Tout effacer":"Clear all"}
          </button>}
          <button onClick={close}
            style={{ border:"none", background:"none", cursor:"pointer", color:text }}>
            <X size={20}/>
          </button>
        </div>
      </div>
      <div style={{ padding:"16px 20px" }}>
        {/* Catégories */}
        <div style={{ marginBottom:20 }}>
          <div style={{ fontSize:11, fontWeight:700, color: dark?C.dMute:C.mute,
            letterSpacing:1, textTransform:"uppercase", marginBottom:10 }}>
            {lang==="fr"?"Catégorie":"Category"}
          </div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:7 }}>
            {allCats.map((c,i) => {
              const label = lang==="fr" ? c.label : c.labelEn;
              const active = cat===(i===0?"all":c.id) || (i===0&&cat===0);
              return (
                <button key={c.id} onClick={() => setCat(i===0?0:c.id)}
                  style={{ padding:"8px 14px", borderRadius:999, fontSize:13,
                    fontWeight:600, cursor:"pointer",
                    border:`1.5px solid ${active?C.gold:bord}`,
                    background: active?C.ink:(dark?C.dCard:"#fff"),
                    color: active?C.gold:text,
                    opacity: c.soon?.5:1 }}>
                  {label}{c.soon && <span style={{ fontSize:9, marginLeft:4, opacity:.6 }}>
                    · {lang==="fr"?"bientôt":"soon"}
                  </span>}
                </button>
              );
            })}
          </div>
        </div>
        {/* Tri */}
        <div style={{ marginBottom:20 }}>
          <div style={{ fontSize:11, fontWeight:700, color: dark?C.dMute:C.mute,
            letterSpacing:1, textTransform:"uppercase", marginBottom:10 }}>
            {lang==="fr"?"Trier par":"Sort by"}
          </div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:7 }}>
            {[
              ["new",  lang==="fr"?"Nouveautés":"New arrivals"],
              ["asc",  lang==="fr"?"Prix croissant":"Price ↑"],
              ["desc", lang==="fr"?"Prix décroissant":"Price ↓"],
            ].map(([val,label]) => (
              <button key={val} onClick={() => setSort(val)}
                style={{ padding:"8px 14px", borderRadius:999, fontSize:13,
                  fontWeight:600, cursor:"pointer",
                  border:`1.5px solid ${sort===val?C.gold:bord}`,
                  background: sort===val?C.ink:(dark?C.dCard:"#fff"),
                  color: sort===val?C.gold:text }}>
                {label}
              </button>
            ))}
          </div>
        </div>
        {/* En stock */}
        <div style={{ marginBottom:20 }}>
          <button onClick={() => setInStock(v=>!v)}
            style={{ display:"inline-flex", alignItems:"center", gap:8,
              padding:"10px 16px", borderRadius:10, cursor:"pointer",
              fontSize:13.5, fontWeight:600,
              border:`1.5px solid ${inStock?C.gold:bord}`,
              background: inStock?(dark?"#1A1510":C.creamD):(dark?C.dCard:"#fff"),
              color:text, width:"100%" }}>
            <span style={{ width:20, height:20, borderRadius:5,
              border:`2px solid ${inStock?C.gold:(dark?C.dBorder:"#ddd")}`,
              background: inStock?C.gold:"transparent",
              display:"grid", placeItems:"center", flexShrink:0 }}>
              {inStock && <Check size={12} color={C.ink}/>}
            </span>
            {lang==="fr"?"En stock uniquement":"In stock only"}
          </button>
        </div>
        {/* Budget */}
        <div style={{ marginBottom:20 }}>
          <div style={{ fontSize:11, fontWeight:700, color: dark?C.dMute:C.mute,
            letterSpacing:1, textTransform:"uppercase", marginBottom:10 }}>
            Budget (FCFA)
          </div>
          <div style={{ display:"flex", gap:10, alignItems:"center" }}>
            <input type="number" value={minPrice} onChange={e=>setMinPrice(e.target.value)}
              placeholder="Min" style={{ flex:1, padding:"10px 12px", borderRadius:9,
                border:`1.5px solid ${minPrice?C.gold:bord}`,
                background: dark?C.dCard:"#fff", fontSize:"16px",
                color:text, fontFamily:"inherit" }}/>
            <span style={{ color: dark?C.dMute:C.mute }}>—</span>
            <input type="number" value={maxPrice} onChange={e=>setMaxPrice(e.target.value)}
              placeholder="Max" style={{ flex:1, padding:"10px 12px", borderRadius:9,
                border:`1.5px solid ${maxPrice?C.gold:bord}`,
                background: dark?C.dCard:"#fff", fontSize:"16px",
                color:text, fontFamily:"inherit" }}/>
          </div>
        </div>
        <button onClick={close}
          style={{ width:"100%", padding:"14px", background:C.ink, color:C.gold,
            border:`1px solid ${C.gold}44`, borderRadius:12, fontWeight:700,
            fontSize:15, cursor:"pointer", display:"flex", alignItems:"center",
            justifyContent:"center", gap:7 }}>
          <Check size={16}/> {lang==="fr"?"Appliquer":"Apply"}
          {active>0 && <span style={{ background:C.gold, color:C.ink,
            fontSize:11, fontWeight:800, padding:"2px 8px", borderRadius:999 }}>
            {active}
          </span>}
        </button>
      </div>
    </div>
  </>);
}

export { FilterPanel };
