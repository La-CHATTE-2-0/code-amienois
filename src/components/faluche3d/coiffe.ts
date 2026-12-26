import {
    BufferAttribute,
    BufferGeometry,
    Float32BufferAttribute,
    MathUtils,
    Matrix3,
    Matrix4,
    type Mesh,
    Vector3,
} from "three";

/** Point du plan de couture en cm (u vers la droite du porteur, v vers l'avant), ou du patron (disque de rayon 1). */
export type Point = [number, number];
/** Une matrice par pose : velours droit, velours tombé sur l'oreille gauche. */
export type Poses = [Matrix4, Matrix4];

/** Rayon du patron de la coiffe dans sa texture. */
const RAYON_UV = 0.492;
/** Rayon du patron, en cm de tissu. */
export const RAYON_PATRON = 21.5;
/** Pas de calcul le long d'un ruban, en cm. */
const PAS = 0.2;
const TOUR = 2 * Math.PI;

const angleCourt = (a: number) => MathUtils.euclideanModulo(a + Math.PI, TOUR) - Math.PI;
const progressif = (x: number) => MathUtils.smoothstep(x, 0, 1);

/** Valeur lue sur une ligne brisée. */
function interpoler(x: number, xs: number[], ys: number[]): number {
    if (x <= xs[0]) return ys[0];
    for (let i = 1; i < xs.length; i++) {
        if (x <= xs[i]) return ys[i - 1] + ((ys[i] - ys[i - 1]) * (x - xs[i - 1])) / (xs[i] - xs[i - 1] || 1);
    }
    return ys[ys.length - 1];
}

/** Triangles du plan rangés par cases, pour trouver vite celui qui contient un point. */
class Grille {
    private readonly cases = new Map<number, number[]>();

    constructor(
        private readonly points: ArrayLike<number>,
        private readonly triangles: ArrayLike<number>,
        private readonly pas: number,
        garder: (triangle: number) => boolean = () => true,
    ) {
        for (let t = 0; t < triangles.length; t += 3) {
            if (!garder(t)) continue;
            const coins = [0, 1, 2].map((k) => 2 * triangles[t + k]);
            const [x0, x1] = this.bornes(coins.map((c) => points[c]));
            const [y0, y1] = this.bornes(coins.map((c) => points[c + 1]));
            for (let i = x0; i <= x1; i++) {
                for (let j = y0; j <= y1; j++) {
                    const cle = this.cle(i, j);
                    const liste = this.cases.get(cle);
                    if (liste) liste.push(t);
                    else this.cases.set(cle, [t]);
                }
            }
        }
    }

    private cle(i: number, j: number) {
        return i * 4096 + j;
    }

    private bornes(valeurs: number[]) {
        return [Math.floor(Math.min(...valeurs) / this.pas), Math.floor(Math.max(...valeurs) / this.pas)];
    }

    /** Triangles qui contiennent le point, avec le poids de chaque coin. */
    *chercher(x: number, y: number, marge = 1e-6): Generator<[triangle: number, poids: number[]]> {
        const { points: p, triangles } = this;
        for (const t of this.cases.get(this.cle(Math.floor(x / this.pas), Math.floor(y / this.pas))) ?? []) {
            const [a, b, c] = [0, 1, 2].map((k) => 2 * triangles[t + k]);
            const [bx, by, cx, cy] = [p[b] - p[a], p[b + 1] - p[a + 1], p[c] - p[a], p[c + 1] - p[a + 1]];
            const aire = bx * cy - cx * by;
            if (Math.abs(aire) < 1e-14) continue;
            const v = ((x - p[a]) * cy - cx * (y - p[a + 1])) / aire;
            const w = (bx * (y - p[a + 1]) - (x - p[a]) * by) / aire;
            if (v >= -marge && w >= -marge && v + w <= 1 + marge) yield [t, [1 - v - w, v, w]];
        }
    }

    contient(x: number, y: number): boolean {
        return !this.chercher(x, y, 1e-4).next().done;
    }
}

/** Étape le long d'un ruban : distance au centre (cm de tissu), angle autour du centre, direction par rapport à cet angle. */
type Etape = [distance: number, angle: number, direction: number];

