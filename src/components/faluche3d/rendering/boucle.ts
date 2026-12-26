import { MathUtils } from "three";

/** Boucle d'affichage. On ne dessine que lorsque quelque chose bouge, pour ménager la batterie. */
export class Boucle {
    private demande = 0;
    private avant = 0;
    private arretee = false;

    /**
     * @param image dessine une image après ce temps en secondes, et rend vrai tant que quelque chose bouge
     * @param pasMax temps le plus long entre deux images, quand l'affichage ralentit
     */
    constructor(
        private readonly image: (dt: number) => boolean,
        private readonly pasMax: number,
    ) {}

    private readonly tourner = (maintenant: number) => {
        // L'heure de l'image peut précéder de peu celle du réveil
        const dt = MathUtils.clamp((maintenant - this.avant) / 1000, 0, this.pasMax);
        this.avant = maintenant;
        this.demande = this.image(dt) ? requestAnimationFrame(this.tourner) : 0;
    };

    readonly reveiller = () => {
        if (this.demande || this.arretee) return;
        this.avant = performance.now();
        this.demande = requestAnimationFrame(this.tourner);
    };

    arreter() {
        this.arretee = true;
        cancelAnimationFrame(this.demande);
    }
}
