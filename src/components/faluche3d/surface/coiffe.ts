import { BufferAttribute, BufferGeometry, Float32BufferAttribute, MathUtils, Matrix4, type Mesh, Vector3 } from "three";
import { asseoir } from "./asseoir";
import { COINS, laisserTomber, PAS } from "./boutLibre";
import { Grille } from "./grille";
import { adoucir, normalesLisses, quadrillage } from "./maillage";
import { type Point, type Poses, RAYON_PATRON } from "./patron";
import { Profil } from "./profil";

/** Rayon du patron de la coiffe dans sa texture. */
const RAYON_UV = 0.492;
const TOUR = 2 * Math.PI;

const angleCourt = (a: number) => MathUtils.euclideanModulo(a + Math.PI, TOUR) - Math.PI;
const progressif = (x: number) => MathUtils.smoothstep(x, 0, 1);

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
    private readonly profil: Profil;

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
        this.normales = this.positions.map((positions) => normalesLisses(positions, this.triangles));
        this.parPatron = new Grille(this.patron, this.triangles, 0.04);
        // Vu de dessus, seulement la partie plate
        this.parPlan = new Grille(plan, this.triangles, 1, (t) => this.rayonPatron(this.triangles[t]) < 0.66);
        this.profil = new Profil(this.positions[0], (sommet) => this.rayonPatron(sommet));
    }

    private rayonPatron(sommet: number) {
        return Math.hypot(this.patron[2 * sommet], this.patron[2 * sommet + 1]);
    }

    /** Rayon réel, en cm, à cette longueur de tissu du centre. */
    rayon(longueur: number) {
        return this.profil.rayon(longueur);
    }

    /** Point du patron, à cette longueur de tissu du centre. */
    polaire(longueur: number, angle: number): Point {
        const t = this.profil.patron(longueur);
        return [t * Math.cos(angle), t * Math.sin(angle)];
    }

    /** Rayon sur le patron en cm, à cette longueur de tissu du centre. */
    rayonSurPatron(longueur: number) {
        return this.profil.patron(longueur) * RAYON_PATRON;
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
        for (let parcouru = 0; distance < this.profil.longueur + 0.25 && parcouru < 60; parcouru += PAS) {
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
            Math.min(MathUtils.lerp(Math.hypot(x, y), longueur, cote), this.profil.longueur + 0.3),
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
        const rangs = [0, ...Array.from({ length: COINS - 2 }, (_, i) => i / (COINS - 3)), 1];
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
                hauteurs.push(j === 0 || j === COINS - 1 ? -0.0012 : bombe + fronce);
                uv.push(s / 6, (gauche - rang * largeur) / 6);
            });
        });
        const bout: Matrix4[] = [];
        const tomber = libre
            ? (positions: Float32Array, pose: number) => bout.push(laisserTomber(positions, bords[pose]))
            : undefined;
        const tissu = this.coudre(patron, hauteurs, uv, quadrillage(etapes.length, COINS), { tomber });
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
                patron.push(this.melanger(px, py, Math.min(Math.hypot(px, py), this.profil.longueur), Math.atan2(py, px)));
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
        const vers: Point = [Math.cos(a), Math.sin(a)];
        const centre: Point = [(-vers[0] * rayon) / RAYON_PATRON, (-vers[1] * rayon) / RAYON_PATRON];
        const assise = { centre, vers, largeur, longueur, rotation: MathUtils.degToRad(rotation), cale };
        const pose = (k: number) => asseoir((point) => this.point(point, k), assise);
        return [pose(0), pose(1)];
    }
}
