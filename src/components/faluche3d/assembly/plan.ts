import type { PlaceVille } from "../../../core/compositionFaluche";
import type { Point } from "../surface/patron";

// Plan de couture en cm, d'après le guide de couture du code avec un rayon de 13,5 cm
export const RAYON = 13.5;
export const DEMI_RUBAN = 0.1435 * RAYON;
export const PLI: Point = [0.426 * RAYON, -0.288 * RAYON];
export const ARRIERE: Point = [-0.27 * RAYON, -0.75 * RAYON];
export const HAUTEUR_ECUSSON = 6.9;
/** Milieu et direction de chaque écusson. En pharmacie, il est décalé pour laisser voir le pli du ruban. */
export const placesEcussons = (pliVisible: boolean): Record<PlaceVille, [centre: Point, haut: number]> => {
    const surPli = (cote: number): Point =>
        pliVisible ? [cote * (PLI[0] + 4.5 * 0.866), PLI[1] - 4.5 * 0.5] : [cote * 0.495 * RAYON, -0.34 * RAYON];
    return {
        etude: [surPli(-1), 30],
        etudeAvant: [[-0.63 * RAYON, 0.153 * RAYON], 30],
        etudeArriere: [[ARRIERE[0] - 0.5, ARRIERE[1] - 0.3], 30],
        province: [surPli(1), 150],
        naissance: [[0.63 * RAYON, 0.153 * RAYON], 150],
    };
};