export interface OptionsBande {
    /** Départ, sur le plan de couture. */
    depart: Point;
    /** Direction en degrés : 0 = droite du porteur, 90 = avant. */
    cap: number;
    /** Bords par rapport à l'axe, en cm. */
    gauche: number;
    droite: number;
    /** +1 ou -1 : coupe à 120° au départ, pour un pli. */
    onglet?: number;
    avance?: number;
    /** Hauteur au-dessus du velours, en m. */
    hauteur?: number;
    /** Prolongé de l'autre côté du départ. */
    traverse?: boolean;
    /** Bout laissé libre à l'arrière, en m : le ruban n'est plus cousu passé le bord du velours, et il pend. */
    libre?: number;
}

/** Géométrie cousue sur le velours, avec sa place sur le patron. */
export interface Tissu {
    geometrie: BufferGeometry;
    patron: Point[];
    faces: number[];
    /** Bas du bout libre, s'il y en a un : x vers la droite du ruban vu de face, y vers le haut. */
    bout?: Poses;
}

/** Points d'un bord à l'autre d'un ruban. */
const COINS = 9;

/**
 * Passé ce rang, le ruban n'est plus cousu : il quitte le velours dans son élan, puis pend droit.
 * Les rangs suivants sont déplacés. Rend la place du bas du ruban.
 */
function laisserTomber(positions: Float32Array, bord: number): Matrix4 {
    const lire = (rang: number, coin: number) => new Vector3().fromArray(positions, 3 * (rang * COINS + coin));
    const milieu = lire(bord, (COINS - 1) / 2);
    const elan = milieu
        .clone()
        .sub(lire(bord - 1, (COINS - 1) / 2))
        .normalize();
    // Le premier et le dernier point rentrent dans le velours : la largeur se lit entre les suivants
    const travers = lire(bord, COINS - 2).sub(lire(bord, 1));
    const largeur = travers.length();
    travers.normalize();
    const dehors = new Vector3(milieu.x * 0.6, milieu.y, 0).normalize();
    const haut = new Vector3(0, 0, 1);
    const droite = haut.clone().cross(dehors);
    const traversFinal = droite.clone().multiplyScalar(Math.sign(droite.dot(travers)));
    const place = (coin: number) => (MathUtils.clamp((coin - 1) / (COINS - 3), 0, 1) - 0.5) * largeur;
    const ecarts = Array.from({ length: COINS }, (_, coin) =>
        lire(bord, coin).sub(milieu).addScaledVector(travers, -place(coin)),
    );
    const pas = PAS / 100;
    const centre = milieu.clone();
    for (let rang = bord + 1; rang < positions.length / 3 / COINS; rang++) {
        const chute = (rang - bord) * pas;
        const t = MathUtils.smoothstep(chute, 0, 0.014);
        const direction = elan.clone().lerp(haut.clone().negate(), t).normalize();
        centre.addScaledVector(direction, pas);
        const cote = travers.clone().lerp(traversFinal, t).normalize();
        for (let coin = 0; coin < COINS; coin++) {
            const x = place(coin);
            const vague = 0.0003 * Math.sin(chute * 90 + 0.4) + 0.0002 * Math.sin(x * 140 + chute * 55);
            centre
                .clone()
                .addScaledVector(cote, x)
                .addScaledVector(ecarts[coin], 1 - t)
                .addScaledVector(dehors, vague * t)
                .toArray(positions, 3 * (rang * COINS + coin));
        }
    }
    return new Matrix4().makeBasis(droite, haut, dehors).setPosition(centre);
}

/**
 * Velours de la faluche : passage du patron, disque de tissu à plat, à la surface en 3D dans ses deux poses.
 * Repère du modèle, en mètres : x = gauche du porteur, -y = avant, z = haut.
 */
export class Coiffe {
    private readonly triangles: ArrayLike<number>;
    private readonly positions: [Float32Array, Float32Array];
    private readonly normales: Float32Array[];
    private readonly patron: Float32Array;
    private readonly parPatron: Grille;
    private readonly parPlan: Grille;
    /** Profil moyen : rayon sur le patron, rayon réel et longueur de tissu depuis le centre (cm). */
    private readonly profil = { patron: [0], rayon: [0], longueur: [0] };
    private readonly longueur: number;

