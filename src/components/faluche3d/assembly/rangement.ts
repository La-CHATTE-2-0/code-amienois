/** Encombrement d'un insigne à plat, en cm. */
export interface Encombrement {
    /** Points de son contour, depuis son milieu : x vers la droite, y vers le haut. */
    contour: [x: number, y: number][];
    /** Son nom : la même faluche est toujours cousue pareil. */
    nom: string;
    /** Doit rester droit. */
    droit: boolean;
}

/** Place sur le velours : angle depuis la droite vers l'avant en degrés, distance au centre en cm de tissu. */
export interface Place {
    angle: number;
    distance: number;
    /** Penché vers la gauche, en degrés. */
    penche: number;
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
const [DISTANCE_MIN, DISTANCE_MAX] = [4, 18.6];
/** Vide autour d'un insigne, en cm. */
const MARGE = 0.2;
const PENCHE_MAX = 26;
const ECHELLES = [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.5];

const RANGS = Math.ceil((DISTANCE_MAX - DISTANCE_MIN) / PAS_DISTANCE);
const COLONNES = Math.round((ANGLE_MAX - ANGLE_MIN) / PAS_ANGLE) + 1;

/** Partie de chaque rang couverte par un insigne, en cm depuis son milieu. */
type Silhouette = [rang: number, gauche: number, droite: number][];

/** Cases occupées du velours, avec leur somme par rang pour tester vite une place. */
class Damier {
    private readonly occupees = new Uint8Array(RANGS * COLONNES);
    private readonly sommes = new Uint16Array(RANGS * (COLONNES + 1));

    /** parCm : colonnes dans un cm de large, à chaque rang. */
    constructor(private readonly parCm: number[]) {}

    copier(modele: Damier) {
        this.occupees.set(modele.occupees);
        this.sommes.set(modele.sommes);
        return this;
    }

    remplir(estLibre: (rang: number, colonne: number) => boolean) {
        for (let i = 0; i < RANGS; i++) {
            for (let j = 0; j < COLONNES; j++) this.occupees[i * COLONNES + j] = estLibre(i, j) ? 0 : 1;
            this.compter(i);
        }
        return this;
    }

    private compter(rang: number) {
        const debut = rang * (COLONNES + 1);
        for (let j = 0; j < COLONNES; j++) {
            this.sommes[debut + j + 1] = this.sommes[debut + j] + this.occupees[rang * COLONNES + j];
        }
    }

    estLibre(silhouette: Silhouette, rang: number, colonne: number) {
        for (const [ecart, gauche, droite] of silhouette) {
            const i = rang + ecart;
            if (i < 0 || i >= RANGS) return false;
            const de = Math.floor(colonne + gauche * this.parCm[i]);
            const a = Math.ceil(colonne + droite * this.parCm[i]);
            if (de < 0 || a >= COLONNES) return false;
            const debut = i * (COLONNES + 1);
            if (this.sommes[debut + a + 1] !== this.sommes[debut + de]) return false;
        }
        return true;
    }

