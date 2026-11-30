// Animations et guirlande des thèmes saisonniers
import { THEMES } from "../config/theme";

/* ════════════════════════════════════════════
   ❄️ ANIMATION DE THÈME SAISONNIER
════════════════════════════════════════════ */
function ThemeAnimation({ theme }) {
  const th = THEMES[theme];
  if (!th || th.anim === "none") return null;

  // Priorité au décor propre du thème (ex: 🇧🇫 pour Burkina, 👔 pour Fête des
  // Pères) ; sinon on retombe sur un jeu générique par type d'animation.
  const EMOJI = (th.deco && th.deco.length) ? th.deco : ({
    snow:     ["❄️","❅","❆"],
    hearts:   ["❤️","💕","💗"],
    petals:   ["🌸","🌺","🌷"],
    confetti: ["🎉","✨","🎊"],
    bats:     ["🦇","🕸️","🕷️"],
  }[th.anim] || ["✦"]);

  // Version discrète : moins de particules, plus petites, pour ne pas
  // surcharger l'écran (retour explicite de David).
  const particles = Array.from({ length: 10 }, (_, i) => ({
    left: (i * 9.7 + 3) % 96,
    delay: (i * 0.9) % 9,
    dur: 8 + (i % 5),
    size: 12 + (i % 4) * 4,
    emoji: EMOJI[i % EMOJI.length],
  }));

  return (
    <div aria-hidden="true" style={{ position:"fixed", inset:0,
      pointerEvents:"none", overflow:"hidden", zIndex:5 }}>
      <style>{`
        @keyframes ddfall {
          0%   { transform:translateY(-10vh) rotate(0deg);   opacity:0; }
          10%  { opacity:.75; }
          90%  { opacity:.75; }
          100% { transform:translateY(110vh) rotate(360deg); opacity:0; }
        }
      `}</style>
      {particles.map((p,i) => (
        <span key={i} style={{ position:"absolute", left:`${p.left}%`, top:0,
          fontSize:p.size, animation:`ddfall ${p.dur}s linear ${p.delay}s infinite` }}>
          {p.emoji}
        </span>
      ))}
    </div>
  );
}

/* Guirlande décorative en haut de page pour les thèmes de fête */
function ThemeGarland({ theme }) {
  const th = THEMES[theme];
  if (!th || !th.deco || !th.deco.length) return null;
  const row = Array.from({ length: 14 }, (_, i) => th.deco[i % th.deco.length]);
  return (
    <div aria-hidden="true" style={{ display:"flex", justifyContent:"center", gap:16,
      padding:"6px 8px", fontSize:16, overflow:"hidden", whiteSpace:"nowrap",
      background:`linear-gradient(90deg, ${th.colorGold}2E, ${th.colorGold}10, ${th.colorGold}2E)`,
      borderBottom:`1px solid ${th.colorGold}44` }}>
      {row.map((e,i) => <span key={i} style={{ opacity:.95 }}>{e}</span>)}
    </div>
  );
}

export { ThemeAnimation, ThemeGarland };
