// Bouton WhatsApp flottant — NE PAS MODIFIER
import { useState } from "react";
import { MessageCircle } from "lucide-react";

/* ════════════════════════════════════════════
   📱 BOUTON WHATSAPP DÉPLAÇABLE
════════════════════════════════════════════ */
function DraggableWA({ whatsapp, waMsg }) {
  const [pos, setPos] = useState({ bottom:80, right:18 });
  const [dragging, setDragging] = useState(false);
  const movedRef = { current: false };
  const [moved, setMoved] = useState(false);
  // useRef pour persister entre renders sans déclencher de re-render
  const startRef = useState({ current: null })[0];

  const onTouchStart = (e) => {
    const t = e.touches[0];
    startRef.current = { x:t.clientX, y:t.clientY, pos:{ ...pos } };
    setDragging(true);
    setMoved(false);
    movedRef.current = false;
  };

  const onTouchMove = (e) => {
    if (!startRef.current) return;
    const t = e.touches[0];
    const dx = t.clientX - startRef.current.x;
    const dy = t.clientY - startRef.current.y;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      movedRef.current = true;
      setMoved(true);
    }
    const newRight = Math.max(8, Math.min(window.innerWidth - 58,
      startRef.current.pos.right - dx));
    const newBottom = Math.max(8, Math.min(window.innerHeight - 58,
      startRef.current.pos.bottom - dy));
    setPos({ right: newRight, bottom: newBottom });
    e.preventDefault();
  };

  const onTouchEnd = () => {
    setDragging(false);
    startRef.current = null;
  };

  const handleClick = (e) => { if (movedRef.current) e.preventDefault(); };

  return (
    <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(waMsg)}`}
      target="_blank" rel="noreferrer"
      onClick={handleClick}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      style={{ position:"fixed", bottom:pos.bottom, right:pos.right,
        width:50, height:50, borderRadius:999, background:"#25D366",
        display:"grid", placeItems:"center", zIndex:49,
        boxShadow:`0 4px 16px rgba(37,211,102,${dragging?.6:.4})`,
        textDecoration:"none", cursor:dragging?"grabbing":"pointer",
        transform:dragging?"scale(1.08)":"scale(1)",
        transition:dragging?"none":"transform .15s",
        userSelect:"none", touchAction:"none" }}>
      <MessageCircle size={22} color="#fff"/>
    </a>
  );
}

export { DraggableWA };
