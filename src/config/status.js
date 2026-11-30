// Libellés et couleurs des statuts de commande et des paiements
import { C, CA } from "./theme";

const STATUS_LABELS = ["","En préparation","Expédiée","Livrée","Annulée"];
const STATUS_COLORS = ["", C.warning, "#1DC0D4", C.success, "#E05030"];
const PAYMENT_LABELS = { orange:"Orange Money", moov:"Moov Money", wave:"Wave", livraison:"À la livraison", retrait:"Retrait en boutique" };

const STATUS_ADMIN_LABELS = ["","En préparation","Expédiée","Livrée","Annulée"];
const STATUS_ADMIN_COLORS = ["", CA.warning, "#1DC0D4", CA.success, CA.danger];

export { STATUS_LABELS, STATUS_COLORS, PAYMENT_LABELS, STATUS_ADMIN_LABELS, STATUS_ADMIN_COLORS };
