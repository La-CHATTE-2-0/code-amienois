import { ref } from "vue";

/**
 * Période des fêtes : du 1er décembre au 7 janvier inclus.
 * Sert à afficher les flocons de neige sur l'appli.
 */
export function estPeriodeNoel(date: Date = new Date()): boolean {
    const mois = date.getMonth(); // 0 = janvier, 11 = décembre
    return mois === 11 || (mois === 0 && date.getDate() <= 7);
}

const CLE_NEIGE = "neige";

// Choix gardé sur l'appareil, commun aux flocons et à la congère du pied de page
export const neigeActivee = ref(localStorage.getItem(CLE_NEIGE) !== "off");

export function basculerNeige(): void {
    neigeActivee.value = !neigeActivee.value;
    localStorage.setItem(CLE_NEIGE, neigeActivee.value ? "on" : "off");
}
