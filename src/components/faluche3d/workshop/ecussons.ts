import { type CanvasTexture, ImageLoader, type Material } from "three";
import { imageEcusson, PROVINCES, VILLES } from "../../../core/villesFaluche";
import { type Matieres, textureDe } from "./matieres";
import { detourer, ecussonSimple } from "./motifs";

export interface Ecusson {
    face: Material;
    tranche: Material;
    /** Largeur pour une hauteur de 1. */
    ratio: number;
}

const ESSAIS = 3;
const PAUSE = 600;

/** Sur un réseau faible, une image peut échouer puis passer. */
async function chargerImage(adresse: string, essai = 1): Promise<HTMLImageElement | null> {
    try {
        return await new ImageLoader().loadAsync(adresse);
    } catch {
        if (essai >= ESSAIS) return null;
        await new Promise((suite) => setTimeout(suite, essai * PAUSE));
        return chargerImage(adresse, essai + 1);
    }
}

/** Écussons des villes et des provinces : image du site, sinon écusson simplifié. Chacun n'est chargé qu'une fois. */
export class Ecussons {
    private readonly prets = new Map<string, Ecusson>();
    private readonly demandes = new Map<string, Promise<void>>();

    constructor(private readonly matieres: Matieres) {}

    async charger(lieux: string[]) {
        await Promise.all(
            lieux.map((lieu) => {
                if (!this.demandes.has(lieu)) this.demandes.set(lieu, this.preparer(lieu));
                return this.demandes.get(lieu);
            }),
        );
    }

    private async preparer(lieu: string) {
        const adresse = imageEcusson(lieu);
        const photo = adresse ? await chargerImage(adresse) : null;
        const { couleurs } = VILLES[lieu] ?? PROVINCES[lieu];
        const texture: CanvasTexture = textureDe(photo ? detourer(photo) : ecussonSimple(lieu, couleurs));
        const { width, height } = texture.image as HTMLCanvasElement;
        this.prets.set(lieu, { ...this.matieres.ecusson(lieu, texture), ratio: width / height });
    }

    lire(lieu: string) {
        return this.prets.get(lieu);
    }
}
