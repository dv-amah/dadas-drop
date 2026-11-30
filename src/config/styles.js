// Styles partagés : feuilles, boutons, champs
import { C } from "./theme";

/* ════════════════════════════════════════════
   🎨 STYLES PARTAGÉS
════════════════════════════════════════════ */
const sheetStyle = dark => ({
  background: dark ? C.dCard : "#fff", borderRadius:18, padding:20,
  position:"relative", boxShadow:"0 24px 56px rgba(0,0,0,.22)",
});
const closeBtnStyle = dark => ({
  position:"absolute", top:12, right:12, width:32, height:32,
  borderRadius:999, border:"none", background: dark ? C.dBorder : C.creamD,
  cursor:"pointer", display:"grid", placeItems:"center",
  color: dark ? C.dText : C.ink, zIndex:2,
});
const stepBtn = dark => ({
  width:32, height:36, border:"none",
  background: dark ? C.dBorder : C.creamD,
  cursor:"pointer", display:"grid", placeItems:"center",
  color: dark ? C.dText : C.ink,
});
const stepBtnSm = dark => ({
  width:26, height:26, border:"none",
  background: dark ? C.dBorder : C.creamD,
  cursor:"pointer", display:"grid", placeItems:"center",
  color: dark ? C.dText : C.ink,
});
const primaryBtn = {
  display:"inline-flex", alignItems:"center", gap:7,
  background:C.ink, color:C.gold, border:`1px solid ${C.gold}44`,
  borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13.5, cursor:"pointer",
};
const inpStyle = dark => ({
  width:"100%", padding:"10px 12px", borderRadius:10,
  border:`1.5px solid ${dark ? C.dBorder : C.border}`,
  background: dark ? C.dCard : "#fff",
  fontSize:"16px", color: dark ? C.dText : C.ink, fontFamily:"inherit",
});

export { sheetStyle, closeBtnStyle, stepBtn, stepBtnSm, primaryBtn, inpStyle };
