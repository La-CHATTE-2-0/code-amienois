import type { Composition } from "../../../core/compositionFaluche";
import type { DrapeauCirculaire, GroupeCirculaire, PieceCirculaire } from "../../../core/circulaireFaluche";
import type { Fabrique } from "../workshop/fabrique";
import type { TourDeTete } from "../surface/tourDeTete";

export type PieceDuTour = PieceCirculaire | DrapeauCirculaire;

/** Groupe d'insignes placé sur le tour de tête. */
export interface GroupePlace {
    groupe: GroupeCirculaire;
    /** Insignes à hauteur normale, puis petits chiffres du bas. */
    corps: PieceCirculaire[];
    bas: PieceCirculaire[];
    /** Distance depuis le départ et largeur, en mètres. */
    debut: number;
    largeur: number;
    /** Angles du début et de la fin. */
    de: number;
    a: number;
}

export interface PlacementCirculaire {
    groupes: GroupePlace[];
    /** Réduction des insignes quand le tour est plein. */
    echelle: number;
    /** Angle du premier insigne. */
    depart: number;
    /** Angle de chaque ruban pendu : croix, bourreau, évêque. */
    pendus: Map<string, number>;
}

interface Pendu {
    cle: string;
    but: number;
    phi: number;
    largeur: number;
    /** Demi-largeur en degrés, avec une marge. */
    demi: number;
    droite: boolean;
    /** Rang du groupe avant lequel il se glisse. */
    trou?: number;
    /** Aucune place : posé par-dessus les insignes. */
    force?: boolean;
}

export const RAYON_TOUR = 0.097;
/** Écart entre deux insignes d'un même groupe. */
export const ECART = 0.0024;
/** Espace entre deux mots, pour des lettres de taille 1. */
const ESPACE = 0.01;
/** Croix portée à gauche en activité, à droite à la retraite. */
const PHI_ACTIF = 186;
const PHI_RETRAITE = 354;
/** Le front : milieu de l'avant. */
const FRONT = 90;

const somme = (valeurs: Iterable<number>) => [...valeurs].reduce((s, x) => s + x, 0);

/** Vide à laisser avant un insigne, en plus de l'écart. */
export const videAvant = (piece: PieceDuTour) => ("espace" in piece && piece.espace ? ESPACE * piece.taille : 0);

/** Largeur d'insignes côte à côte. */
export const largeurDe = (pieces: PieceDuTour[], fabrique: Fabrique) =>
    somme(pieces.map((piece) => videAvant(piece) + fabrique.mesurer(piece).largeur)) +
    Math.max(0, pieces.length - 1) * ECART;

function rubansPendus({ croix, retraite, pendus }: Composition): Pendu[] {
    return [false, true].flatMap((droite) => {
        const portee = droite ? retraite : croix;
        const rubans = [
            ...(portee ? [{ cle: portee.cle as string, largeur: 0.025 }] : []),
            ...pendus.filter((x) => x.droite === droite).map(({ cle }) => ({ cle, largeur: 0.036 })),
        ];
        return rubans.map(({ cle, largeur }, i) => {
            const but = droite ? PHI_RETRAITE - i * 36 : PHI_ACTIF + i * 36;
            const demi = (((largeur / 2 + 0.002) / RAYON_TOUR) * 180) / Math.PI;
            return { cle, but, phi: but, largeur, demi, droite };
        });
    });
}

/**
 * Place les insignes dans l'ordre de lecture, l'emblème du baptême au milieu du front.
 * Les écarts se resserrent quand le tour est plein, et les croix se glissent entre deux insignes.
 */