    constructor(maille: Mesh, versModele: Matrix4) {
        const { position, uv } = maille.geometry.attributes;
        const chute = maille.geometry.morphAttributes.position![0];
        const matrice = versModele.clone().multiply(maille.matrixWorld);
        const n = position.count;
        const point = new Vector3();
        const ecart = new Vector3();
        const plan = new Float32Array(2 * n);
        this.triangles = maille.geometry.index!.array;
        this.positions = [new Float32Array(3 * n), new Float32Array(3 * n)];
        this.patron = new Float32Array(2 * n);
        for (let i = 0; i < n; i++) {
            point
                .fromBufferAttribute(position, i)
                .applyMatrix4(matrice)
                .toArray(this.positions[0], 3 * i);
            plan.set([point.x * 100, point.y * 100], 2 * i);
            ecart.fromBufferAttribute(chute as BufferAttribute, i);
            point
                .fromBufferAttribute(position, i)
                .add(ecart)
                .applyMatrix4(matrice)
                .toArray(this.positions[1], 3 * i);
            this.patron.set([(uv.getX(i) - 0.5) / RAYON_UV, (0.5 - uv.getY(i)) / RAYON_UV], 2 * i);
        }
        this.normales = this.positions.map((positions) => this.calculerNormales(positions));
        this.parPatron = new Grille(this.patron, this.triangles, 0.04);
        // Vu de dessus, seulement la partie plate
        this.parPlan = new Grille(plan, this.triangles, 1, (t) => this.rayonPatron(this.triangles[t]) < 0.66);
        this.longueur = this.mesurerProfil();
    }

    private rayonPatron(sommet: number) {
        return Math.hypot(this.patron[2 * sommet], this.patron[2 * sommet + 1]);
    }

    private mesurerProfil(): number {
        const pas = 48;
        const anneaux = Array.from({ length: pas + 1 }, () => ({ rayon: 0, hauteur: 0, nombre: 0 }));
        const positions = this.positions[0];
        for (let i = 0; i < positions.length / 3; i++) {
            const anneau = anneaux[Math.round(Math.min(1, this.rayonPatron(i)) * pas)];
            anneau.rayon += Math.hypot(positions[3 * i], positions[3 * i + 1]) * 100;
            anneau.hauteur += positions[3 * i + 2] * 100;
            anneau.nombre++;
        }
        const { patron, rayon, longueur } = this.profil;
        let hauteurAvant: number | null = null;
        let total = 0;
        anneaux.forEach((anneau, k) => {
            if (!anneau.nombre) return;
            const r = anneau.rayon / anneau.nombre;
            const h = anneau.hauteur / anneau.nombre;
            if (k > 0) {
                total += Math.hypot(r - rayon[rayon.length - 1], hauteurAvant === null ? 0 : h - hauteurAvant);
                patron.push(k / pas);
                rayon.push(r);
                longueur.push(total);
            }
            hauteurAvant = h;
        });
        return total;
    }

    /** Normales lisses : les sommets confondus des coutures de texture sont réunis avant le calcul. */
    private calculerNormales(positions: Float32Array): Float32Array {
        const n = positions.length / 3;
        const premiers = new Map<string, number>();
        const uniques = Array.from({ length: n }, (_, i) => {
            const cle = [0, 1, 2].map((k) => Math.round(positions[3 * i + k] * 2e4)).join();
            if (!premiers.has(cle)) premiers.set(cle, i);
            return premiers.get(cle)!;
        });
        const sommes = Array.from({ length: n }, () => new Vector3());
        const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
        for (let t = 0; t < this.triangles.length; t += 3) {
            const coins = [0, 1, 2].map((k) => this.triangles[t + k]);
            a.fromArray(positions, 3 * coins[0]);
            b.fromArray(positions, 3 * coins[1]).sub(a);
            c.fromArray(positions, 3 * coins[2]).sub(a);
            b.cross(c);
            for (const coin of coins) sommes[uniques[coin]].add(b);
        }
        const normales = new Float32Array(positions.length);
        uniques.forEach((premier, i) =>
            a
                .copy(sommes[premier])
                .normalize()
                .toArray(normales, 3 * i),
        );
        return normales;
    }

    /** Rayon réel, en cm, à cette longueur de tissu du centre. */
    rayon(longueur: number) {
        return interpoler(longueur, this.profil.longueur, this.profil.rayon);
    }

