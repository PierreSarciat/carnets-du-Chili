// ======================================================
// État partagé de l'introduction de la page Home
// ======================================================
// Cette variable reste en mémoire pendant les navigations
// React Router, y compris lors d'un retour avec le bouton
// Précédent du navigateur.
// Elle est réinitialisée lors d'un rechargement complet.

let homeIntroPlayed = false;

// Marque l'introduction comme déjà jouée.
export function markHomeIntroPlayed() {
    homeIntroPlayed = true;
}

// Indique si l'introduction a déjà été jouée.
export function hasHomeIntroPlayed() {
    return homeIntroPlayed;
}