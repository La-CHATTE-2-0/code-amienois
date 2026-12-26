/** Pas de calcul fixe, en secondes : le mouvement reste stable quand l'affichage ralentit. */
export const PAS = 1 / 120;

/** Ressort amorti. */
export class Ressort {
    valeur = 0;
    vitesse = 0;
    constructor(
        private raideur: number,
        private frein: number,
    ) {}
    pas(dt: number, but: number, pousse = 0) {
        this.vitesse += ((but - this.valeur) * this.raideur - this.vitesse * this.frein + pousse) * dt;
        this.valeur += this.vitesse * dt;
    }
    calme(but: number) {
        return Math.abs(this.valeur - but) < 0.0008 && Math.abs(this.vitesse) < 0.004;
    }
}
