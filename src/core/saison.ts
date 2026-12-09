/**
 * Période des fêtes : du 1er décembre au 7 janvier inclus.
 * Sert à afficher les flocons de neige sur l'appli.
 */
export function estPeriodeNoel(date: Date = new Date()): boolean {
    const mois = date.getMonth(); // 0 = janvier, 11 = décembre
    return mois === 11 || (mois === 0 && date.getDate() <= 7);
}
