import { articleEcusson } from "../../../core/boutiques";
import type { Composition, RubanVille } from "../../../core/compositionFaluche";
import type { OptionsBande, Tissu } from "../surface/coiffe";
import type { Point } from "../surface/patron";
import type { Etabli } from "./etabli";
import { ARRIERE, DEMI_RUBAN, HAUTEUR_ECUSSON, placesEcussons, PLI, RAYON } from "./plan";

/** Rubans du côté droit : ils bordent la partie officielle. */
const estADroite = ({ place }: RubanVille) => place === "province" || place === "naissance";

/** Ruban à plusieurs couleurs, de gauche à droite. */
function bandes(
    etabli: Etabli,
    cle: string,
    couleurs: string[],
    separes: boolean,
    options: Pick<OptionsBande, "depart" | "cap"> & Partial<OptionsBande>,
): Tissu[] {
    const jeu = separes ? 0.09 : 0;
    const largeur = (2 * DEMI_RUBAN) / couleurs.length;
    return couleurs.map((couleur, i) => {
        const gauche = DEMI_RUBAN - i * largeur - (i ? jeu : 0);
        const droite = DEMI_RUBAN - (i + 1) * largeur + (i < couleurs.length - 1 ? jeu : 0);
        const tissu = etabli.coiffe.bande({ gauche, droite, ...options });
        etabli.coudre(cle, etabli.fabrique.ruban(tissu.geometrie, couleur));
        return tissu;
    });
}

/** Ordre des couleurs : schéma « placement » de l'article 10. */
function coudreVille(etabli: Etabli, { cle, place, couleurs, annee }: RubanVille, separes: boolean): Tissu[] {
    const retournees = [...couleurs].reverse();
    const bande = (depart: Point, cap: number, teintes: string[], options: Partial<OptionsBande>) =>
        bandes(etabli, cle, teintes, separes, { depart, cap, ...options });
    const coudre = (): Tissu[] => {
        const pliGauche: Point = [-PLI[0], PLI[1]];
        switch (place) {
            case "etudeAvant":
                return bande([-0.6 * RAYON, 0.17 * RAYON], 210, couleurs, { hauteur: 0.0013 });
            case "etudeArriere":
                return bande(ARRIERE, 210, couleurs, { hauteur: 0.0009 });
            case "etude":
                return [
                    ...bande(pliGauche, 90, retournees, { onglet: 1, avance: 0.07 }),
                    ...bande(pliGauche, 210, couleurs, { onglet: -1, hauteur: 0.0011 }),
                ];
            case "province":
                return [
                    ...bande(PLI, 90, retournees, { onglet: -1, hauteur: 0.0009, avance: 0.07 }),
                    ...bande(PLI, -30, couleurs, { onglet: 1, hauteur: 0.0012 }),
                ];
            case "naissance":
                return bande([0.6 * RAYON, 0.17 * RAYON], -30, retournees, { hauteur: 0.0011 });
        }
    };
    const tissus = coudre();
    if (annee) {
        // À côté de l'écusson, vers le bord
        const [x, y] = place === "etudeArriere" ? ARRIERE : placesEcussons(false)[place][0];
        etabli.poserA(cle, etabli.fabrique.mot(annee, 0.0095), [x - 4.9 * 0.866, y - 4.9 * 0.5], 30, 0.0016);
    }
    return tissus;
}

/** Rubans de villes et de province. Rend les tissus qui couvrent le velours du côté droit. */
export const coudreVilles = (etabli: Etabli, { villes, separes }: Composition): Tissu[] =>
    villes.flatMap((ville) => {
        const tissus = coudreVille(etabli, ville, separes);
        return estADroite(ville) ? tissus : [];
    });

/** Épaisseur d'un écusson, en trois couches. */
const COUCHES_ECUSSON = [0.0011, 0.0016, 0.0021];

/** Écussons des villes. Rend les tissus qui couvrent le velours du côté droit. */
export function poserEcussons(etabli: Etabli, { villes, separes }: Composition): Tissu[] {
    const places = placesEcussons(separes);
    return villes.flatMap((ville) => {
        const ecusson = etabli.ecussons.lire(ville.ecusson);
        if (!ecusson) return [];
        const [centre, haut] = places[ville.place];
        const largeur = HAUTEUR_ECUSSON * ecusson.ratio;
        const couches = COUCHES_ECUSSON.map((hauteur, couche) => {
            const tissu = etabli.coiffe.carre(centre, haut, largeur, HAUTEUR_ECUSSON, hauteur);
            const matiere = couche === COUCHES_ECUSSON.length - 1 ? ecusson.face : ecusson.tranche;
            const article = articleEcusson(ville.ecusson);
            etabli.coudre(ville.cle, etabli.fabrique.maille(tissu.geometrie, matiere, article));
            return tissu;
        });
        return estADroite(ville) ? couches.slice(0, 1) : [];
    });
}