    /** Point du patron, à cette longueur de tissu du centre. */
    polaire(longueur: number, angle: number): Point {
        const t = interpoler(longueur, this.profil.longueur, this.profil.patron);
        return [t * Math.cos(angle), t * Math.sin(angle)];
    }

    /** Rayon sur le patron en cm, à cette longueur de tissu du centre. */
    rayonSurPatron(longueur: number) {
        return interpoler(longueur, this.profil.longueur, this.profil.patron) * RAYON_PATRON;
    }

    /** Point du patron sous ce point du dessus, vu de haut, en cm. */
    sousLePlan(x: number, y: number): Point | null {
        let trouve: Point | null = null;
        let haut = -Infinity;
        const positions = this.positions[0];
        for (const [t, poids] of this.parPlan.chercher(x, y)) {
            const coins = [0, 1, 2].map((k) => this.triangles[t + k]);
            const somme = (valeur: (coin: number) => number) =>
                coins.reduce((s, coin, k) => s + poids[k] * valeur(coin), 0);
            const z = somme((coin) => positions[3 * coin + 2]);
            if (z <= haut) continue;
            haut = z;
            trouve = [somme((coin) => this.patron[2 * coin]), somme((coin) => this.patron[2 * coin + 1])];
        }
        return trouve;
    }

    /** Dessus plat : place réelle ; côtés : longueur de tissu et angle. */
    private melanger(x: number, y: number, longueur: number, angle: number): Point {
        const dessus = this.sousLePlan(x, y);
        const cote = this.polaire(longueur, angle);
        if (!dessus) return cote;
        const k = progressif((Math.hypot(x, y) - 10.6) / 1.8);
        return [MathUtils.lerp(dessus[0], cote[0], k), MathUtils.lerp(dessus[1], cote[1], k)];
    }

    /** Point du plan de couture vers le patron. */
    duPlan([u, v]: Point): Point {
        return this.melanger(-u, -v, Math.hypot(u, v), Math.atan2(-v, -u));
    }

    /** Point du patron vers la surface, à cette hauteur au-dessus du velours (m). */
    point([x, y]: Point, pose: number, hauteur = 0): Vector3 {
        const ramener = 0.985 / Math.max(0.985, Math.hypot(x, y));
        let trouve: [number, number[]] | undefined;
        for (let k = 0; k < 40 && !trouve; k++) {
            const retrait = ramener * (1 - k * 0.004);
            for (trouve of this.parPatron.chercher(x * retrait, y * retrait, k ? 1e-3 : 1e-4)) break;
        }
        const point = new Vector3();
        if (!trouve) return point;
        const [t, poids] = trouve;
        const normale = new Vector3();
        const coin = new Vector3();
        poids.forEach((p, k) => {
            const i = 3 * this.triangles[t + k];
            point.addScaledVector(coin.fromArray(this.positions[pose], i), p);
            normale.addScaledVector(coin.fromArray(this.normales[pose], i), p);
        });
        return point.addScaledVector(normale.normalize(), hauteur);
    }

    /** Ligne droite cousue depuis un point du plan, jusqu'au bord du velours. */
    chemin(depart: Point, cap: number): Etape[] {
        let angle = Math.atan2(-depart[1], -depart[0]);
        let distance = Math.hypot(...depart);
        let direction = MathUtils.degToRad(cap + 180) - angle;
        const etapes: Etape[] = [[distance, angle, direction]];
        for (let parcouru = 0; distance < this.longueur + 0.25 && parcouru < 60; parcouru += PAS) {
            if (distance < 10.5) {
                // Dessus plat : une vraie ligne droite
                const absolue = angle + direction;
                const x = distance * Math.cos(angle) + Math.cos(absolue) * PAS;
                const y = distance * Math.sin(angle) + Math.sin(absolue) * PAS;
                distance = Math.hypot(x, y);
                angle += angleCourt(Math.atan2(y, x) - angle);
                direction = absolue - angle;
            } else {
                // Côtés : le ruban suit la courbure du tissu et se redresse vers le bord
                const rayon = Math.max(this.rayon(distance), 0.3);
                const pente = (this.rayon(distance + 0.05) - this.rayon(distance - 0.05)) / 0.1;
                const redresse = distance + Math.cos(direction) * PAS > 12.6;
                distance += Math.cos(direction) * PAS;
                angle += (Math.sin(direction) / rayon) * PAS;
                const courbure = ((-pente * Math.sin(direction)) / rayon) * (pente > 0.5 ? 1 : 0.25) * PAS;
                direction += courbure - (redresse ? (angleCourt(direction) / 1.8) * PAS : 0);
            }
            etapes.push([distance, angle, direction]);
        }
        return etapes;
    }

