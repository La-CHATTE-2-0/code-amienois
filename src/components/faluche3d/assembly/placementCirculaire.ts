import { MathUtils } from "three";
import type { Composition } from "../../../core/compositionFaluche";
import type { DrapeauCirculaire, GroupeCirculaire, PieceCirculaire } from "../../../core/circulaireFaluche";
import type { Fabrique } from "../workshop/fabrique";
import { BAS, HAUT, type TourDeTete } from "../surface/tourDeTete";

export type PieceDuTour = PieceCirculaire | DrapeauCirculaire;

interface GroupeMesure {
    groupe: GroupeCirculaire;
    /** Insignes à hauteur normale, puis petits chiffres du bas. */
    corps: PieceCirculaire[];
    bas: PieceCirculaire[];
    /** En mètres, avec le ruban cousu dessous, puis sans lui. */
    largeur: number;
    contenu: number;
}

/** Groupe d'insignes placé sur le tour de tête. */
export interface GroupePlace extends GroupeMesure {
    /** Distance depuis le départ, en mètres. */
    debut: number;
    /** Angles du début et de la fin. */
    de: number;
    a: number;
}

/** Groupe d'insignes placé sur le bout qui pend. */
export interface GroupePendu extends GroupeMesure {
    /** Haut et bas de sa rangée, sous le bord supérieur du circulaire. */
    haut: number;
    fond: number;
    echelle: number;
}

/** Bout du circulaire qui pend quand le tour est plein : le ruban y est plié vers le bas. */
export interface BoutPendant {
    phi: number;
    /** Réduction des insignes quand le bout touche presque le sol. */
    echelle: number;
    groupes: GroupePendu[];
}