    occuper(silhouette: Silhouette, rang: number, colonne: number) {
        for (const [ecart, gauche, droite] of silhouette) {
            const i = rang + ecart;
            const milieu = i * COLONNES + colonne;
            this.occupees.fill(
                1,
                Math.floor(milieu + gauche * this.parCm[i]),
                Math.ceil(milieu + droite * this.parCm[i]) + 1,
            );
            this.compter(i);
        }
    }
}

/** Silhouette d'un contour penché et réduit, élargie d'une marge. */
function silhouetteDe(contour: Encombrement["contour"], penche: number, echelle: number, marge: number): Silhouette {
    const a = (penche * Math.PI) / 180;
    const [c, s] = [Math.cos(a) * echelle, Math.sin(a) * echelle];
    const rangs = new Map<number, [number, number]>();
    const plus = Math.round(marge / PAS_DISTANCE);
    for (const [x, y] of contour) {
        const [px, py] = [x * c - y * s, x * s + y * c];
        const milieu = Math.round(-py / PAS_DISTANCE);
        for (let rang = milieu - plus; rang <= milieu + plus; rang++) {
            const bords = rangs.get(rang);
            if (!bords) rangs.set(rang, [px - marge, px + marge]);
            else {
                bords[0] = Math.min(bords[0], px - marge);
                bords[1] = Math.max(bords[1], px + marge);
            }
        }
    }
    return [...rangs].map(([rang, [gauche, droite]]) => [rang, gauche, droite]);
}

/** Suite de nombres au hasard, toujours la même pour ce nom. */
function tirages(nom: string) {
    let graine = 2166136261;
    for (const c of nom) graine = Math.imul(graine ^ c.charCodeAt(0), 16777619);
    return () => {
        graine = (graine + 0x6d2b79f5) | 0;
        let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Case où peut tomber le milieu d'un insigne ; x et y en cm. */
interface Case {
    rang: number;
    colonne: number;
    x: number;
    y: number;
}
const ecartCarre = (a: Case, b: { x: number; y: number }) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

/** Insignes déjà cousus, et ce qu'ils laissent libre. */
interface Ouvrage extends Rangement {
    damier: Damier;
    prises: Case[];
}

/**
 * Coud les insignes l'un après l'autre sur la partie officielle du velours, comme au fil des années :
 * chacun où il y a de la place, un peu de travers, sans bouger les autres. Quand rien n'est assez grand,
 * tout est recousu plus serré, puis plus petit.
 * libre : le velours est-il nu et dans la zone ? rayon : rayon réel à cette distance du centre.
 * bosse : de combien de cm le velours est bombé sous un insigne de cette demi-hauteur.
 */
export function ranger(
    insignes: Encombrement[],
    libre: (angle: number, distance: number) => boolean,
    rayon: (distance: number) => number,
    bosse: (angle: number, distance: number, demi: number) => number,
): Rangement {
    if (!insignes.length) return { echelle: 1, places: [] };
    const angleDe = (colonne: number) => ANGLE_MIN + colonne * PAS_ANGLE;
    const distanceDe = (rang: number) => DISTANCE_MIN + rang * PAS_DISTANCE;
    const parCm = Array.from({ length: RANGS }, (_, i) => 180 / (Math.PI * rayon(distanceDe(i)) * PAS_ANGLE));
    const nu = new Damier(parCm).remplir((i, j) => libre(angleDe(j), distanceDe(i)));

    const cases: Case[] = [];
    for (let rang = 0; rang < RANGS; rang += 2) {
        for (let colonne = 0; colonne < COLONNES; colonne += 2) {
            if (!nu.estLibre([[0, 0, 0]], rang, colonne)) continue;
            cases.push({ rang, colonne, x: (colonne - COLONNES / 2) / parCm[rang], y: rang * PAS_DISTANCE });
        }
    }
    const moyenne = (axe: "x" | "y") => cases.reduce((s, c) => s + c[axe], 0) / cases.length;
    const milieu = { x: moyenne("x"), y: moyenne("y") };

    /** Un insigne long évite l'arrondi du velours, où ses bouts dépasseraient. */
    const gene = ({ rang, colonne }: Case, demi: number) => 14 * bosse(angleDe(colonne), distanceDe(rang), demi);

    /** Une grande place, plutôt loin des autres : la meilleure de quelques-unes prises au hasard. */
    const auLarge = ({ damier, prises }: Ouvrage, silhouette: Silhouette, demi: number, tirer: () => number) => {
        let choisie: Case | undefined;
        let mieux = -Infinity;
        let vues = 0;
        for (let essai = 0; essai < 160 && vues < 12; essai++) {
            const ici = cases[Math.floor(tirer() * cases.length)];
            if (!ici || !damier.estLibre(silhouette, ici.rang, ici.colonne)) continue;
            vues++;
            const vide = Math.sqrt(Math.min(16, ...prises.map((prise) => ecartCarre(ici, prise))));
            const note = vide - 0.35 * Math.sqrt(ecartCarre(ici, milieu)) - gene(ici, demi);
            if (note > mieux) [mieux, choisie] = [note, ici];
        }
        return choisie;
    };
    /** La place libre la plus proche du milieu, à plat si possible. */
    const auPlusPres = ({ damier }: Ouvrage, silhouette: Silhouette, demi: number) => {
        let choisie: Case | undefined;
        let mieux = Infinity;
        for (const ici of cases) {
            let ecart = ecartCarre(ici, milieu);
            if (ecart >= mieux || !damier.estLibre(silhouette, ici.rang, ici.colonne)) continue;
            ecart += gene(ici, demi) ** 2;
            if (ecart >= mieux) continue;
            [mieux, choisie] = [ecart, ici];
        }
        return choisie;
    };

    /** Coud un insigne sans bouger les autres. Rend faux s'il n'y a pas de place. */
    const coudre = (ouvrage: Ouvrage, i: number, serre: boolean): boolean => {
        const { contour, nom, droit } = insignes[i];
        const { echelle, damier, prises, places } = ouvrage;
        const tirer = tirages(nom);
        const demi = contour.reduce((h, [, y]) => Math.max(h, y), 0) * echelle;
        const pencher = () => (2 * tirer() - 1) * PENCHE_MAX;
        for (const penche of droit ? [0] : [pencher(), pencher(), 0]) {
            const large = silhouetteDe(contour, penche, echelle, MARGE);
            const place = (!serre && auLarge(ouvrage, large, demi, tirer)) || auPlusPres(ouvrage, large, demi);
            if (!place) continue;
            damier.occuper(silhouetteDe(contour, penche, echelle, 0), place.rang, place.colonne);
            prises.push(place);
            places[i] = { angle: angleDe(place.colonne), distance: distanceDe(place.rang), penche };
            return true;
        }
        return false;
    };
    const vide = (echelle: number): Ouvrage => ({
        echelle,
        damier: new Damier(parCm).copier(nu),
        prises: [],
        places: [],
    });

    const surfaces = insignes.map(({ contour }) =>
        silhouetteDe(contour, 0, 1, 0).reduce((s, [, gauche, droite]) => s + droite - gauche, 0),
    );
    /** Recoud tout ce qui l'était déjà, avec un insigne de plus : dans le même ordre, sinon les plus grands d'abord. */
    const recoudre = (dernier: number, echelle: number): Ouvrage | undefined => {
        const cousus = Array.from({ length: dernier + 1 }, (_, i) => i);
        const parTaille = [...cousus].sort((a, b) => surfaces[b] - surfaces[a] || a - b);
        for (const reduite of ECHELLES.filter((x) => x <= echelle)) {
            for (const ordre of [cousus, parTaille]) {
                const ouvrage = vide(reduite);
                if (ordre.every((i) => coudre(ouvrage, i, true))) return ouvrage;
            }
        }
    };

    let ouvrage = vide(1);
    let plein = false;
    insignes.forEach((_, i) => {
        if (coudre(ouvrage, i, false)) return;
        const recousu = plein ? undefined : recoudre(i, ouvrage.echelle);
        // Même au plus petit, il en manque : les suivants ne prennent que les trous
        if (recousu) ouvrage = recousu;
        else {
            plein = true;
            ouvrage.places[i] = null;
        }
    });
    return { echelle: ouvrage.echelle, places: ouvrage.places };
}
