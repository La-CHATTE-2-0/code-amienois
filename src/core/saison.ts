import { ref } from "vue";

/**
 * Période des fêtes : du 1er décembre au 7 janvier inclus.
 * Sert à afficher les décorations de Noël sur l'appli.
 */
export function estPeriodeNoel(date: Date = new Date()): boolean {
    const mois = date.getMonth(); // 0 = janvier, 11 = décembre
    return mois === 11 || (mois === 0 && date.getDate() <= 7);
}

// Clé d'origine conservée pour ne pas perdre les choix déjà enregistrés
const CLE_DECORATIONS = "neige";

// Choix gardé sur l'appareil, commun aux guirlandes, aux flocons et à la congère du pied de page
export const decorationsActivees = ref(localStorage.getItem(CLE_DECORATIONS) !== "off");

export function basculerDecorations(): void {
    decorationsActivees.value = !decorationsActivees.value;
    localStorage.setItem(CLE_DECORATIONS, decorationsActivees.value ? "on" : "off");
}
