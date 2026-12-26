import { MathUtils, type PerspectiveCamera } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { lireOrbite, type Orbite, orbiteDe, orbiteEntre, placerCamera, type Vue } from "./vues";

/** Durée d'un trajet d'une vue à l'autre, en secondes. */
const DUREE_TRAJET = 0.9;

/** Caméra tournée à la main, ou menée d'une vue à l'autre. */
export class Pilote {
    private readonly controles: OrbitControls;
    private trajet: { de: Orbite; a: Orbite; avance: number } | null = null;

    constructor(
        private readonly camera: PerspectiveCamera,
        canvas: HTMLCanvasElement,
        private readonly mouvementReduit: boolean,
        private readonly reveiller: () => void,
    ) {
        this.controles = new OrbitControls(camera, canvas);
        Object.assign(this.controles, {
            enablePan: false,
            enableDamping: !mouvementReduit,
            dampingFactor: 0.09,
            minDistance: 0.16,
            maxDistance: 1.1,
            zoomToCursor: true,
            minPolarAngle: 0.03,
            maxPolarAngle: Math.PI * 0.62,
            rotateSpeed: 0.8,
        });
        this.controles.addEventListener("change", reveiller);
    }

    /** Point que regarde la caméra. */
    get cible() {
        return this.controles.target;
    }

    get orbite(): Orbite {
        return lireOrbite(this.camera, this.cible);
    }

    /** Orbite au bout du trajet en cours, sinon celle du moment. */
    get orbiteVoulue(): Orbite {
        return this.trajet?.a ?? this.orbite;
    }

    placer(orbite: Orbite) {
        this.cible.copy(orbite.cible);
        placerCamera(this.camera, orbite);
    }

    rejoindre(a: Orbite) {
        if (this.mouvementReduit) this.placer(a);
        else this.trajet = { de: this.orbite, a, avance: 0 };
        this.reveiller();
    }

    cadrer(vue: Vue) {
        this.rejoindre(orbiteDe(vue, this.camera));
    }

    /** Laisse la main : le trajet en cours s'arrête là. */
    interrompre() {
        this.trajet = null;
    }

    /** Rend vrai tant que la caméra bouge. */
    animer(dt: number): boolean {
        const { trajet } = this;
        if (!trajet) {
            // On zoome vers la souris ou les doigts. En reculant, la faluche revient vers le milieu
            this.controles.maxTargetRadius = MathUtils.mapLinear(
                MathUtils.clamp(this.controles.getDistance(), 0.4, 0.6),
                0.4,
                0.6,
                0.17,
                0.08,
            );
            return this.controles.update();
        }
        trajet.avance = Math.min(1, trajet.avance + dt / DUREE_TRAJET);
        this.placer(orbiteEntre(trajet.de, trajet.a, trajet.avance));
        if (trajet.avance >= 1) this.trajet = null;
        return true;
    }

    detruire() {
        this.controles.dispose();
    }
}