export function placerCirculaire(composition: Composition, fabrique: Fabrique, tour: TourDeTete): PlacementCirculaire {
    const { front } = composition.circulaire;
    const groupes = composition.circulaire.groupes.map((groupe) => {
        const corps = groupe.pieces.filter((piece) => !piece.bas);
        const bas = groupe.pieces.filter((piece) => piece.bas);
        const largeur = Math.max(
            groupe.moivre ? 0.03 : groupe.noir ? 0.022 : 0,
            groupe.sous ? largeurDe(groupe.sous, fabrique) : 0,
            largeurDe(corps, fabrique) + (bas.length ? largeurDe(bas, fabrique) + ECART : 0),
        );
        return { groupe, corps, bas, largeur };
    });
    const total = somme(groupes.map((g) => g.largeur));
    const rangFront = groupes.findIndex(({ groupe }) => groupe.cle === front);

    /** Écarts imposés pour laisser passer un ruban pendu. */
    const trous = new Map<number, number>();
    const ecartNormal = (i: number) => {
        if (!i) return 0;
        return groupes[i].groupe.serre && groupes[i - 1].groupe.serre ? 0.009 : 0.015;
    };
    let serre = 1;
    let echelle = 1;
    let depart = 0;
    const ecart = (i: number) => trous.get(i) ?? ecartNormal(i) * Math.max(0, serre);
    /** Longueur occupée par les groupes jusqu'à celui-ci, non compris. */
    const longueurAvant = (fin: number) =>
        somme(groupes.slice(0, fin).map(({ largeur }, i) => ecart(i) + largeur * echelle));

    const regler = () => {
        const place = tour.longueur * 0.93 - somme(trous.values());
        const vides = somme(groupes.map((_, i) => (trous.has(i) ? 0 : ecartNormal(i))));
        serre = Math.min(1, (place - total) / Math.max(vides, 1e-6));
        echelle = total > place ? place / total : 1;

        let avantFront: number;
        if (!front) avantFront = longueurAvant(groupes.length) / 2;
        else if (rangFront < 0) {
            // Pas encore d'emblème : initiales et bac gardent leur place, avant le milieu du front
            const annee = groupes.findIndex(({ groupe }) => groupe.cle.includes("annee"));
            avantFront = 0.026 + longueurAvant(annee < 0 ? groupes.length : annee);
        } else avantFront = longueurAvant(rangFront) + ecart(rangFront) + (groupes[rangFront].largeur * echelle) / 2;
        depart = tour.avancer(FRONT, -avantFront);
    };
    const placer = (): GroupePlace[] =>
        groupes.map((g, i) => {
            const debut = longueurAvant(i) + ecart(i);
            const [de, a] = [debut, debut + g.largeur * echelle].map((s) => tour.avancer(depart, s));
            return { ...g, debut, de, a };
        });

    regler();
    const premiers = placer();
    const pendus = rubansPendus(composition);
    const milieu = (places: GroupePlace[], i: number) => (places[i - 1].a + places[i].de) / 2;
    const touche = ([de, a]: number[], phi: number, demi: number) =>
        [-360, 0, 360].some((t) => a + t > phi - demi && de + t < phi + demi);
    const essais = [0, 4, -4, 8, -8, 12, -12, 16, -16, 20, -20];

    /** Pose les rubans pendus sur du ruban nu. Rend le premier qui n'a pas de place. */
    const suspendre = (): Pendu | undefined => {
        const places = placer();
        for (const x of pendus) if (x.trou) x.phi = milieu(places, x.trou);
        for (const [rang, x] of pendus.entries()) {
            if (x.trou || x.force) continue;
            const autres = pendus.filter((y, i) => y !== x && (y.trou || i < rang));
            const pris = [
                ...places.map(({ de, a }) => [de, a]),
                ...autres.map((y) => [y.phi - y.demi, y.phi + y.demi]),
            ];
            const phi = [...essais, ...(x.droite ? [-24, -28, -32, -36, -40] : [])]
                .map((decalage) => x.but + decalage)
                .find((essai) => !pris.some((bornes) => touche(bornes, essai, x.demi)));
            if (phi === undefined) return x;
            x.phi = phi;
        }
    };
    for (let passe = 0; passe <= 2 * pendus.length; passe++) {
        const coince = suspendre();
        if (!coince) break;
        // Écarte les deux insignes les plus proches de sa place : avant le front à droite, après à gauche
        const apresFront = Math.max(1, rangFront + 1);
        const [debut, fin] = coince.droite ? [1, apresFront] : [apresFront, groupes.length];
        const loin = (i: number) => Math.abs(milieu(premiers, i) - coince.but);
        for (let i = debut; i < fin; i++) {
            if (!trous.has(i) && (!coince.trou || loin(i) < loin(coince.trou))) coince.trou = i;
        }
        if (coince.trou) {
            trous.set(coince.trou, coince.largeur + 0.004);
            regler();
        } else coince.force = true;
    }
    return { groupes: placer(), echelle, depart, pendus: new Map(pendus.map(({ cle, phi }) => [cle, phi])) };
}
