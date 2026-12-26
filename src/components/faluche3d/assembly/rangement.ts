/** Encombrement d'un insigne à plat, en cm. */
export interface Encombrement {
    largeur: number;
    longueur: number;
}

/** Place sur le velours : angle depuis la droite vers l'avant en degrés, distance au centre en cm de tissu. */
export interface Place {
    angle: number;
    distance: number;
}

export interface Rangement {
    /** Réduction appliquée à tous les insignes pour qu'ils tiennent. */
    echelle: number;
    /** « null » : plus de place pour celui-ci. */
    places: (Place | null)[];
}

const PAS_DISTANCE = 0.1;
const PAS_ANGLE = 0.4;
const [ANGLE_MIN, ANGLE_MAX] = [-30, 85];
const [DISTANCE_MIN, DISTANCE_MAX] = [4, 17];
/** Milieu de la partie officielle : les insignes se rangent autour. */
const ANGLE_MILIEU = 31;
/** Écart entre deux insignes, en cm. */
const MARGE = 0.22;
/** Échelle des insignes et distance du bord, de la meilleure à la plus serrée. */
const ESSAIS = [
    { echelle: 1, bord: 15.6 },
    ...[1, 0.92, 0.84, 0.76, 0.68, 0.6, 0.52].map((echelle) => ({ echelle, bord: 16.6 })),
];

/** Cases occupées du velours, avec leur somme par rang pour tester vite une place. */
class Damier {
    readonly rangs = Math.ceil((DISTANCE_MAX - DISTANCE_MIN) / PAS_DISTANCE);
    readonly colonnes = Math.round((ANGLE_MAX - ANGLE_MIN) / PAS_ANGLE) + 1;
    private readonly occupees = new Uint8Array(this.rangs * this.colonnes);
    private readonly sommes = new Uint16Array(this.rangs * (this.colonnes + 1));

    copier(modele: Damier) {
        this.occupees.set(modele.occupees);
        this.sommes.set(modele.sommes);
        return this;
    }

    remplir(estLibre: (rang: number, colonne: number) => boolean) {
        for (let i = 0; i < this.rangs; i++) {
            for (let j = 0; j < this.colonnes; j++) this.occupees[i * this.colonnes + j] = estLibre(i, j) ? 0 : 1;
            this.compter(i);
        }
        return this;
    }

    private compter(rang: number) {
        const debut = rang * (this.colonnes + 1);
        for (let j = 0; j < this.colonnes; j++) {
            this.sommes[debut + j + 1] = this.sommes[debut + j] + this.occupees[rang * this.colonnes + j];
        }
    }

    estLibre(rang: number, colonne: number, demi: number) {
        const debut = rang * (this.colonnes + 1) + colonne;
        return (
            colonne >= demi &&
            colonne + demi < this.colonnes &&
            this.sommes[debut + demi + 1] === this.sommes[debut - demi]
        );
    }

    occuper(rang: number, colonne: number, demi: number) {
        const milieu = rang * this.colonnes + colonne;
        this.occupees.fill(1, milieu - demi, milieu + demi + 1);
        this.compter(rang);
    }
}

/**
 * Range les insignes sur la partie officielle du velours, sans qu'ils se touchent.
 * libre : le velours est-il nu et dans la zone ? rayon : rayon réel à cette distance du centre.
 */
export function ranger(
    insignes: Encombrement[],
    libre: (angle: number, distance: number) => boolean,
    rayon: (distance: number) => number,
): Rangement {
    if (!insignes.length) return { echelle: 1, places: [] };
    const angleDe = (colonne: number) => ANGLE_MIN + colonne * PAS_ANGLE;
    const distanceDe = (rang: number) => DISTANCE_MIN + rang * PAS_DISTANCE;
    const nu = new Damier().remplir((i, j) => libre(angleDe(j), distanceDe(i)));
    const damier = new Damier();
    // Colonnes occupées de chaque côté par un insigne d'un cm de large
    const demis = Array.from({ length: nu.rangs }, (_, i) => 90 / (Math.PI * rayon(distanceDe(i)) * PAS_ANGLE));
    const ecart = (colonne: number) => Math.abs(angleDe(colonne) - ANGLE_MILIEU);
    const colonnes = Array.from({ length: nu.colonnes }, (_, j) => j).sort((a, b) => ecart(a) - ecart(b));
    // Plusieurs ordres essayés, des plus encombrants aux plus petits : l'un range souvent mieux que l'autre
    const mesures: ((x: Encombrement) => number)[] = [
        (x) => x.largeur * x.longueur,
        (x) => x.longueur,
        (x) => x.largeur,
        (x) => Math.max(x.largeur, x.longueur),
    ];
    const ordres = mesures.map((mesure) =>
        insignes.map((_, i) => i).sort((a, b) => mesure(insignes[b]) - mesure(insignes[a]) || a - b),
    );

    /** Première place libre, du bord vers le centre et du milieu vers les côtés. */
    const placer = (largeur: number, longueur: number, bord: number): Place | null => {
        const hauteur = Math.ceil(longueur / PAS_DISTANCE);
        const demi = (rang: number) => Math.ceil(largeur * demis[rang]);
        for (let haut = Math.floor((bord - DISTANCE_MIN) / PAS_DISTANCE); haut >= hauteur; haut--) {
            const rangs = Array.from({ length: hauteur + 1 }, (_, i) => haut - hauteur + i);
            const colonne = colonnes.find((j) => rangs.every((i) => damier.estLibre(i, j, demi(i))));
            if (colonne === undefined) continue;
            for (const i of rangs) damier.occuper(i, colonne, demi(i));
            return { angle: angleDe(colonne), distance: distanceDe(haut - hauteur / 2) };
        }
        return null;
    };

    let mieux: Rangement = { echelle: 1, places: [] };
    let poses = -1;
    for (const { echelle, bord } of ESSAIS) {
        for (const ordre of ordres) {
            damier.copier(nu);
            const places: Rangement["places"] = insignes.map(() => null);
            for (const i of ordre) {
                const { largeur, longueur } = insignes[i];
                places[i] = placer(largeur * echelle + MARGE, longueur * echelle + MARGE, bord);
            }
            const nombre = places.filter(Boolean).length;
            if (nombre > poses) {
                mieux = { echelle, places };
                poses = nombre;
            }
            if (nombre === insignes.length) return mieux;
        }
    }
    return mieux;
}
