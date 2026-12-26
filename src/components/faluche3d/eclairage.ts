import { PMREMGenerator, type Scene, type WebGLRenderer, type WebGLRenderTarget } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/** Reflets d'une pièce claire. À refaire quand le navigateur a vidé puis rendu la mémoire graphique. */
export function eclairer(rendu: WebGLRenderer, scene: Scene): WebGLRenderTarget {
    const pmrem = new PMREMGenerator(rendu);
    const eclairage = pmrem.fromScene(new RoomEnvironment(), 0.03);
    scene.environment = eclairage.texture;
    scene.environmentIntensity = 0.55;
    pmrem.dispose();
    return eclairage;
}