export interface PlacementCirculaire {
    groupes: GroupePlace[];
    /** Réduction des insignes quand le tour est plein. */
    echelle: number;
    /** Angle du premier insigne. */
    depart: number;
    /** Angle de chaque ruban pendu : croix, bourreau, évêque. */
    pendus: Map<string, number>;
    bout: BoutPendant | null;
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
export const LARGEUR_RUBAN = HAUT - BAS;
/** Écarts les plus serrés avant de faire pendre la suite, par rapport aux écarts normaux. */
const SERRE_MIN = 0.35;
/** Bout qui pend : écart avec le dernier insigne, vide gardé ensuite sans et avec sécu, longueur sous le bandeau. */
const BOUT = { ecart: 0.003, vide: 0.02, secu: 0.01, longueur: 0.235 };
/** Espace entre deux mots, pour des lettres de taille 1. */
const ESPACE = 0.01;
/** Croix portée à gauche en activité, à droite à la retraite. */
const PHI_ACTIF = 186;
const PHI_RETRAITE = 354;
/** Le front : milieu de l'avant. */
const FRONT = 90;
/** Milieu de l'arrière, sur la couture du bandeau : place de la sécu. */
export const ARRIERE = 270;
/** Demi-largeur de la sécu en degrés, avec une marge. */
const DEMI_SECU = 6;

const somme = (valeurs: Iterable<number>) => [...valeurs].reduce((s, x) => s + x, 0);

/** Vide à laisser avant un insigne, en plus de l'écart. */
export const videAvant = (piece: PieceDuTour) => ("espace" in piece && piece.espace ? ESPACE * piece.taille : 0);

/** Largeur d'insignes côte à côte. */
export const largeurDe = (pieces: PieceDuTour[], fabrique: Fabrique) =>
    somme(pieces.map((piece) => videAvant(piece) + fabrique.mesurer(piece).largeur)) +
    Math.max(0, pieces.length - 1) * ECART;

/** Demi-largeur d'un ruban qui pend, en degrés, avec une marge. */
const demiAngle = (largeur: number) => (((largeur / 2 + 0.002) / RAYON_TOUR) * 180) / Math.PI;
const DEMI_BOUT = demiAngle(LARGEUR_RUBAN);

/** Range des groupes l'un sous l'autre, sous le pli du ruban. Trop nombreux, ils rétrécissent pour tenir au-dessus du sol. */
function suspendreGroupes(groupes: GroupeMesure[], fabrique: Fabrique): Omit<BoutPendant, "phi"> {
    const rangees = groupes.map((mesure) => {
        const { groupe, corps, bas, contenu } = mesure;
        const largeur = Math.min(1, (LARGEUR_RUBAN - 0.003) / contenu);
        const entier = groupe.sous || groupe.moivre || groupe.noir || groupe.quille || bas.length;
        const hauteurs = corps.map((piece) => fabrique.mesurer(piece).hauteur * largeur);
        return { mesure, largeur, hauteur: entier ? LARGEUR_RUBAN : Math.max(...hauteurs) + 0.005 };
    });
    const echelle = Math.min(1, BOUT.longueur / somme(rangees.map(({ hauteur }) => hauteur)));
    let fond = LARGEUR_RUBAN;
    const pendus = rangees.map(({ mesure, largeur, hauteur }) => {
        const haut = fond;
        fond += hauteur * echelle;
        return { ...mesure, echelle: largeur * echelle, haut, fond };
    });
    return { echelle, groupes: pendus };
}

function rubansPendus({ croix, retraite, pendus }: Composition): Pendu[] {
    return [false, true].flatMap((droite) => {
        const portee = droite ? retraite : croix;
        const rubans = [
            ...(portee ? [{ cle: portee.cle as string, largeur: 0.025 }] : []),
            ...pendus.filter((x) => x.droite === droite).map(({ cle }) => ({ cle, largeur: 0.036 })),
        ];
        return rubans.map(({ cle, largeur }, i) => {
            const but = droite ? PHI_RETRAITE - i * 36 : PHI_ACTIF + i * 36;
            const demi = demiAngle(largeur);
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
        const contenu = Math.max(
            groupe.sous ? largeurDe(groupe.sous, fabrique) : 0,
            largeurDe(corps, fabrique) + (bas.length ? largeurDe(bas, fabrique) + ECART : 0),
        );
        const largeur = Math.max(groupe.moivre ? 0.03 : groupe.noir ? 0.022 : 0, contenu);
        return { groupe, corps, bas, largeur, contenu };
    });
    const rangFront = groupes.findIndex(({ groupe }) => groupe.cle === front);
    const pendus = rubansPendus(composition);

    /** Écarts imposés pour laisser passer un ruban pendu. */
    const trous = new Map<number, number>();
    const ecartNormal = (i: number) => {
        if (!i) return 0;
        return groupes[i].groupe.serre && groupes[i - 1].groupe.serre ? 0.009 : 0.015;
    };
    /** Nombre de groupes sur le tour. Les suivants pendent. */
    let portes = groupes.length;
    let serre = 1;
    let echelle = 1;
    let depart = 0;
    const ecart = (i: number) => trous.get(i) ?? ecartNormal(i) * Math.max(0, serre);
    /** Longueur occupée par les groupes jusqu'à celui-ci, non compris. */
    const longueurAvant = (fin: number) =>
        somme(groupes.slice(0, fin).map(({ largeur }, i) => ecart(i) + largeur * echelle));

    const ajuster = () => {
        const surTour = groupes.slice(0, portes);
        const pris = portes < groupes.length ? BOUT.ecart + LARGEUR_RUBAN : 0;
        serre = echelle = 1;
        /** Fait tenir ces groupes dans cette longueur. La part de chacun est celle qui s'y trouve. */
        const tenir = (libre: number, part: (rang: number) => number) => {
            const total = somme(surTour.map(({ largeur }, i) => largeur * part(i)));
            const entiers = surTour.map((_, i) => i).filter((i) => part(i));
            const place = libre - somme(entiers.map((i) => trous.get(i) ?? 0));
            const vides = somme(entiers.map((i) => (trous.has(i) ? 0 : ecartNormal(i))));
            const jeu = (place - total) / Math.max(vides, 1e-6);
            serre = Math.min(serre, jeu);
            if (total > place) echelle = Math.min(echelle, place / total);
            return jeu;
        };
        if (!composition.secu) return tenir(pris ? tour.longueur - pris - BOUT.vide : tour.longueur * 0.93, () => 1);
        // La sécu garde sa place : l'emblème reste au front, et chaque côté s'arrête avant elle
        const [avant, apres] = [
            tour.distance(ARRIERE - 360 + DEMI_SECU, FRONT),
            tour.distance(FRONT, ARRIERE - DEMI_SECU) - (pris && pris + BOUT.secu),
        ];
        if (rangFront < 0) return tenir(2 * Math.min(avant, apres), () => 1);
        tenir(avant, (i) => (i < rangFront ? 1 : i === rangFront ? 0.5 : 0));
        return tenir(apres, (i) => (i > rangFront ? 1 : i === rangFront ? 0.5 : 0));
    };
    const regler = () => {
        let jeu = ajuster();
        while (jeu < SERRE_MIN && portes > Math.max(1, rangFront + 1)) {
            portes--;
            // Le ruban pendu qui se glissait là cherche une autre place
            for (const x of pendus) if (x.trou === portes) x.trou = undefined;
            trous.delete(portes);
            jeu = ajuster();
        }

        let avantFront: number;
        if (!front) avantFront = longueurAvant(portes) / 2;
        else if (rangFront < 0) {
            // Pas encore d'emblème : initiales et bac gardent leur place, avant le milieu du front
            const annee = groupes.findIndex(({ groupe }) => groupe.cle.includes("annee"));
            avantFront = 0.026 + longueurAvant(annee < 0 ? groupes.length : annee);
        } else avantFront = longueurAvant(rangFront) + ecart(rangFront) + (groupes[rangFront].largeur * echelle) / 2;
        depart = tour.avancer(FRONT, -avantFront);
    };
    const placer = (): GroupePlace[] =>
        groupes.slice(0, portes).map((g, i) => {
            const debut = longueurAvant(i) + ecart(i);
            const [de, a] = [debut, debut + g.largeur * echelle].map((s) => tour.avancer(depart, s));
            return { ...g, debut, de, a };
        });

    /** Le bout pend juste après le dernier insigne. */
    const placerBout = (): BoutPendant | null =>
        portes < groupes.length
            ? {
                  phi: tour.avancer(depart, longueurAvant(portes) + BOUT.ecart + LARGEUR_RUBAN / 2),
                  ...suspendreGroupes(groupes.slice(portes), fabrique),
              }
            : null;

    regler();
    const premiers = placer();
    const milieu = (places: GroupePlace[], i: number) => (places[i - 1].a + places[i].de) / 2;
    const touche = ([de, a]: number[], phi: number, demi: number) =>
        [-360, 0, 360].some((t) => a + t > phi - demi && de + t < phi + demi);
    const essais = [0, 4, -4, 8, -8, 12, -12, 16, -16, 20, -20];

    /** Pose les rubans pendus sur du ruban nu. Rend le premier qui n'a pas de place. */
    const suspendre = (): Pendu | undefined => {
        const places = placer();
        const bout = placerBout();
        for (const x of pendus) if (x.trou) x.phi = milieu(places, x.trou);
        for (const [rang, x] of pendus.entries()) {
            if (x.trou || x.force) continue;
            const autres = pendus.filter((y, i) => y !== x && (y.trou || i < rang));
            const pris = [
                ...places.map(({ de, a }) => [de, a]),
                ...autres.map((y) => [y.phi - y.demi, y.phi + y.demi]),
                ...(bout ? [[bout.phi - DEMI_BOUT, bout.phi + DEMI_BOUT]] : []),
                ...(composition.secu ? [[ARRIERE - DEMI_SECU, ARRIERE + DEMI_SECU]] : []),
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
        const [debut, fin] = coince.droite ? [1, apresFront] : [apresFront, portes];
        const loin = (i: number) =>
            Math.abs(MathUtils.euclideanModulo(milieu(premiers, i) - coince.but + 180, 360) - 180);
        for (let i = debut; i < fin; i++) {
            if (!trous.has(i) && (!coince.trou || loin(i) < loin(coince.trou))) coince.trou = i;
        }
        if (coince.trou) {
            trous.set(coince.trou, coince.largeur + 0.004);
            regler();
        } else coince.force = true;
    }
    return {
        groupes: placer(),
        echelle,
        depart,
        pendus: new Map(pendus.map(({ cle, phi }) => [cle, phi])),
        bout: placerBout(),
    };
}
