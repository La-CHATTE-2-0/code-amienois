import { Box3, Euler, InstancedMesh, MathUtils, Matrix4, Mesh, type Object3D, Vector3 } from "three";
import type { Pendant, PieceMontee } from "../assembly/etabli";
import { PAS, Ressort } from "../rendering/ressort";
import { ecartAngle } from "./vues";

/** Plus fortes inclinaisons, en radians. */
const LIMITES = { cote: 0.45, ecart: 0.35 };
/** Ce qui pend est courbé par tranches de cette hauteur, en mètres. */
const TRANCHE = 0.001;
/** Ce qui pend est lancé par la faluche qui accélère, puis revient en se balançant deux ou trois fois. */
const [ELAN, RAIDEUR, FREIN] = [2.6, 75, 3.6];

const [angles, point, normale] = [new Euler(), new Vector3(), new Vector3()];
const [matrice, echelle] = [new Matrix4(), new Vector3()];

/** Ce qui pend sous un même point se balance comme un petit pendule. */
class Balancier {
    private readonly cote = new Ressort(RAIDEUR, FREIN);
    private readonly ecart = new Ressort(RAIDEUR, FREIN);
    /** Ce que la croix tourne en plus de son ruban, partagé entre ses maillons. */
    private readonly croix = new Ressort(RAIDEUR * 2, FREIN);
    /** Mouvement de chaque tranche, du point d'accroche vers le bas. */
    private readonly tranches: Matrix4[] = [new Matrix4()];
    private readonly mouvements: Map<Object3D, Matrix4>;
    private readonly placer: (() => void)[];

    constructor(private readonly pendant: Pendant) {
        this.mouvements = new Map(pendant.maillons?.map(({ objet }) => [objet, new Matrix4()]));
        this.placer = pendant.objets.map((objet) => {
            objet.updateMatrix();
            if (pendant.bout) return this.courberBout(objet as Mesh, pendant.bout);
            if (objet instanceof InstancedMesh) return this.courberChaine(objet);
            return objet instanceof Mesh ? this.courber(objet) : this.deplacer(objet);
        });
    }

    /** acceleration et vitesse de la faluche qui tourne, en radians et secondes. */
    pas(acceleration: number, vitesse: number) {
        this.cote.pas(PAS, 0, acceleration * ELAN);
        this.croix.pas(PAS, this.cote.valeur * 0.4);
        this.ecart.pas(PAS, Math.min(LIMITES.ecart, vitesse * vitesse * 0.03));
        if (this.ecart.valeur < 0) {
            // La tête empêche de reculer
            this.ecart.valeur = 0;
            this.ecart.vitesse *= -0.3;
        }
    }

    get calme() {
        return [this.cote, this.ecart, this.croix].every((ressort) => ressort.calme(0));
    }

    arreter() {
        for (const ressort of [this.cote, this.ecart, this.croix]) ressort.valeur = ressort.vitesse = 0;
    }

    appliquer() {
        const { longueur, maillons = [] } = this.pendant;
        const cote = LIMITES.cote * Math.tanh(this.cote.valeur / LIMITES.cote);
        const ecart = LIMITES.ecart * Math.tanh(this.ecart.valeur / LIMITES.ecart);
        this.tranches.forEach((tranche, i) => {
            // De plus en plus courbé vers le bas
            const courbe = Math.min(i * TRANCHE, longueur);
            const part = courbe / longueur;
            tranche.makeRotationFromEuler(angles.set(-ecart * part, 0, cote * part, "ZYX"));
            const { elements: m } = tranche;
            const recul = (courbe * part ** 2 * (cote ** 2 + ecart ** 2)) / 6;
            tranche.setPosition(
                courbe * ((cote * part) / 2 + m[4]),
                courbe * (m[5] - 1) + recul,
                courbe * ((ecart * part) / 2 + m[6]),
            );
        });
        const tour = MathUtils.clamp(this.croix.valeur, -LIMITES.cote, LIMITES.cote) / maillons.length;
        // Chaque maillon tourne autour du bas de celui qui le tient : ils restent passés l'un dans l'autre
        let tenu = this.tranches[this.tranches.length - 1];
        for (const { objet, hauteur } of maillons) {
            tenu = this.mouvements
                .get(objet)!
                .makeTranslation(0, hauteur, 0)
                .multiply(matrice.makeRotationZ(tour))
                .multiply(matrice.makeTranslation(0, -hauteur, 0))
                .premultiply(tenu);
        }
        for (const placer of this.placer) placer();
    }

    /** Rang de la tranche à cette hauteur, dans le repère du point d'accroche. */
    private rang(y: number): number {
        const rang = Math.max(0, Math.round(-y / TRANCHE));
        while (this.tranches.length <= rang) this.tranches.push(new Matrix4());
        return rang;
    }

    /** Insigne ou bouteille : déplacé d'un bloc, d'après son milieu. */
    private deplacer(objet: Object3D) {
        const { cadre } = this.pendant;
        const vers = cadre.clone().invert();
        const place = vers.clone().multiply(objet.matrix);
        objet.updateWorldMatrix(true, true);
        const milieu = objet.parent!.worldToLocal(new Box3().setFromObject(objet).getCenter(new Vector3()));
        const rang = this.rang(milieu.applyMatrix4(vers).y);
        return () => {
            const mouvement = this.mouvements.get(objet) ?? this.tranches[rang];
            matrice.multiplyMatrices(cadre, mouvement).multiply(place);
            matrice.decompose(objet.position, objet.quaternion, echelle);
        };
    }

