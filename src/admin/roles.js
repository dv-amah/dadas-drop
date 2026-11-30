// Rôles de l'équipe et règle « qui est fondateur »

const ROLES = {
  admin:    { label:"Administrateur", badge:"👑" },
  manager:  { label:"Gestionnaire",   badge:"🤵🏽‍♂️" },
  delivery: { label:"Livreur",        badge:"🚚" },
};

// L'équipe est chargée depuis Supabase après la connexion : aucun mot de passe dans le code
const INIT_USERS = [];

// Fondateur : David (id 1) ou tout membre marqué is_founder dans la base (Oden).
// Un fondateur ne peut être modifié, désactivé ou supprimé par personne.
const isFounderUser = u => !!u && (u.id === 1 || u.is_founder === true);

export { ROLES, INIT_USERS, isFounderUser };
