// Petits éléments de l'admin : badge, carte de statistique
import { CA } from "../config/theme";

// Badge réutilisable
function ABadge({ children, color }) {
  return (
    <span style={{ background:`${color}22`, color, fontSize:11, fontWeight:700,
      padding:"3px 9px", borderRadius:999, border:`1px solid ${color}44`,
      whiteSpace:"nowrap" }}>
      {children}
    </span>
  );
}

// StatCard
function AStatCard({ icon, value, label, color, dark }) {
  return (
    <div style={{ background:dark?CA.dCard:CA.card,
      border:`1px solid ${dark?CA.dBorder:CA.border}`,
      borderRadius:14, padding:"16px" }}>
      <div style={{ width:38, height:38, borderRadius:10,
        background:`${color}18`, display:"grid", placeItems:"center", marginBottom:10 }}>
        {icon}
      </div>
      <div style={{ fontFamily:"Georgia,serif", fontSize:22,
        fontWeight:700, color:dark?CA.dText:CA.ink }}>{value}</div>
      <div style={{ fontSize:12, color:dark?CA.dMute:CA.mute, marginTop:2 }}>{label}</div>
    </div>
  );
}

export { ABadge, AStatCard };