    /** Point décalé à gauche du chemin ; biais : recul le long du chemin, pour une coupe d'onglet. */
    private decaler([distance, angle, direction]: Etape, gauche: number, biais: number): Point {
        const absolue = angle + direction;
        const x = distance * Math.cos(angle) - Math.sin(absolue) * gauche + Math.cos(absolue) * biais;
        const y = distance * Math.sin(angle) + Math.cos(absolue) * gauche + Math.sin(absolue) * biais;
        const cote = MathUtils.clamp((distance - 9.5) / 3, 0, 1);
        const longueur = distance - Math.sin(direction) * gauche;
        const angleCote = angle + (Math.cos(direction) * gauche) / Math.max(this.rayon(distance), 1);
        const anglePlat = angleCote + angleCourt(Math.atan2(y, x) - angleCote);
        return this.melanger(
            x,
            y,
            Math.min(MathUtils.lerp(Math.hypot(x, y), longueur, cote), this.longueur + 0.3),
            MathUtils.lerp(anglePlat, angleCote, cote),
        );
    }

    /** Ruban cousu. */
    bande({
        depart,
        cap,
        gauche,
        droite,
        onglet = 0,
        avance = 0,
        hauteur = 0.0008,
        traverse = false,
        libre = 0,
    }: OptionsBande): Tissu {
        const coins = COINS;
        const arriere = traverse
            ? this.chemin(depart, cap + 180)
                  .slice(1)
                  .reverse()
            : [];
        let etapes = [
            ...arriere.map(([distance, angle, direction]): Etape => [distance, angle, direction + Math.PI]),
            ...this.chemin(depart, cap),
        ];
        const bords = libre ? [0, 1].map((pose) => this.rangDuBord(etapes, pose)) : [];
        if (libre) {
            const dernier = Math.max(...bords);
            const enPlus = Array<Etape>(Math.round((libre * 100) / PAS)).fill(etapes[dernier]);
            etapes = [...etapes.slice(0, dernier + 1), ...enPlus];
        }
        const largeur = gauche - droite;
        // Le premier et le dernier rang de points rentrent dans le velours
        const rangs = [0, ...Array.from({ length: coins - 2 }, (_, i) => i / (coins - 3)), 1];
        const patron: Point[] = [];
        const hauteurs: number[] = [];
        const uv: number[] = [];
        etapes.forEach((etape, i) => {
            const s = i * PAS;
            rangs.forEach((rang, j) => {
                const lateral = gauche - largeur * rang;
                const coupe = onglet * Math.tan(Math.PI / 6) * lateral - avance;
                patron.push(this.decaler(etape, lateral, coupe * Math.max(0, 1 - s / 4)));
                const bombe = hauteur * (0.45 + 0.55 * (1 - Math.abs(2 * rang - 1) ** 12));
                // Léger froncement du tissu, plus fort sur les côtés
                const vague = Math.sin(s * 2.3 + lateral * 0.8) + Math.sin(s * 3.7 + 1.3 - lateral);
                const fronce = vague * 0.00007 * (0.4 + 1.2 * progressif((etape[0] - 12) / 2));
                hauteurs.push(j === 0 || j === coins - 1 ? -0.0012 : bombe + fronce);
                uv.push(s / 6, (gauche - rang * largeur) / 6);
            });
        });
        const bout: Matrix4[] = [];
        const tomber = libre
            ? (positions: Float32Array, pose: number) => bout.push(laisserTomber(positions, bords[pose]))
            : undefined;
        const tissu = this.coudre(patron, hauteurs, uv, quadrillage(etapes.length, coins), { tomber });
        return libre ? { ...tissu, bout: bout as Poses } : tissu;
    }

    /** Étape où le chemin passe le bord arrière du velours, là où il déborde le plus. */
    rangDuBord(etapes: Etape[], pose: number): number {
        const recul = etapes.map(([distance, angle]) => this.point(this.polaire(distance, angle), pose).y);
        return recul.indexOf(Math.max(...recul));
    }