    /** Chaîne : chaque maillon est déplacé d'un bloc. */
    private courberChaine(chaine: InstancedMesh) {
        const vers = this.pendant.cadre.clone().invert().multiply(chaine.matrix);
        const retour = vers.clone().invert();
        const maillons = Array.from({ length: chaine.count }, (_, i) => {
            const place = new Matrix4();
            chaine.getMatrixAt(i, place);
            place.premultiply(vers);
            return { place, rang: this.rang(place.elements[13]) };
        });
        chaine.frustumCulled = false;
        return () => {
            maillons.forEach(({ place, rang }, i) =>
                chaine.setMatrixAt(i, matrice.multiplyMatrices(retour, this.tranches[rang]).multiply(place)),
            );
            chaine.instanceMatrix.needsUpdate = true;
        };
    }

    /** Ruban ou cordelette : chaque point suit sa tranche. */
    private courber(maille: Mesh) {
        const vers = this.pendant.cadre.clone().invert().multiply(maille.matrix);
        const retour = vers.clone().invert();
        const { position, normal } = maille.geometry.attributes;
        const points = position.clone().applyMatrix4(vers);
        const normales = normal.clone().transformDirection(vers);
        const rangs = Array.from({ length: points.count }, (_, i) => this.rang(points.getY(i)));
        maille.frustumCulled = false;
        return () => {
            rangs.forEach((rang, i) => {
                const tranche = this.tranches[rang];
                point.fromBufferAttribute(points, i).applyMatrix4(tranche).applyMatrix4(retour);
                position.setXYZ(i, point.x, point.y, point.z);
                normale.fromBufferAttribute(normales, i).transformDirection(tranche).transformDirection(retour);
                normal.setXYZ(i, normale.x, normale.y, normale.z);
            });
            position.needsUpdate = normal.needsUpdate = true;
        };
    }

    /** Bout libre d'un ruban cousu sur le velours, dont la place change avec lui. */
    private courberBout({ geometry, morphTargetInfluences }: Mesh, { support, debut }: NonNullable<Pendant["bout"]>) {
        const { position } = geometry.attributes;
        const chute = geometry.morphAttributes.position![0];
        const droit = position.clone();
        const [cadre, vers, ecart] = [new Matrix4(), new Matrix4(), new Vector3()];
        this.rang(-this.pendant.longueur);
        return () => {
            support.updateMatrix();
            cadre.multiplyMatrices(support.matrix, this.pendant.cadre);
            vers.copy(cadre).invert();
            for (let i = debut; i < position.count; i++) {
                ecart.fromBufferAttribute(chute, i).multiplyScalar(morphTargetInfluences![0]);
                point.fromBufferAttribute(droit, i).add(ecart).applyMatrix4(vers);
                const rang = MathUtils.clamp(Math.round(-point.y / TRANCHE), 0, this.tranches.length - 1);
                point.applyMatrix4(this.tranches[rang]).applyMatrix4(cadre).sub(ecart);
                position.setXYZ(i, point.x, point.y, point.z);
            }
            position.needsUpdate = true;
        };
    }
}

/** Fait balancer ce qui pend quand on tourne la faluche. Tout s'arrête deux à trois secondes après. */
export class Balanciers {
    private balanciers: Balancier[] = [];
    private immobiles = true;
    /** Temps pas encore calculé, en secondes. */
    private reste = 0;
    private angleAvant: number | undefined;
    private vitesse = 0;

    constructor(private readonly mouvementReduit: boolean) {}

    /** Prend ce qui pend sur ces pièces, déjà en place. */
    remplacer(pieces: Iterable<PieceMontee>) {
        this.immobiles = true;
        this.balanciers = this.mouvementReduit
            ? []
            : [...pieces].flatMap(({ pendants }) => pendants.map((pendant) => new Balancier(pendant)));
    }

    /** angle : celui de la caméra autour de la faluche, en radians. Rend vrai tant que quelque chose se balance. */
    animer(dt: number, angle: number): boolean {
        const tourne = dt > 0 ? ecartAngle(this.angleAvant ?? angle, angle) / dt : 0;
        this.angleAvant = angle;
        if (!this.balanciers.length) return false;
        if (this.immobiles && Math.abs(tourne) < 0.01) return false;

        const cible = MathUtils.clamp(tourne, -8, 8);
        for (this.reste += dt; this.reste >= PAS; this.reste -= PAS) {
            const acceleration = (cible - this.vitesse) * 14;
            this.vitesse += acceleration * PAS;
            for (const balancier of this.balanciers) balancier.pas(acceleration, this.vitesse);
        }
        this.immobiles = Math.abs(this.vitesse) < 0.01 && this.balanciers.every(({ calme }) => calme);
        if (this.immobiles) this.arreter();
        else for (const balancier of this.balanciers) balancier.appliquer();
        return !this.immobiles;
    }

    /** Remet tout droit. */
    arreter() {
        this.vitesse = this.reste = 0;
        this.immobiles = true;
        for (const balancier of this.balanciers) {
            balancier.arreter();
            balancier.appliquer();
        }
    }
}
