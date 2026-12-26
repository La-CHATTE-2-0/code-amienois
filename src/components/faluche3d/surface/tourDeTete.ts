import { type BufferGeometry, MathUtils, Matrix4, type Mesh, Vector3 } from "three";
import { quadrillage, surface } from "./maillage";

export interface OptionsTour {
    epaisseur?: number;
    /** Décalage entre le bas et le haut, en m, pour un ruban de biais. */
    pente?: number;
    /** Dépasse du ruban circulaire en haut et en bas, en m. */
    deborde?: number;
    /** Bouts repliés. */
    retour?: boolean;
    /** Rang de la couleur et nombre de couleurs, du haut vers le bas. */
    part?: [rang: number, parts: number];
    /** Part de la hauteur couverte depuis le bord supérieur. */
    haut?: number;
    /** Hauteur au-dessus du bandeau, en m. */
    dessus?: number;
}

/** Le tour est mesuré par secteurs égaux. */
const SECTEURS = 120;
const DEGRES_PAR_SECTEUR = 360 / SECTEURS;
/** Degrés parcourus pour un mètre de ruban. */
const DEGRES_PAR_METRE = 1 / 0.00165;
/** Hauteur du ruban circulaire dans le modèle, en m. */
export const BAS = 0.0095;
export const HAUT = 0.0352;

/** Tour de tête, qui porte le circulaire. phi en degrés : 0 = côté droit, 90 = avant, 180 = côté gauche. */
export class TourDeTete {
    private readonly rayons: number[];
    /** Longueur de ruban depuis phi = 0, degré par degré. */
    private readonly cumul = [0];

    constructor(maille: Mesh, versModele: Matrix4) {
        const matrice = versModele.clone().multiply(maille.matrixWorld);
        const { position } = maille.geometry.attributes;
        const point = new Vector3();
        const rayons = Array<number>(SECTEURS).fill(0);
        for (let i = 0; i < position.count; i++) {
            point.fromBufferAttribute(position, i).applyMatrix4(matrice);
            if (point.z <= 0.01 || point.z >= 0.03) continue;
            const k = Math.floor(((Math.atan2(point.y, point.x) + Math.PI) / (2 * Math.PI)) * SECTEURS) % SECTEURS;
            rayons[k] = Math.max(rayons[k], Math.hypot(point.x, point.y));
        }
        while (rayons.includes(0)) {
            for (let k = 0; k < SECTEURS; k++) {
                rayons[k] ||= Math.max(rayons[(k + 1) % SECTEURS], rayons[(k + SECTEURS - 1) % SECTEURS]);
            }
        }
        const lissage = [0.06, 0.12, 0.2, 0.24, 0.2, 0.12, 0.06];
        this.rayons = rayons.map((rayon, k) =>
            Math.max(
                rayon,
                lissage.reduce((s, poids, i) => s + poids * rayons[(k + i - 3 + SECTEURS) % SECTEURS], 0),
            ),
        );
        for (let degre = 0; degre < 360; degre++) {
            const [a, b] = [this.point(degre), this.point(degre + 1)];
            this.cumul.push(this.cumul[degre] + a.distanceTo(b));
        }
    }

    get longueur() {
        return this.cumul[360];
    }

    private rayonDe(secteur: number) {
        return this.rayons[(secteur + SECTEURS) % SECTEURS];
    }

    private point(phi: number, dessus = 0, z = 0): Vector3 {
        const x = MathUtils.euclideanModulo(phi, 360) / DEGRES_PAR_SECTEUR - 0.5;
        const i = Math.floor(x);
        const rayon = MathUtils.lerp(this.rayonDe(i), this.rayonDe(i + 1), x - i) + dessus;
        const a = MathUtils.degToRad(phi + 180);
        return new Vector3(rayon * Math.cos(a), rayon * Math.sin(a), z);
    }

    /** Longueur de ruban depuis le début du tour où se trouve cet angle. */
    private parcours(phi: number): [tours: number, longueur: number] {
        const tours = Math.floor(phi / 360);
        const reste = phi - tours * 360;
        const i = Math.floor(reste);
        return [tours, MathUtils.lerp(this.cumul[i], this.cumul[i + 1], reste - i)];
    }

    /** Longueur de ruban entre deux angles, en m. */
    distance(de: number, a: number): number {
        const [[tourDe, debut], [tourA, fin]] = [this.parcours(de), this.parcours(a)];
        return (tourA - tourDe) * this.longueur + fin - debut;
    }

    /** Angle atteint en avançant de cette distance, en m, depuis phi. */
    avancer(phi: number, distance: number): number {
        const [tours, depart] = this.parcours(phi);
        const total = depart + distance;
        const s = MathUtils.euclideanModulo(total, this.longueur);
        let k = 0;
        while (k < 359 && this.cumul[k + 1] < s) k++;
        const degres = k + (s - this.cumul[k]) / (this.cumul[k + 1] - this.cumul[k]);
        return (tours + Math.floor(total / this.longueur)) * 360 + degres;
    }

    /** Ruban entre deux angles. */
    bande(debut: number, fin: number, options: OptionsTour = {}): BufferGeometry {
        const { epaisseur = 0.0009, pente = 0, deborde = 0, retour = false, haut = 1, dessus = 0 } = options;
        const [rang, parts] = options.part ?? [0, 1];
        const pas = Math.max(6, Math.round((fin - debut) * 0.9));
        const coins = 13;
        const positions: number[] = [];
        const uv: number[] = [];
        for (let i = 0; i <= pas; i++) {
            const bout = retour ? Math.sqrt(1 - Math.abs((2 * i) / pas - 1) ** 40) : 1;
            for (let j = 0; j < coins; j++) {
                const x = ((rang + j / (coins - 1)) / parts) * haut;
                const bord = Math.abs(2 * x - 1);
                const phi = debut + ((fin - debut) * i) / pas + (0.5 - x) * pente * DEGRES_PAR_METRE;
                const bombe = epaisseur * (1 - bord ** 10) * bout - 0.0004 * bord ** 10;
                const fronce = 0.00006 * Math.sin(phi * 0.35) * (1 - bord ** 4);
                const z = MathUtils.lerp(HAUT + deborde, BAS - deborde, x);
                positions.push(...this.point(phi, dessus + bombe + fronce, z).toArray());
                uv.push((phi - debut) / DEGRES_PAR_METRE / 0.05, (x * 0.0257) / 0.05);
            }
        }
        const geometrie = surface(positions, uv, quadrillage(pas + 1, coins));
        if (fin - debut > 359.9) {
            // Tour complet : pas de marque de lumière à la jonction
            const { normal } = geometrie.attributes;
            const [a, b] = [new Vector3(), new Vector3()];
            for (let j = 0; j < coins; j++) {
                a.fromBufferAttribute(normal, j)
                    .add(b.fromBufferAttribute(normal, pas * coins + j))
                    .normalize();
                normal.setXYZ(j, a.x, a.y, a.z);
                normal.setXYZ(pas * coins + j, a.x, a.y, a.z);
            }
        }
        return geometrie;
    }

    /** Place d'un insigne sur le ruban : x = sens de lecture, y = haut. */
    placer(phi: number, z: number, dessus = 0.001, envers = false): Matrix4 {
        const axeX = this.point(phi + 5)
            .sub(this.point(phi - 5))
            .normalize();
        const axeY = new Vector3(0, 0, 1);
        const matrice = new Matrix4().makeBasis(axeX, axeY, axeX.clone().cross(axeY));
        if (envers) matrice.multiply(new Matrix4().makeRotationZ(Math.PI));
        return matrice.setPosition(this.point(phi, dessus, z));
    }
}