    /** Pièce de tissu rectangulaire posée à plat. haut : direction de son haut, en degrés. */
    carre(
        centre: Point,
        haut: number,
        largeur: number,
        longueur: number,
        hauteur: number,
        colonnes = 18,
        lignes = 24,
    ): Tissu {
        const a = MathUtils.degToRad(haut);
        const patron: Point[] = [];
        const uv: number[] = [];
        for (let i = 0; i <= lignes; i++) {
            for (let j = 0; j <= colonnes; j++) {
                const x = (j / colonnes - 0.5) * largeur;
                const y = (i / lignes - 0.5) * longueur;
                const px = -(centre[0] + x * Math.sin(a) + y * Math.cos(a));
                const py = -(centre[1] - x * Math.cos(a) + y * Math.sin(a));
                patron.push(this.melanger(px, py, Math.min(Math.hypot(px, py), this.longueur), Math.atan2(py, px)));
                uv.push(j / colonnes, i / lignes);
            }
        }
        const hauteurs = patron.map(() => hauteur);
        return this.coudre(patron, hauteurs, uv, quadrillage(lignes + 1, colonnes + 1), { lisse: true });
    }

    /** Le tissu suit le velours dans ses deux poses, comme une forme de la géométrie. */
    private coudre(
        patron: Point[],
        hauteurs: number[],
        uv: number[],
        faces: number[],
        { lisse, tomber }: { lisse?: boolean; tomber?: (positions: Float32Array, pose: number) => void } = {},
    ): Tissu {
        const [droit, tombe] = [0, 1].map((pose) => {
            const positions = new Float32Array(3 * patron.length);
            patron.forEach((p, i) => this.point(p, pose, hauteurs[i]).toArray(positions, 3 * i));
            tomber?.(positions, pose);
            return lisse ? adoucir(positions, faces) : positions;
        });
        const geometrie = new BufferGeometry();
        geometrie.setIndex(faces);
        geometrie.setAttribute("uv", new Float32BufferAttribute(uv, 2));
        const normales = (positions: Float32Array) => {
            geometrie.setAttribute("position", new BufferAttribute(positions, 3));
            geometrie.computeVertexNormals();
            return geometrie.attributes.normal.array.slice() as Float32Array;
        };
        const [normalesTombe, normalesDroit] = [normales(tombe), normales(droit)];
        const ecart = (a: Float32Array, b: Float32Array) => [
            new BufferAttribute(
                a.map((v, i) => v - b[i]),
                3,
            ),
        ];
        geometrie.morphTargetsRelative = true;
        geometrie.morphAttributes.position = ecart(tombe, droit);
        geometrie.morphAttributes.normal = ecart(normalesTombe, normalesDroit);
        return { geometrie, patron, faces };
    }

    /** Rend une fonction : ce point du patron est-il hors des tissus déjà cousus ? */
    libre(tissus: Tissu[]) {
        const grilles = tissus.map(({ patron, faces }) => new Grille(patron.flat(), faces, 0.05));
        return ([x, y]: Point) => !grilles.some((grille) => grille.contient(x, y));
    }

    /**
     * Pose un insigne rigide à plat sur le velours.
     * angle : 0 = droite du porteur, 90 = avant ; rayon en cm sur le patron ; rotation 0 : haut de l'insigne vers le centre.
     */
    asseoir(angle: number, rayon: number, largeur: number, longueur: number, rotation = 0, cale = 0): Poses {
        const a = MathUtils.degToRad(angle);
        const vers = [Math.cos(a), Math.sin(a)];
        const centre: Point = [(-vers[0] * rayon) / RAYON_PATRON, (-vers[1] * rayon) / RAYON_PATRON];
        const pose = (k: number) =>
            this.asseoirPose(k, centre, vers, largeur, longueur, MathUtils.degToRad(rotation), cale);
        return [pose(0), pose(1)];
    }

