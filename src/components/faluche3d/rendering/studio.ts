import { ACESFilmicToneMapping, DirectionalLight, PerspectiveCamera, Scene, WebGLRenderer } from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { eclairer } from "./eclairage";

/** Dossier des modèles et des textures, dans « public ». */
export const DOSSIER_MODELES = "/models";

/** Ouverture de la caméra, en degrés. */
export const CHAMP = 26;

export const creerChargeur = () => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

interface Portees {
    /** Distances au-delà desquelles rien n'est dessiné, ni ombré, en mètres. */
    camera: number;
    ombre: number;
}

/** Ce que les deux vues 3D ont en commun : rendu, caméra, lumière et reflets. */
export class Studio {
    readonly scene = new Scene();
    readonly camera: PerspectiveCamera;
    /** À déplacer avec la caméra : ce qu'on regarde est toujours éclairé. */
    readonly lumiere = new DirectionalLight(0xfff1df, 2.4);
    private readonly rendu: WebGLRenderer;
    private readonly finesse = Math.min(window.devicePixelRatio, 2);
    private environnement: ReturnType<typeof eclairer>;
    private surRestauration?: () => void;

    constructor(
        private readonly canvas: HTMLCanvasElement,
        portees: Portees,
    ) {
        this.rendu = new WebGLRenderer({ canvas, antialias: true, alpha: true });
        this.rendu.setPixelRatio(this.finesse);
        this.rendu.toneMapping = ACESFilmicToneMapping;
        this.rendu.shadowMap.enabled = true;
        this.camera = new PerspectiveCamera(CHAMP, 1, 0.02, portees.camera);
        this.environnement = eclairer(this.rendu, this.scene);

        const { shadow } = this.lumiere;
        this.lumiere.castShadow = true;
        shadow.mapSize.set(1024, 1024);
        shadow.bias = -0.0004;
        shadow.normalBias = 0.0006;
        const cadre = { left: -0.2, right: 0.2, top: 0.2, bottom: -0.2, near: 0.1, far: portees.ombre };
        Object.assign(shadow.camera, cadre);
        this.scene.add(this.lumiere, this.lumiere.target);
    }

    get contextePerdu() {
        return this.rendu.getContext().isContextLost();
    }

    dessiner() {
        this.rendu.render(this.scene, this.camera);
    }

    /**
     * Prend la taille affichée du canvas. Rend faux s'il est caché.
     * degagee : hauteur que rien ne recouvre, à partir du haut. Les vues y sont cadrées, l'image continue dessous.
     */
    redimensionner(degagee = this.canvas.clientHeight): boolean {
        const { clientWidth, clientHeight } = this.canvas;
        if (!clientWidth || !clientHeight || !degagee) return false;
        this.dimensionner(clientWidth, clientHeight, degagee);
        return true;
    }

    private dimensionner(largeur: number, hauteur: number, degagee = hauteur) {
        this.rendu.setSize(largeur, hauteur, false);
        this.camera.setViewOffset(largeur, degagee, 0, 0, largeur, hauteur);
    }

    /** Copie d'une image à cette taille. L'appelant remet ensuite la caméra en place et redessine. */
    photographier(largeur: number, hauteur: number, dessiner: () => void): HTMLCanvasElement {
        this.rendu.setPixelRatio(1);
        this.dimensionner(largeur, hauteur);
        dessiner();
        const image = document.createElement("canvas");
        Object.assign(image, { width: largeur, height: hauteur });
        image.getContext("2d")?.drawImage(this.canvas, 0, 0);
        this.rendu.setPixelRatio(this.finesse);
        return image;
    }

    /** Le navigateur a vidé puis rendu la mémoire graphique : three refait ses textures, pas l'éclairage. */
    surveillerContexte(redessiner: () => void) {
        this.surRestauration = () => {
            this.environnement = eclairer(this.rendu, this.scene);
            redessiner();
        };
        this.canvas.addEventListener("webglcontextrestored", this.surRestauration);
    }

    detruire() {
        if (this.surRestauration) this.canvas.removeEventListener("webglcontextrestored", this.surRestauration);
        this.environnement.dispose();
        this.rendu.dispose();
    }
}
