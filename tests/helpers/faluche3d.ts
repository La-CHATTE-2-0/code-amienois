import { type Camera, Group, ImageLoader, type Scene, Texture, TextureLoader } from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { type GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { vi } from "vitest";
import { Bibliotheque } from "../../src/components/faluche3d/workshop/bibliotheque";
import { Ecussons } from "../../src/components/faluche3d/workshop/ecussons";
import { Fabrique } from "../../src/components/faluche3d/workshop/fabrique";
import { Matieres } from "../../src/components/faluche3d/workshop/matieres";
import { Mannequin } from "../../src/components/faluche3d/composer/mannequin";

const modeles = import.meta.glob<string>("../../public/models/*.glb", { query: "?inline", import: "default" });

/** Vrai modèle du site, sans ses images : le navigateur de test ne sait pas les lire. */
export async function lireModele(nom: string): Promise<GLTF> {
    const adresse = await modeles[`../../public/models/${nom}.glb`]();
    const octets = Uint8Array.from(atob(adresse.split(",")[1]), (c) => c.charCodeAt(0));
    const taille = new DataView(octets.buffer).getUint32(12, true);
    const json = JSON.parse(new TextDecoder().decode(octets.subarray(20, 20 + taille)));
    json.materials = json.materials?.map(({ name }: { name: string }) => ({ name }));
    for (const cle of ["images", "textures", "samplers"]) delete json[cle];

    const texte = new TextEncoder().encode(JSON.stringify(json));
    const entete = new Uint8Array(Math.ceil(texte.length / 4) * 4).fill(32);
    entete.set(texte);
    const reste = octets.subarray(20 + taille);
    const fichier = new Uint8Array(20 + entete.length + reste.length);
    fichier.set(octets.subarray(0, 20));
    fichier.set(entete, 20);
    fichier.set(reste, 20 + entete.length);
    const vue = new DataView(fichier.buffer);
    vue.setUint32(8, fichier.length, true);
    vue.setUint32(12, entete.length, true);
    return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(fichier.buffer, "");
}

/** Pinceau qui note ce qu'on lui demande : le navigateur de test ne dessine pas. */
export function simulerPinceau() {
    const gestes: { nom: string; valeurs: unknown[]; couleur: string }[] = [];
    const etat: Record<string, unknown> = {};
    const reponses: Record<string, (...valeurs: number[]) => unknown> = {
        measureText: () => ({ width: 100 }),
        getImageData: (_x, _y, l, h) => ({ data: new Uint8ClampedArray(l * h * 4).fill(255) }),
        createRadialGradient: () => ({ addColorStop: () => {} }),
    };
    const pinceau = new Proxy(etat, {
        get: (_, nom: string) =>
            nom in etat
                ? etat[nom]
                : (...valeurs: number[]) => {
                      gestes.push({ nom, valeurs, couleur: String(etat.fillStyle) });
                      return reponses[nom]?.(...valeurs);
                  },
    });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(pinceau as never);
    return gestes;
}

/** Remplace le réseau : vrais modèles, textures et photos vides. */
export function simulerReseau() {
    const nom = (adresse: string) => adresse.split("/").pop()!.replace(".glb", "");
    vi.spyOn(TextureLoader.prototype, "loadAsync").mockImplementation(async () => new Texture());
    const photo = { naturalWidth: 30, naturalHeight: 40 } as HTMLImageElement;
    vi.spyOn(ImageLoader.prototype, "loadAsync").mockResolvedValue(photo);
    return vi.spyOn(GLTFLoader.prototype, "loadAsync").mockImplementation((adresse) => lireModele(nom(adresse)));
}

/** Tout ce qu'il faut pour monter une faluche. */
export async function preparerOutils() {
    const matieres = await Matieres.charger("/models");
    const { coiffe, tour } = new Mannequin((await lireModele("base")).scene as Group, matieres);
    const bibliotheque = new Bibliotheque(lireModele);
    return {
        bibliotheque,
        matieres,
        outils: { coiffe, tour, fabrique: new Fabrique(matieres, bibliotheque), ecussons: new Ecussons(matieres) },
    };
}

/** Carte graphique simulée : garde la dernière image demandée. */
export const affichage = { scene: null as Scene | null, camera: null as Camera | null, images: 0, jete: 0 };

/** Remplace dans three.js ce qui demande une carte graphique. */
export async function sansCarteGraphique(original: () => Promise<typeof import("three")>) {
    class WebGLRenderer {
        shadowMap = {};
        setPixelRatio() {}
        setSize() {}
        getContext = () => ({ isContextLost: () => false });
        render(scene: Scene, camera: Camera) {
            Object.assign(affichage, { scene, camera, images: affichage.images + 1 });
        }
        dispose() {
            affichage.jete++;
        }
    }
    class PMREMGenerator {
        fromScene = () => ({ texture: null, dispose() {} });
        dispose() {}
    }
    return { ...(await original()), WebGLRenderer, PMREMGenerator };
}

/** Canvas affiché à cette taille. */
export function creerCanvas(largeur = 800, hauteur = 600) {
    const canvas = document.createElement("canvas");
    Object.defineProperties(canvas, { clientWidth: { value: largeur }, clientHeight: { value: hauteur } });
    canvas.getBoundingClientRect = () => new DOMRect(0, 0, largeur, hauteur);
    canvas.setPointerCapture = canvas.releasePointerCapture = () => {};
    return canvas;
}