    private asseoirPose(
        pose: number,
        centre: Point,
        vers: number[],
        largeur: number,
        longueur: number,
        rotation: number,
        cale: number,
    ): Matrix4 {
        const e = 0.4 / RAYON_PATRON;
        const pres = (dx: number, dy: number) => this.point([centre[0] + dx, centre[1] + dy], pose);
        const parX = pres(e, 0)
            .sub(pres(-e, 0))
            .divideScalar(2 * e);
        const parY = pres(0, e)
            .sub(pres(0, -e))
            .divideScalar(2 * e);
        const [xx, xy, yy] = [parX.dot(parX), parX.dot(parY), parY.dot(parY)];
        const determinant = xx * yy - xy * xy;
        const milieu = pres(0, 0);
        const normale = parX.clone().cross(parY).normalize();
        const [axeX, axeY] = [new Vector3(), new Vector3()];

        /** Velours sous l'insigne, dans le repère de l'insigne. */
        const sonder = () => {
            axeY.set(0, 0, 0).addScaledVector(parX, vers[0]).addScaledVector(parY, vers[1]);
            axeY.addScaledVector(normale, -axeY.dot(normale)).normalize().applyAxisAngle(normale, rotation);
            axeX.copy(axeY).cross(normale);
            const points: number[][] = [];
            for (let i = -2; i <= 2; i++) {
                for (let j = -3; j <= 3; j++) {
                    const d = axeX
                        .clone()
                        .multiplyScalar((i / 4) * largeur)
                        .addScaledVector(axeY, (j / 6) * longueur);
                    const [dx, dy] = [d.dot(parX), d.dot(parY)];
                    const q = pres((dx * yy - dy * xy) / determinant, (dy * xx - dx * xy) / determinant).sub(milieu);
                    points.push([q.dot(axeX), q.dot(axeY), q.dot(normale)]);
                }
            }
            return points;
        };

        // Le plan de l'insigne se rapproche du plan moyen du velours
        for (let essai = 0; essai < 4; essai++) {
            const [hauteur, penteX, penteY] = planMoyen(sonder());
            const incline = normale
                .clone()
                .addScaledVector(axeX, -penteX * 0.9)
                .addScaledVector(axeY, -penteY * 0.9);
            normale.copy(incline.normalize());
            milieu.addScaledVector(normale, hauteur * 0.9);
        }
        const hauteurs = sonder()
            .map(([, , z]) => z)
            .sort((p, q) => p - q);
        milieu.addScaledVector(normale, hauteurs[Math.floor(hauteurs.length * 0.93)] + cale);
        return new Matrix4().makeBasis(axeX, axeY, normale).setPosition(milieu);
    }
}

/** Faces d'une grille de points rangés ligne par ligne. */
export function quadrillage(lignes: number, colonnes: number): number[] {
    const faces: number[] = [];
    for (let i = 0; i < lignes - 1; i++) {
        for (let j = 0; j < colonnes - 1; j++) {
            const k = i * colonnes + j;
            faces.push(k, k + 1, k + colonnes + 1, k, k + colonnes + 1, k + colonnes);
        }
    }
    return faces;
}

/** Plan z = a + bx + cy le plus proche des points. */
function planMoyen(points: number[][]): number[] {
    const somme = [0, 0, 0];
    const carres = Array<number>(9).fill(0);
    for (const [x, y, z] of points) {
        [1, x, y].forEach((p, i, ligne) => {
            somme[i] += p * z;
            ligne.forEach((q, j) => (carres[3 * i + j] += p * q));
        });
    }
    return new Vector3(...somme).applyMatrix3(new Matrix3().fromArray(carres).invert()).toArray();
}

/** Lisse une surface en rapprochant chaque point de ses voisins. */
function adoucir(positions: Float32Array, faces: number[]): Float32Array {
    const voisins = Array.from({ length: positions.length / 3 }, () => new Set<number>());
    for (let i = 0; i < faces.length; i += 3) {
        const face = faces.slice(i, i + 3);
        for (const a of face) for (const b of face) if (a !== b) voisins[a].add(b);
    }
    let avant = positions;
    for (let tour = 0; tour < 3; tour++) {
        const apres = new Float32Array(avant.length);
        voisins.forEach((liste, i) => {
            for (let k = 0; k < 3; k++) {
                let somme = 0;
                for (const j of liste) somme += avant[3 * j + k];
                apres[3 * i + k] = (avant[3 * i + k] + somme / liste.size) / 2;
            }
        });
        avant = apres;
    }
    return avant;
}
