import { MathUtils, type Mesh } from "three";
import { Balancement, Ressort, type RubanLibre } from "./balancement";
import type { Piece } from "./pieces";

/** Pas de calcul fixe, en secondes : le tissu reste stable quand l'affichage ralentit. */
const PAS = 1 / 120;

/** Rubans qui pendent sous le circulaire, avec leur croix. */
const RUBANS_LIBRES: Record<string, RubanLibre> = {
    Croix_violette: { accroche: [-0.094, 0.035, 0.022], longueur: 0.087 },
};

/** Mouvement du tissu : le velours qui tombe sur l'oreille gauche, et les rubans qui se balancent. */
export class Tissus {
    private readonly chute = new Ressort(60, 9);
    private readonly balancements: { etape: number; ruban: Balancement }[];
    private temps = 0;
    /** Temps pas encore calculé. */
    private reste = 0;
    private angleAvant: number | undefined;
    private vitesse = 0;

    /** souples : le velours, ses rubans et ses lettres, qui tombent ensemble. */
    constructor(
        private readonly souples: Mesh[],
        pieces: Piece[],
        chute: number,
        private readonly mouvementReduit: boolean,
    ) {
        this.chute.valeur = chute;
        this.balancements = pieces.flatMap(({ nom, objet, mailles, etape }) => {
            const libre = RUBANS_LIBRES[nom];
            return libre && !mouvementReduit ? [{ etape, ruban: new Balancement(objet, mailles, libre) }] : [];
        });
    }

    /**
     * Fait avancer le tissu. Rend vrai tant qu'il bouge.
     * chute : pose voulue du velours ; angle : rotation de la faluche, en radians.
     */
    animer(dt: number, position: number, chute: number, angle: number): boolean {
        if (this.mouvementReduit) {
            this.chute.valeur = chute;
            return false;
        }
        const tourne = dt > 0 && this.angleAvant !== undefined;
        const cible = tourne ? MathUtils.clamp((angle - this.angleAvant!) / dt, -8, 8) : 0;
        this.angleAvant = angle;
        // Une brise légère tant qu'une croix est à l'écran, sinon tout s'arrête
        const actifs = this.balancements.filter(({ etape }) => position > etape - 0.8);
        const brise = actifs.length ? 1 : 0;
        for (this.reste += dt; this.reste >= PAS; this.reste -= PAS) {
            this.temps += PAS;
            const acceleration = (cible - this.vitesse) * 14;
            this.vitesse += acceleration * PAS;
            this.chute.pas(PAS, chute);
            for (const { ruban } of actifs) ruban.pas(PAS, this.temps, acceleration, this.vitesse, brise);
        }
        return brise > 0 || !this.chute.calme(chute);
    }

    /** Donne au velours sa forme du moment. */
    appliquer() {
        for (const maille of this.souples) maille.morphTargetInfluences![0] = this.chute.valeur;
    }
}
