// Mentions légales / CGV
import { ArrowLeft } from "lucide-react";
import { C } from "../config/theme";

/* ════════════════════════════════════════════
   📜 PAGES LÉGALES
════════════════════════════════════════════ */
const LEGAL = {
  legal:{ title:"Mentions légales", content:[
    { h:"Éditeur", p:"Dada's Drop — boutique en ligne de sacs et accessoires de mode, Ouagadougou, Burkina Faso. Responsable : David Amah." },
    { h:"Hébergement", p:"Vercel Inc., 340 Pine Street, Suite 700, San Francisco, CA 94104, États-Unis." },
    { h:"Propriété intellectuelle", p:"Tout le contenu (textes, images, logo) est la propriété exclusive de Dada's Drop. Toute reproduction est interdite sans autorisation." },
  ]},
  cgv:{ title:"Conditions Générales de Vente", content:[
    { h:"1. Objet", p:"Les présentes CGV régissent les ventes effectuées via le site Dada's Drop." },
    { h:"2. Produits", p:"Sacs et accessoires de mode de qualité premium. Dada's Drop s'engage à livrer des articles conformes à la description." },
    { h:"3. Prix", p:"Prix en FCFA. Susceptibles d'être modifiés à tout moment." },
    { h:"4. Commande", p:"Finalisée via WhatsApp. Effective après confirmation et paiement." },
    { h:"5. Paiement", p:"Orange Money, Moov Money, Wave, paiement à la livraison, ou retrait en boutique." },
    { h:"6. Livraison", p:"À Ouagadougou. Frais selon zone. Livraison offerte dès 20 000 FCFA." },
    { h:"7. Retours", p:"Contactez-nous dans les 24h suivant la livraison via WhatsApp." },
  ]},
  rgpd:{ title:"Politique de confidentialité", content:[
    { h:"Données collectées", p:"Nom, téléphone, adresse de livraison — uniquement pour traiter votre commande." },
    { h:"Conservation", p:"Durée nécessaire au traitement + 1 an maximum." },
    { h:"Partage", p:"Données jamais vendues. Partagées uniquement avec les livreurs." },
    { h:"Vos droits", p:"Accès, rectification, suppression via WhatsApp." },
    { h:"Cookies", p:"Uniquement cookies techniques (panier). Aucun cookie publicitaire." },
  ]},
  sav:{ title:"Service Après-Vente", content:[
    { h:"Contact", p:"WhatsApp 7j/7, 8h–20h (Ouagadougou). Réponse sous 2h en journée." },
    { h:"Article non conforme", p:"Contactez-nous dans les 24h avec photos. Échange ou remboursement." },
    { h:"Retard", p:"Contactez-nous avec votre numéro de commande." },
    { h:"Remboursement", p:"Par le même moyen de paiement, sous 48h." },
  ]},
};

function LegalPage({ type, dark, setPage, cfg }) {
  const content = LEGAL[type];
  const text = dark ? C.dText : C.ink;
  const bord = dark ? C.dBorder : C.border;
  // Mapping type → clé cfg
  const cfgKey = { legal:"legalMentions", cgv:"legalCgv", rgpd:"legalRgpd", sav:"legalSav" }[type];
  const custom = cfg?.[cfgKey];
  // Les sections à afficher : custom (array de {h,p}) si défini et non vide, sinon fallback
  const sections = Array.isArray(custom) && custom.length > 0 ? custom : content.content;
  return (
    <div style={{ maxWidth:720, margin:"0 auto", padding:"32px 20px 60px" }}>
      <button onClick={() => setPage("home")}
        style={{ display:"flex", alignItems:"center", gap:6, background:"none",
          border:"none", cursor:"pointer", color: dark?C.dMute:C.mute,
          fontSize:13, marginBottom:24, padding:0 }}>
        <ArrowLeft size={14}/> Retour
      </button>
      <h1 style={{ fontFamily:"Georgia,serif", fontSize:26, color:text,
        margin:"0 0 24px", fontWeight:400 }}>{content.title}</h1>
      {sections.map((s,i) => (
        <div key={i} style={{ background: dark?C.dCard:"#fff",
          border:`1px solid ${bord}`, borderRadius:14,
          padding:"20px 24px", marginBottom:14 }}>
          {s.h && (
            <h2 style={{ fontFamily:"Georgia,serif", fontSize:17, color:text, margin:"0 0 10px" }}>
              {s.h}
            </h2>
          )}
          <p style={{ fontSize:14, color: dark?C.dMute:C.mute, lineHeight:1.8, margin:0,
            whiteSpace:"pre-wrap" }}>
            {s.p}
          </p>
        </div>
      ))}
    </div>
  );
}

export { LEGAL, LegalPage };
