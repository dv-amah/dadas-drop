// Couleurs de la boutique (C), de l'admin (CA) et thèmes saisonniers

/* ════════════════════════════════════════════
   🎨 PALETTE
════════════════════════════════════════════ */
const C = {
  cream:"#FAF6EE", creamD:"#F0EBE0", gold:"#C9A84C", goldL:"#E8C96A",
  ink:"#1A1A1A", inkSoft:"#3A3530", mute:"#8A7A6A", border:"#E0D8CC", card:"#FFFFFF",
  success:"#1A9E5E", danger:"#E05030", warning:"#E08030",
  dBg:"#0F0C08", dCard:"#1A1510", dBorder:"#2E2820", dMute:"#7A6A5A", dText:"#F5F0E8",
};
const GRAD = `linear-gradient(135deg,${C.gold},${C.goldL})`;

/* ════════════════════════════════════════════
   🎨 THÈMES SAISONNIERS (activables manuellement par les admins)
════════════════════════════════════════════ */
const THEMES = {
  classic:    { label:"✨ Classique",        emoji:"",   anim:"none",
                colorGold:"#C9A84C", colorCream:"#FAF6EE", colorAccent:"#1DC0D4",
                desc:"Couleurs d'origine du site" },
  /* ── Thèmes de fête (avec animations + guirlande déco) ── */
  noel:       { label:"🎄 Noël",             emoji:"🎅", anim:"snow",
                colorGold:"#C0392B", colorCream:"#FBE7DF", colorAccent:"#1E7E34",
                deco:["🎄","🎁","⛄","✨","❄️"],
                desc:"Rouge & vert, flocons, guirlande" },
  halloween:  { label:"🎃 Halloween",        emoji:"🎃", anim:"bats", darkUI:true,
                colorGold:"#F39C12", colorCream:"#171021", colorAccent:"#8E44AD",
                deco:["🎃","🦇","🕸️","👻","🕷️"],
                desc:"Orange & violet, mode nuit" },
  valentin:   { label:"❤️ Saint-Valentin",   emoji:"💕", anim:"hearts",
                colorGold:"#E84393", colorCream:"#FFE4EF", colorAccent:"#C0392B",
                deco:["❤️","💕","🌹","💗","💘"],
                desc:"Rosé intense, petits cœurs" },
  femmes:     { label:"🌸 Journée des femmes", emoji:"🌸", anim:"petals",
                colorGold:"#9B59B6", colorCream:"#F5E6FE", colorAccent:"#E84393",
                deco:["🌸","💐","🌺","✨"],
                desc:"Violet & mimosa (8 mars)" },
  meres:      { label:"🌹 Fête des Mères",    emoji:"🌹", anim:"petals",
                colorGold:"#E84393", colorCream:"#FFE5EE", colorAccent:"#C0392B",
                deco:["🌹","💐","💝","🌷"],
                desc:"Rose tendre, fleurs" },
  peres:      { label:"👔 Fête des Pères",    emoji:"👔", anim:"confetti",
                colorGold:"#2980B9", colorCream:"#E1EDF8", colorAccent:"#1A5276",
                deco:["👔","🎩","✨"],
                desc:"Bleu élégant" },
  nouvelan:   { label:"🎉 Nouvel An",         emoji:"🎉", anim:"confetti", darkUI:true,
                colorGold:"#E8C55B", colorCream:"#131009", colorAccent:"#C0392B",
                deco:["🎉","🥂","✨","🎆","🍾"],
                desc:"Doré & noir, confettis" },
  paques:     { label:"🐰 Pâques",            emoji:"🐰", anim:"petals",
                colorGold:"#27AE60", colorCream:"#EFF8DA", colorAccent:"#F39C12",
                deco:["🐰","🥚","🌷","🐣"],
                desc:"Pastel printanier" },
  burkina:    { label:"🇧🇫 Fête du Burkina",  emoji:"🇧🇫", anim:"confetti",
                colorGold:"#009E49", colorCream:"#FFF2C8", colorAccent:"#EF2B2D",
                deco:["🇧🇫","🇧🇫","⭐","🇧🇫","✨"],
                desc:"Rouge, vert & jaune (5 août)" },
  /* ── Ambiances couleur (sans fête, sans animation) ── */
  nuit:       { label:"🌙 Nuit Luxe",         emoji:"",   anim:"none", darkUI:true,
                colorGold:"#D9B24C", colorCream:"#12100C", colorAccent:"#7E6AE0",
                desc:"Noir profond & or" },
  orroyal:    { label:"👑 Or Royal",          emoji:"",   anim:"none",
                colorGold:"#B8860B", colorCream:"#FBF1D4", colorAccent:"#8B5E00",
                desc:"Doré chaleureux" },
  rosepoudre: { label:"🌷 Rose Poudré",       emoji:"",   anim:"none",
                colorGold:"#D06A8C", colorCream:"#FCEBF1", colorAccent:"#9C4A66",
                desc:"Douceur rosée" },
  emeraude:   { label:"💎 Émeraude",          emoji:"",   anim:"none",
                colorGold:"#0F8A5F", colorCream:"#E5F5EC", colorAccent:"#0B5E42",
                desc:"Vert précieux" },
  bordeaux:   { label:"🍷 Bordeaux",          emoji:"",   anim:"none",
                colorGold:"#8E2438", colorCream:"#F9E9E9", colorAccent:"#5C1624",
                desc:"Rouge profond, chic" },
  ocean:      { label:"🌊 Océan",             emoji:"",   anim:"none",
                colorGold:"#1B7FA8", colorCream:"#E4F2F9", colorAccent:"#0E5670",
                desc:"Bleu apaisant" },
  sable:      { label:"🏜️ Sable",            emoji:"",   anim:"none",
                colorGold:"#A9803F", colorCream:"#F6EEDD", colorAccent:"#6E5426",
                desc:"Beige désert" },
  terracotta: { label:"🧱 Terracotta",        emoji:"",   anim:"none",
                colorGold:"#C0603A", colorCream:"#FAEBE1", colorAccent:"#8A3E22",
                desc:"Terre cuite chaleureuse" },
  lavande:    { label:"💜 Lavande",           emoji:"",   anim:"none",
                colorGold:"#7E6AE0", colorCream:"#EFECFC", colorAccent:"#54459C",
                desc:"Violet doux" },
  mono:       { label:"⚫ Noir & Blanc",      emoji:"",   anim:"none",
                colorGold:"#2B2B2B", colorCream:"#F6F6F4", colorAccent:"#6E6E6E",
                desc:"Minimal monochrome" },
};

/* ════════════════════════════════════════════
   🎨 CONSTANTES ADMIN
════════════════════════════════════════════ */
// Palette admin (même que C mais avec quelques extras)
const CA = {
  ...C,
  warning: "#E08030",
  card: "#FFFFFF",
};

export { C, GRAD, THEMES, CA };
