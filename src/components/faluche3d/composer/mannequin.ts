import { Group, type Material, Mesh } from "three";
import { pied } from "../workshop/formes";
import type { Matieres } from "../workshop/matieres";
import { maillesDe } from "../rendering/mailles";
import { Coiffe } from "../surface/coiffe";
import { TourDeTete } from "../surface/tourDeTete";

/** Faluche nue sur sa tête et son pied, prête à recevoir les pièces. */
export class Mannequin {
    /** Reçoit les pièces. Elles sont montées avec z en haut, puis redressées. */
    readonly faluche = new Group();
    readonly coiffe: Coiffe;
    readonly tour: TourDeTete;
    private readonly mailles: Mesh[];
    private readonly velours: Mesh[];
    private readonly socle: Mesh;

    constructor(
        readonly base: Group,
        matieres: Matieres,
    ) {
        this.faluche.rotation.x = -Math.PI / 2;
        this.faluche.updateMatrixWorld(true);
        base.updateMatrixWorld(true);
        this.socle = new Mesh(pied(), matieres.tete);
        this.socle.castShadow = this.socle.receiveShadow = true;

        const habits: Record<string, Material> = {
            Velours: matieres.coiffe,
            VeloursBandeau: matieres.bandeau,
            Tete: matieres.tete,
        };
        this.mailles = maillesDe(base);
        for (const maille of this.mailles) {
            maille.material = habits[(maille.material as Material).name] ?? matieres.tete;
            maille.castShadow = maille.receiveShadow = true;
        }
        this.velours = this.mailles.filter((maille) => maille.morphTargetInfluences);
        const versFaluche = this.faluche.matrixWorld.clone().invert();
        this.coiffe = new Coiffe(this.maille("CoiffeDehors"), versFaluche);
        this.tour = new TourDeTete(this.maille("Bandeau"), versFaluche);
    }

    private maille(nom: string): Mesh {
        const trouvee = this.mailles.find((maille) => maille.name.startsWith(nom));
        if (!trouvee) throw new Error(`${nom} absent du modèle`);
        return trouvee;
    }

    get objets() {
        return [this.faluche, this.base, this.socle];
    }

    /** 0 = velours droit, 1 = tombé sur l'oreille gauche. */
    pencher(chute: number) {
        for (const maille of this.velours) maille.morphTargetInfluences![0] = chute;
    }

    detruire() {
        for (const maille of [...this.mailles, this.socle]) maille.geometry.dispose();
    }
}
